export enum StatutReclamation {
  EN_ATTENTE = 'EN_ATTENTE',
  EN_COURS = 'EN_COURS',
  RESOLUE = 'RESOLUE',
  REJETEE = 'REJETEE'
}

export enum ProblemePlacement {
  RETARD_PAIEMENT = 'RETARD_PAIEMENT',
  ERREUR_MONTANT = 'ERREUR_MONTANT',
  PROBLEME_ECHEANCE = 'PROBLEME_ECHEANCE',
  TAUX_INCORRECT = 'TAUX_INCORRECT',
  DOCUMENT_MANQUANT = 'DOCUMENT_MANQUANT',
  PRELEVEMENT_NON_AUTHORISE = 'PRELEVEMENT_NON_AUTHORISE',
  FRAIS_INATTENDUS = 'FRAIS_INATTENDUS',
  NON_RESPECT_DELAI = 'NON_RESPECT_DELAI',
  INFORMATION_INCORRECTE = 'INFORMATION_INCORRECTE',
  PROBLEME_RACHAT = 'PROBLEME_RACHAT',
  AUTRE_PROBLEME = 'AUTRE_PROBLEME'
}

export interface Placement {
  id: number;
  codeAgence: string;
}

export interface ReclamationReponse {
  id?: number;
  message: string;
  dateReponse?: Date | string;
  reponsePar?: string;
  reclamationId?: number;
}

export interface Reclamation {
  id?: number;
  placement?: Placement;
  placementId?: number;
  titre: string;
  typeProbleme: ProblemePlacement;
  description: string;
  statut: StatutReclamation;
  dateCreation?: Date | string;
  reponses?: ReclamationReponse[];
  lu?: boolean;
   isNew?: boolean;
  isUnread?: boolean;
  isRead?: boolean;
}

export interface ReclamationStats {
  NEW_TODAY: number;
  UNREAD: number;
  RESOLUE: number;
  EN_ATTENTE: number;
  EN_COURS: number;
  REJETEE: number;
  TOTAL: number;
  [key: string]: number; // Index signature
}
export interface Page<T> {
  content: T[];
  totalElements: number;
  totalPages: number;
  size: number;
  number: number;
}