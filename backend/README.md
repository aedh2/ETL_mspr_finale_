# HealthAI Backend

NestJS 10 + Prisma 5 + MariaDB. Auth en stub (`X-User-Id` + `X-Role`) — voir spec dans `../docs/superpowers/specs/2026-04-26-backend-design.md`.

## Démarrage

```bash
cd backend
npm install
npm run prisma:generate          # génère le client Prisma
npm run start:dev                # http://localhost:3001/api
                                 # Swagger: http://localhost:3001/api/docs
```

## Tests

```bash
npm test                         # unitaires (Jest)
```

## Stub d'auth

Toutes les routes (sauf `@Public()`) exigent les headers :

```
X-User-Id: 1
X-Role: ADMIN          # UTILISATEUR | ADMIN | SUPER_ADMIN
```
