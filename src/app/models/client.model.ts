export class Placement {
  id?: number;
  naturePlacement?: string;
  montant?: number;
  duree?: number;
  tauxPropose?: number;
  origineFonds?: string;
  statut?: string;
  message?: string;
  codeAgence?: string;

  constructor(init?: Partial<Placement>) {
    this.id = init?.id;
    this.naturePlacement = init?.naturePlacement;
    this.montant = init?.montant;
    this.duree = init?.duree;
    this.tauxPropose = init?.tauxPropose;
    this.origineFonds = init?.origineFonds;
    this.statut = init?.statut;
    this.message = init?.message;
    this.codeAgence = init?.codeAgence;
  }
}

export class Client {
  id: number | null;
  name: string;
  hasUnpaidCredit: boolean;
  isLoyal: boolean; // Garde le même nom pour Angular
  registrationDate: Date;
  codeAgence: string | null;
  placements?: Placement[];

  constructor(data: Partial<Client> = {}) {
    this.id = data.id || null;
    this.name = data.name || '';
    this.hasUnpaidCredit = data.hasUnpaidCredit ?? false;
    this.isLoyal = data.isLoyal ?? false; // Initialisation explicite
    this.registrationDate = data.registrationDate ? new Date(data.registrationDate) : new Date();
    this.codeAgence = data.codeAgence || null;
    this.placements = data.placements ? data.placements.map(p => new Placement(p)) : [];
  }


  
  get isActuallyLoyal(): boolean {
    return this.isLoyal || this.shouldBeAutoLoyal || (this.placements?.length || 0) > 3;
  }

  get shouldBeAutoLoyal(): boolean {
    if (!this.registrationDate) return false;
    const sixMonthsLater = new Date(this.registrationDate);
    sixMonthsLater.setMonth(sixMonthsLater.getMonth() + 6);
    return new Date() >= sixMonthsLater;
  }

  getClientStatus(): { label: string, class: string, icon: string } {
    if (this.isLoyal) {
      return { 
        label: 'Client fidèle', 
        class: 'bg-success', 
        icon: 'fa-star' 
      };
    } else if (this.isActuallyLoyal) {
      return { 
        label: 'Client fidèle (auto)', 
        class: 'bg-warning', 
        icon: 'fa-star' 
      };
    } else {
      return { 
        label: 'Nouveau client', 
        class: 'bg-info', 
        icon: 'fa-user-plus' 
      };
    }
  }

  getClientAge(): string {
    if (!this.registrationDate) return 'N/A';
    
    try {
      const today = new Date();
      const regDate = new Date(this.registrationDate);
      const diffTime = Math.abs(today.getTime() - regDate.getTime());
      const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24)); 
      const months = Math.floor(diffDays / 30);
      
      if (months >= 12) {
        const years = Math.floor(months / 12);
        return `${years} an${years > 1 ? 's' : ''}`;
      }
      return `${months} mois`;
    } catch (e) {
      console.error('Error calculating client age:', e);
      return 'N/A';
    }
  }
}