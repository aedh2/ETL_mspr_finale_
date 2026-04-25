# Spec — Backend HealthAI (v2)

**Date :** 2026-04-26
**Statut :** validé pour implémentation (auth réelle hors scope, stub en place)
**Source de vérité métier :** `message.txt` (architecture), `COMPREHENSION_PROJET_HEALTHAI.md` (existant ETL), MCD PlantUML fourni par l'utilisateur

---

## 0. Quatre principes directeurs

1. **Une route = une intention.** Pas de `?action=`, pas de routes fourre-tout.
2. **Le service ne connaît jamais HTTP.** Pas de `@Req`, pas de `Response`, pas de cookies dans les services.
3. **Prisma est l'unique frontière DB.** Pas de SQL brut sauf cas listés en §7.
4. **Tout ce qui sort du contrôleur passe par un mapper.** Jamais de `return prismaModel` direct (évite de fuiter colonnes internes type `mot_de_passe_hash`).

---

## 1. Stack figée

| Couche | Choix | Justification |
|---|---|---|
| Runtime | Node 20 LTS | Compatible Nest 10 |
| Framework | NestJS 10 | Imposé par `message.txt` |
| ORM | Prisma 5 (mysql) | Imposé. Schéma écrit à la main d'après MCD |
| Validation | `class-validator` + `class-transformer` + `ValidationPipe` global (`whitelist:true, forbidNonWhitelisted:true, transform:true`) | Standard Nest |
| Doc API | `@nestjs/swagger` → `/api/docs` | Standard |
| Logs | `nestjs-pino` (JSON prod, pretty dev) + propagation `X-Request-Id` | 1 dépendance |
| Config | `@nestjs/config` + validation Zod au boot (fail-fast) | Évite les bugs silencieux |
| Auth (stub) | Middleware `FakeAuthMiddleware` lit `X-User-Id` + `X-Role` → `req.user`. Guards JWT/Roles déjà actifs. | Le jour J, on remplace UNIQUEMENT le middleware par Passport-JWT |
| Tests | Jest unit (services + mappers + paginate util) + 3 e2e supertest (login mock, /me/dashboard, /admin/etl/lots/:id) | Suffisant pour la MSPR |
| Préfixe global | `/api`, CORS pour `http://localhost:3000` | — |

**Volontairement écartés (sur-ingénierie) :** Redis, BullMQ, CQRS, GraphQL, microservices, Husky, Sentry, OTel, monorepo Nx, export Excel.

---

## 2. Arborescence (15 modules)

```
backend/
├── prisma/
│   ├── schema.prisma          ← écrit à la main d'après le MCD
│   └── seed.ts                ← optionnel (DB déjà peuplée par l'ETL Python)
├── src/
│   ├── main.ts                ← bootstrap, swagger, pino, prefix, cors, shutdown hooks
│   ├── app.module.ts
│   ├── config/
│   │   ├── env.schema.ts      ← Zod
│   │   └── swagger.ts
│   ├── common/
│   │   ├── prisma/            ← PrismaService (extends PrismaClient, OnModuleInit)
│   │   ├── auth/              ← fake-auth.middleware.ts, jwt-auth.guard.ts, roles.guard.ts, roles.decorator.ts, current-user.decorator.ts, public.decorator.ts
│   │   ├── pagination/        ← pagination.dto.ts, paginated-result.ts, paginate.util.ts
│   │   ├── interceptors/      ← response-envelope.interceptor.ts
│   │   ├── filters/           ← http-exception.filter.ts
│   │   └── types/             ← Role, Statut, etc.
│   └── modules/
│       ├── biometrie/         ← /api/me/mesures-biometriques + /api/admin/utilisateurs/:id/mesures-biometriques
│       ├── sommeil/
│       ├── seances/           ← + /:id/exercices
│       ├── nutrition/         ← /me/plats + /me/journal-alimentaire + /me/nutrition/charts
│       ├── photos/
│       ├── objectifs/
│       ├── profil/            ← /me/profile, /me/dashboard
│       ├── exercices/         ← catalogue public + admin
│       ├── aliments/          ← catalogue public + CRUD admin
│       ├── users/             ← admin: liste, fiche, statut
│       ├── organisations/     ← super-admin
│       ├── sources/           ← super-admin
│       ├── etl/               ← executions + lots + raw + staging + compare
│       ├── qualite/           ← controles + regles-qualite + kpis + charts
│       └── exports/           ← CSV streaming
```

**Justification de la fusion `me/` ↔ `admin/` :** même requête avec `where.utilisateurId` différent. Le contrôleur expose deux routes vers la même méthode service. Le guard décide qui peut quoi.

---

## 3. Les 6 briques du moteur (à coder une fois)

### 3.1 PrismaService

```ts
@Injectable()
export class PrismaService extends PrismaClient implements OnModuleInit {
  async onModuleInit() { await this.$connect(); }
}
// main.ts : app.enableShutdownHooks();   // PAS dans le service
```

### 3.2 paginate() util

```ts
export async function paginate<T, W, O>(
  model: { findMany: (...args: any[]) => Promise<T[]>; count: (...args: any[]) => Promise<number> },
  prisma: PrismaService,
  { where, orderBy, page, pageSize }: { where: W; orderBy: O; page: number; pageSize: number },
): Promise<{ data: T[]; total: number }> {
  const skip = (page - 1) * pageSize;
  const [data, total] = await prisma.$transaction([
    model.findMany({ where, orderBy, skip, take: pageSize }),
    model.count({ where }),
  ]);
  return { data, total };
}
```

### 3.3 Auth stub safe-by-default

- `APP_GUARD = JwtAuthGuard` global → tout protégé.
- Routes publiques marquées `@Public()`.
- `FakeAuthMiddleware` : si `X-User-Id` absent → `req.user = null` → guard rejette en 401. Pas d'anonyme accidentel.

### 3.4 Décorateur Roles (style moderne)

```ts
export const Roles = Reflector.createDecorator<Role[]>();
```

### 3.5 ResponseEnvelopeInterceptor

Si la méthode retourne `{ data, total }` → enrobe en `{ data, meta: {page,pageSize,total,totalPages}, filters }`. Sinon → `{ data: result }`.

### 3.6 HttpExceptionFilter global

Transforme `BadRequestException` (class-validator) en :
```json
{ "statusCode": 400, "message": "Paramètres invalides", "errors": { "dateFrom": "Format invalide" } }
```
Mappe `Prisma.PrismaClientKnownRequestError` :
- `P2002` → 409 Conflict + `errors.{field}`
- `P2025` → 404 Not Found
- `P2003` → 400 Bad Request (FK)

---

## 4. Mapping MCD → modèles Prisma (19 modèles)

Convention : `@@map("table_snake_case")`, champs camelCase avec `@map("colonne")`.

| MCD | Modèle | Enums | Index importants |
|---|---|---|---|
| organisation | Organisation | — | — |
| source_donnees | SourceDonnees | TypeSource, FormatSource | — |
| regle_qualite | RegleQualite | SeveriteRegle, TypeRegle | `(entite, codeRegle)` unique |
| utilisateur | Utilisateur | Role, Statut, Genre | `(organisationId, role, statut)`; `email`, `nomUtilisateur` unique |
| objectif_utilisateur | ObjectifUtilisateur | TypeObjectif | `(utilisateurId, actifUnique)` unique partiel |
| mesure_biometrique | MesureBiometrique | — | `(utilisateurId, mesureLe desc)` |
| mesure_sommeil_sante | MesureSommeilSante | TroubleSommeil | `(utilisateurId, mesureLe desc)` |
| exercice | Exercice | — | `externalId` unique; `(bodyPartPrincipale)`, `(equipementPrincipal)` |
| seance_entrainement | SeanceEntrainement | TypeEntrainement, NiveauExperience | `(utilisateurId, dateSeance desc)` |
| seance_exercice | SeanceExercice | — | `(seanceId, ordreExercice)` |
| aliment | Aliment | CategorieAliment | `nom` index |
| plat | Plat | TypeRepas | `(utilisateurId, consommeLe desc)` |
| journal_alimentaire | JournalAlimentaire | TypeRepas | `(platId)`, `(alimentId)` |
| progression_photo | ProgressionPhoto | TypePhoto | `(utilisateurId, priseLe)` |
| execution_etl | ExecutionEtl | StatutExecution | `(sourceId, demarreLe desc)` |
| lot_donnees | LotDonnees | StatutLot | `(executionId, statut)` |
| enregistrement_brut | EnregistrementBrut | — | `(lotId, entite)` |
| stg_import | StgImport | StatutValidation | `(lotId, entite, refExterne)` |
| controle_qualite_donnee | ControleQualiteDonnee | NiveauQualite, TypeControle, DecisionFinale, EtapePipeline | `(executionId, niveau, decisionFinale)`, `(lotId)` |

---

## 5. Catalogue endpoints (~55 routes)

| Module | Route | Rôle | Source MCD |
|---|---|---|---|
| **profil** | `GET /api/me/profile`, `PUT /api/me/profile` | UTILISATEUR+ | utilisateur |
|  | `GET /api/me/dashboard`, `GET /api/me/kpis` | UTILISATEUR+ | agrégat 5 tables |
| **objectifs** | `GET /api/me/objectifs`, `GET /api/me/objectifs/actif` | UTILISATEUR+ | objectif_utilisateur |
| **biometrie** | `GET /api/me/mesures-biometriques` (paginé), `/latest`, `/charts?metric=` | UTILISATEUR+ | mesure_biometrique |
|  | `GET /api/admin/utilisateurs/:id/mesures-biometriques` | ADMIN+ | idem |
| **sommeil** | `GET /api/me/sommeil` (paginé), `/latest`, `/charts?metric=` | UTILISATEUR+ | mesure_sommeil_sante |
|  | `GET /api/admin/utilisateurs/:id/sommeil` | ADMIN+ | idem |
| **seances** | `GET /api/me/seances` (paginé), `/:id`, `/:id/exercices`, `/kpis`, `/charts` | UTILISATEUR+ | seance_entrainement + seance_exercice + exercice |
|  | `GET /api/admin/utilisateurs/:id/seances` | ADMIN+ | idem |
| **nutrition** | `GET /api/me/plats` (paginé), `/:id`, `/:id/lignes` | UTILISATEUR+ | plat + journal_alimentaire + aliment |
|  | `GET /api/me/journal-alimentaire` (paginé), `GET /api/me/nutrition/charts?metric=` | UTILISATEUR+ | idem |
|  | `GET /api/admin/utilisateurs/:id/plats` | ADMIN+ | idem |
| **exercices** | `GET /api/exercices` (paginé), `/:id`, `/filters` | public | exercice |
|  | `PUT /api/admin/exercices/:id` | ADMIN+ | idem |
| **aliments** | `GET /api/aliments` (paginé), `/:id` | public | aliment |
|  | `POST/PUT/DELETE /api/admin/aliments[/:id]` | ADMIN+ | idem |
| **photos** | `GET /api/me/photos-progression` | UTILISATEUR+ | progression_photo |
|  | `GET /api/admin/utilisateurs/:id/photos` | ADMIN+ | idem |
| **users** | `GET /api/admin/utilisateurs` (paginé), `/:id`, `/:id/resume`, `PATCH /:id/statut` | ADMIN+ | utilisateur + organisation |
| **organisations** | `GET/POST/PUT /api/super-admin/organisations[/:id]` | SUPER_ADMIN | organisation |
| **sources** | `GET /api/super-admin/sources`, `PUT /:id` | SUPER_ADMIN | source_donnees |
| **etl** | `GET /api/admin/etl/executions` (paginé), `/:id` | ADMIN+ | execution_etl |
|  | `GET /api/admin/etl/lots` (paginé), `/:id`, `PATCH /:id/statut` | ADMIN+ | lot_donnees |
|  | `GET /api/admin/etl/lots/:id/{resume\|raw\|staging\|controles\|impacts}` | ADMIN+ | lot+raw+stg+ctrl |
|  | `GET /api/admin/etl/compare?lotId=&entite=&refExterne=` | ADMIN+ | enregistrement_brut JOIN stg_import |
| **qualite** | `GET /api/admin/qualite/controles` (paginé), `/:id`, `/kpis` | ADMIN+ | controle_qualite_donnee |
|  | `GET /api/admin/qualite/charts?metric=levels\|decisions\|top-rules\|top-fields\|by-source\|by-lot\|timeline` | ADMIN+ | idem |
|  | `GET/PUT /api/admin/regles-qualite[/:id]` | ADMIN+ | regle_qualite |
| **dashboards** | `GET /api/admin/dashboard`, `/admin/dashboard/charts?metric=` | ADMIN+ | agrégats globaux |
|  | `GET /api/super-admin/dashboard`, `/monitoring/etl`, `/monitoring/qualite` | SUPER_ADMIN | agrégats globaux |
| **exports** | `GET /api/admin/exports/{utilisateurs\|nutrition\|sport\|sommeil\|qualite}.csv` (stream) | ADMIN+ | varie |

**Charts factorisés** : un seul endpoint `/charts?metric=...` par domaine au lieu d'un endpoint par métrique.

---

## 6. 3 patterns récurrents

### A — Liste paginée standard

```ts
@Get()
async list(@CurrentUser() user, @Query() q: ListBiometrieQueryDto) {
  return this.svc.list({ utilisateurId: user.id, ...q });
}
async list({ utilisateurId, page, pageSize, sortBy='mesureLe', sortOrder='desc', dateFrom, dateTo }) {
  return paginate(this.prisma.mesureBiometrique, this.prisma, {
    where: { utilisateurId, mesureLe: { gte: dateFrom, lte: dateTo } },
    orderBy: { [sortBy]: sortOrder }, page, pageSize,
  });
}
```

### B — Chart endpoint

```ts
@Get('charts')
async charts(@CurrentUser() user, @Query() q: ChartsQueryDto) {
  switch(q.metric) {
    case 'weight': return this.svc.weightSeries(user.id, q.dateFrom, q.dateTo);
    case 'bmi':    return this.svc.bmiSeries(user.id, q.dateFrom, q.dateTo);
    default: throw new BadRequestException(`metric inconnu: ${q.metric}`);
  }
}
```

### C — Route dédoublée me/admin

```ts
@Controller()
export class BiometrieController {
  @Get('me/mesures-biometriques') @Roles('UTILISATEUR','ADMIN','SUPER_ADMIN')
  mine(@CurrentUser() u, @Query() q) { return this.svc.list({ utilisateurId: u.id, ...q }); }

  @Get('admin/utilisateurs/:id/mesures-biometriques') @Roles('ADMIN','SUPER_ADMIN')
  forUser(@Param('id') id: number, @Query() q) { return this.svc.list({ utilisateurId: id, ...q }); }
}
```

---

## 7. Invariants MCD à enforcer

1. **`journal_alimentaire` XOR plat/aliment** : DTO + check `if (!platId && !alimentId) throw`.
2. **`objectif_utilisateur.actif_unique`** : service `setActive(objectifId)` fait un `$transaction` (désactive l'ancien actif puis active le nouveau). Index unique partiel `(utilisateurId, actifUnique=1)` au niveau DB.
3. **Ownership `/me/*`** : toujours `where: { utilisateurId: currentUser.id }` (jamais issu d'un query param). Filtrer dans le `where`, pas après lecture.
4. **SQL bruts autorisés (2 cas seulement)** :
   - Dashboards admin/super-admin lourds (GROUP BY multi-tables) → `$queryRaw` avec template tagué (sécurisé).
   - Export CSV streamé → `$queryRaw` paginé (`take:1000`), pas `$queryRawUnsafe`.

---

## 8. Plan de sprints

| Sprint | Livrable testable | Modules |
|---|---|---|
| S1 — Socle | `GET /api/exercices` répond, Swagger up, fake-auth via headers, paginate util couverte par tests | prisma, common/*, exercices, aliments |
| S2 — Espace user | `GET /api/me/dashboard` retourne 8 KPI réels | profil, objectifs, biometrie, sommeil, photos |
| S3 — Sport & nutrition | `GET /api/me/seances/:id` retourne séance + exercices ; `/api/me/plats/:id/lignes` retourne lignes + somme calories | seances, nutrition |
| S4 — Admin & ETL | `GET /api/admin/etl/lots/:id/raw\|staging\|controles\|impacts` + `/etl/compare` fonctionnent | users, etl, qualite |
| S5 — Super-admin & exports | dashboards globaux + CSV streamés OK | organisations, sources, dashboards, exports |

---

## 9. Definition of Done (par module)

- [ ] DTOs validés + documentés Swagger (`@ApiProperty`)
- [ ] Mapper `Prisma → ResponseDto` (jamais retourner Prisma direct)
- [ ] Tests unitaires service (happy path + 1 edge)
- [ ] Au moins 1 endpoint dans Swagger avec exemple
- [ ] Routes guardées (rôles explicites, public marqué `@Public`)
- [ ] Si liste : pagination + filtres dateFrom/dateTo + sort

---

## 10. Anti-patterns interdits (revue de code)

- `return this.prisma.user.findMany()` direct → fuite de colonnes (`mot_de_passe_hash` !).
- `where: { id: req.params.id }` sans check d'ownership pour `/me/*`.
- `try/catch` qui swallow et `return null` → laisser remonter au filter.
- Endpoints `?action=update_status` → préférer `PATCH /:id/statut`.
- Logique métier dans le contrôleur.
- `@Req() req` dans un service.

---

## 11. Hors scope explicite

- Authentification réelle (JWT, refresh, reset password) — stub uniquement.
- Upload de fichiers (photos servies via `image_path` existant).
- Notifications, emails.
- Frontend Next.js (séparément).
- Orchestration ETL temps réel — la base est peuplée hors-bande par le pipeline Python existant.
