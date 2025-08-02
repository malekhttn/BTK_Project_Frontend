import { Client } from "./client.model";

export enum PlacementNature {
  CAT = 'CAT',
  BDC = 'BDC',
  CD = 'CD'
}

export enum PlacementStatus {
  EN_ATTENTE = 'EN_ATTENTE',
  ACCEPTE = 'ACCEPTE',
  REFUSE = 'REFUSE'
}

export class Placement {
  id?: number;
  codeAgence?: string;
  typeClient?: string;
  pin?: string;
  naturePlacement?: PlacementNature;
  montant?: number;
  tauxPropose?: number;
  duree?: number;
  origineFonds?: string;
  engagementRelation?: boolean;
  tauxCredit?: number;
  nantissement?: boolean;
  statut: PlacementStatus = PlacementStatus.EN_ATTENTE;
  message?: string;
  client?: Client;
  clientId?: number | null;

  // Ajout d'une propriété pour stocker la liste des clients
  private static clientsList: Client[] = [];

  // Méthode statique pour définir la liste des clients
  static setClients(clients: Client[]): void {
    this.clientsList = clients;
  }

  constructor(init?: Partial<Placement>) {
    if (init) {
      Object.assign(this, init);
      
      if (init.clientId && !init.client) {
        this.client = { id: init.clientId } as Client;
      }
      else if (init.client) {
        this.client = new Client(init.client);
        this.clientId = init.client.id;
      }
      
      this.statut = init.statut || PlacementStatus.EN_ATTENTE;
      this.engagementRelation = init.engagementRelation ?? false;
      this.nantissement = init.nantissement ?? false;
    } else {
      this.statut = PlacementStatus.EN_ATTENTE;
      this.engagementRelation = false;
      this.nantissement = false;
    }
  }

  isPending(): boolean {
    return this.statut === PlacementStatus.EN_ATTENTE;
  }

  isAccepted(): boolean {
    return this.statut === PlacementStatus.ACCEPTE;
  }

  isRejected(): boolean {
    return this.statut === PlacementStatus.REFUSE;
  }

  getStatusDisplay(): string {
    switch(this.statut) {
      case PlacementStatus.EN_ATTENTE: return 'En attente';
      case PlacementStatus.ACCEPTE: return 'Accepté';
      case PlacementStatus.REFUSE: return 'Refusé';
      default: return this.statut;
    }
  }

  getClientName(): string {
    // Vérifie d'abord l'objet client attaché
    if (this.client && this.client.name) {
      return this.client.name;
    }
    // Ensuite vérifie si on a clientId et que la liste des clients est disponible
    if (this.clientId && Placement.clientsList.length > 0) {
      const client = Placement.clientsList.find(c => c.id === this.clientId);
      return client?.name || 'Non spécifié';
    }
    return 'Non spécifié';
  }
}