import { Organisation, Utilisateur } from '@prisma/client';

export interface ProfilResponse {
  id: number;
  nomUtilisateur: string;
  prenom: string | null;
  nom: string | null;
  email: string;
  dateNaissance: Date | null;
  genre: string | null;
  tailleCm: number | null;
  role: string;
  statut: string;
  organisation: { id: number; nom: string } | null;
}

export function mapProfil(u: Utilisateur & { organisation: Organisation | null }): ProfilResponse {
  return {
    id: u.utilisateurId,
    nomUtilisateur: u.nomUtilisateur,
    prenom: u.prenom,
    nom: u.nom,
    email: u.email,
    dateNaissance: u.dateNaissance,
    genre: u.genre,
    tailleCm: u.tailleCm,
    role: u.role,
    statut: u.statut,
    organisation: u.organisation
      ? { id: u.organisation.organisationId, nom: u.organisation.nom }
      : null,
  };
}
