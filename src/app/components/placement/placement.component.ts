import { Component, OnInit } from '@angular/core';
import { PlacementService } from '../../services/placement.service';
import { Placement, PlacementStatus } from '../../models/placement.model';
import { Client } from '../../models/client.model';
import { ClientService } from '../../services/client.service';
import { FileDownloadService } from 'src/app/services/file-download.service';
import { AuthService } from 'src/app/services/auth.service';
import { UserRole } from '../../models/users';

@Component({
  selector: 'app-placement',
  templateUrl: './placement.component.html',
  styleUrls: ['./placement.component.css']
})
export class PlacementComponent implements OnInit {
  placements: Placement[] = [];
  filteredPlacements: Placement[] = [];
  clients: Client[] = [];
  allClientsForForms: Client[] = [];

  selectedPlacement: Placement | null = null;
  newPlacement: Placement = new Placement();
  isEditing = false;
  isLoading = true;
  isCreating = false;
  isUpdating = false;
  errorMessage: string | null = null;
  showCreateForm = false;
  highlightNewPlacement: number | null = null;
  
  PlacementStatus = PlacementStatus;
  currentUserRole?: UserRole;
  currentUserCodeAgence?: string;

  constructor(
    private placementService: PlacementService,
    private clientService: ClientService,
    public authService: AuthService,
    private fileDownloadService: FileDownloadService
  ) {}

  ngOnInit(): void {
    this.currentUserRole = this.authService.getCurrentUser()?.role;
    this.currentUserCodeAgence = this.authService.getCurrentUser()?.codeAgence;
    this.loadData();
  }

  isAuthorized(): boolean {
    return this.currentUserRole === UserRole.ADMIN || 
           this.currentUserRole === UserRole.SUPER_ADMIN || 
           this.currentUserRole === UserRole.CHEF_AGENCE;
  }

 

  private handleError(error: any, reject?: (reason?: any) => void): void {
    console.error('An error occurred:', error);
    this.errorMessage = error.message || 'Une erreur est survenue';
    this.isLoading = false;
    if (reject) {
      reject(error);
    }
  }

loadPlacements(): Promise<void> {
  return new Promise((resolve, reject) => {
    this.placementService.getAllPlacements().subscribe({
      next: (data) => {
        Placement.setClients(this.clients);
        
        this.placements = data.map(placement => {
          if (placement.clientId && this.clients.length > 0) {
            placement.client = this.clients.find(c => c.id === placement.clientId);
          }
          return new Placement(placement);
        });
        
        this.filteredPlacements = [...this.placements];
        resolve();
      },
      error: (err) => this.handleError(err, reject)
    });
  });
}

// Dans placement.component.ts

loadClients(): Promise<void> {
  return new Promise((resolve, reject) => {
    // Appel différent selon le rôle pour optimiser les requêtes
    let clientsObservable;
    
    if (this.currentUserRole === UserRole.CHEF_AGENCE && this.currentUserCodeAgence) {
      // Pour les chefs d'agence, on charge seulement les clients de leur agence
      clientsObservable = this.clientService.getClientsByAgence(this.currentUserCodeAgence);
    } else {
      // Pour les admins/super-admins, on charge tous les clients
      clientsObservable = this.clientService.getAllClients();
    }

    clientsObservable.subscribe({
      next: (data) => {
        this.clients = data;
        Placement.setClients(this.clients);
        resolve();
      },
      error: (err) => {
        console.error('Échec du chargement des clients:', err);
        this.errorMessage = 'Impossible de charger la liste des clients';
        reject(err);
      }
    });
  });
}

// Nouvelle méthode pour charger TOUS les clients (utilisée dans les formulaires)
loadAllClientsForForms(): Promise<void> {
  return new Promise((resolve, reject) => {
    this.clientService.getAllClients().subscribe({
      next: (data) => {
        // On garde une copie de tous les clients pour les formulaires
        this.allClientsForForms = data;
        resolve();
      },
      error: (err) => {
        console.error('Échec du chargement de tous les clients:', err);
        reject(err);
      }
    });
  });
}

// Modifier loadData pour charger aussi tous les clients
loadData(): void {
  this.isLoading = true;
  this.errorMessage = null;
  
  Promise.all([
    this.loadPlacements(),
    this.loadClientsForForms() // Nouvelle méthode pour charger les clients des formulaires
  ]).finally(() => {
    this.isLoading = false;
  });
}
loadClientsForForms(): Promise<void> {
  return new Promise((resolve, reject) => {
    this.clientService.getClientsForForms().subscribe({
      next: (data) => {
        this.clients = data; // Utilisez directement clients pour les formulaires
        Placement.setClients(this.clients);
        resolve();
      },
      error: (err) => {
        console.error('Échec du chargement des clients:', err);
        this.errorMessage = 'Impossible de charger la liste des clients';
        reject(err);
      }
    });
  });
}
  resetNewPlacement(): void {
    this.newPlacement = new Placement({
      statut: PlacementStatus.EN_ATTENTE,
      engagementRelation: false,
      nantissement: false,
      codeAgence: this.currentUserCodeAgence
    });
  }

  filterPlacements(event: Event): void {
    const searchTerm = (event.target as HTMLInputElement).value.toLowerCase();
    if (!searchTerm) {
      this.filteredPlacements = [...this.placements];
      return;
    }
    this.filteredPlacements = this.placements.filter(placement => 
      (placement.naturePlacement?.toLowerCase().includes(searchTerm)) ||
      (placement.getClientName().toLowerCase().includes(searchTerm)) ||
      (placement.montant?.toString().includes(searchTerm)) ||
      (placement.codeAgence?.toLowerCase().includes(searchTerm))
    );
  }

  filterByStatus(event: Event): void {
    const status = (event.target as HTMLSelectElement).value;
    if (!status) {
      this.filteredPlacements = [...this.placements];
      return;
    }
    this.filteredPlacements = this.placements.filter(placement => 
      placement.statut === status
    );
  }

  toggleCreateForm(): void {
    this.showCreateForm = !this.showCreateForm;
    if (this.showCreateForm) {
      this.resetNewPlacement();
      this.selectedPlacement = null;
      this.isEditing = false;
    }
  }

  createPlacement(): void {
    if (!this.validateForm()) {
      return;
    }

    this.isCreating = true;
    this.errorMessage = null;
    
    // Ensure client is properly set
    if (this.newPlacement.clientId) {
      const selectedClient = this.clients.find(c => c.id === this.newPlacement.clientId);
      if (selectedClient) {
        this.newPlacement.client = new Client(selectedClient);
      }
    }

    this.placementService.createPlacement(this.newPlacement).subscribe({
      next: (data) => {
        const newPlacement = new Placement(data);
        this.placements.unshift(newPlacement);
        this.filteredPlacements.unshift(newPlacement);
        if (newPlacement.id) {
          this.highlightNewPlacement = newPlacement.id;
          setTimeout(() => this.highlightNewPlacement = null, 2000);
        }
        this.resetNewPlacement();
        this.showCreateForm = false;
        this.selectedPlacement = newPlacement;
        this.isCreating = false;
      },
      error: (err) => {
        console.error('Erreur lors de la création du placement:', err);
        this.errorMessage = 'Échec de la création du placement: ' + (err.error?.message || err.message);
        this.isCreating = false;
      }
    });
  }

  private validateForm(): boolean {
    if (!this.newPlacement.naturePlacement || 
        !this.newPlacement.montant || 
        !this.newPlacement.duree || 
        !this.newPlacement.clientId) {
      this.errorMessage = 'Veuillez remplir tous les champs obligatoires';
      return false;
    }
    
    if (this.newPlacement.montant <= 0) {
      this.errorMessage = 'Le montant doit être supérieur à 0';
      return false;
    }
    
    if (this.newPlacement.duree <= 0) {
      this.errorMessage = 'La durée doit être supérieure à 0';
      return false;
    }
    
    return true;
  }

  selectPlacement(placement: Placement): void {
    this.selectedPlacement = new Placement({
      ...placement,
      client: placement.client ? new Client(placement.client) : undefined
    });
    this.isEditing = false;
    this.showCreateForm = false;
  }

  
 // In placement.component.ts
// Update the updatePlacement method
updatePlacement(): void {
  if (!this.selectedPlacement?.id) return;
  
  this.isUpdating = true;
  this.errorMessage = null;

  // Ensure client is properly set
  if (this.selectedPlacement.clientId && !this.selectedPlacement.client) {
    const selectedClient = this.clients.find(c => c.id === this.selectedPlacement?.clientId);
    if (selectedClient) {
      this.selectedPlacement.client = new Client(selectedClient);
    }
  }

  this.placementService.updatePlacement(this.selectedPlacement.id, this.selectedPlacement)
    .subscribe({
      next: (data) => {
        const updatedPlacement = new Placement(data);
        this.updatePlacementInLists(updatedPlacement);
        this.isEditing = false; // Make sure to exit edit mode
        this.isUpdating = false;
        this.errorMessage = null;
      },
      error: (err) => {
        console.error('Erreur lors de la mise à jour du placement:', err);
        this.errorMessage = err.message || 'Échec de la mise à jour du placement';
        this.isUpdating = false;
      }
    });
}

// Update the startEdit method to properly initialize the form
startEdit(): void {
  if (!this.selectedPlacement) return;
  
  this.isEditing = true;
  this.showCreateForm = false;
  
  // Make sure we have a fresh copy for editing
  this.selectedPlacement = new Placement({
    ...this.selectedPlacement,
    client: this.selectedPlacement.client ? new Client(this.selectedPlacement.client) : undefined
  });
}

deletePlacement(id: number): void {
  if (confirm('Êtes-vous sûr de vouloir supprimer ce placement?')) {
    this.placementService.deletePlacement(id).subscribe({
      next: () => {
        this.placements = this.placements.filter(p => p.id !== id);
        this.filteredPlacements = this.filteredPlacements.filter(p => p.id !== id);
        if (this.selectedPlacement?.id === id) {
          this.selectedPlacement = null;
        }
        this.errorMessage = null;
      },
      error: (err) => {
        console.error('Erreur lors de la suppression du placement:', err);
        this.errorMessage = err.message || 'Échec de la suppression du placement';
      }
    });
  }
}

// In placement.component.ts
isAdmin(): boolean {
  return this.authService.hasRole(UserRole.ADMIN) || 
         this.authService.hasRole(UserRole.SUPER_ADMIN);
}

 // In placement.component.ts
acceptPlacement(id: number): void {
  this.placementService.acceptPlacement(id).subscribe({
    next: (data) => {
      const updatedPlacement = new Placement(data);
      this.updatePlacementInLists(updatedPlacement);
      if (this.selectedPlacement?.id === data.id) {
        this.selectedPlacement = updatedPlacement;
      }
      // Show success message
      this.errorMessage = null;
    },
    error: (err) => {
      console.error('Erreur lors de l\'acceptation du placement:', err);
      this.errorMessage = err.message || 'Échec de l\'acceptation du placement';
    }
  });
}

rejectPlacement(id: number): void {
  this.placementService.rejectPlacement(id).subscribe({
    next: (data) => {
      const updatedPlacement = new Placement(data);
      this.updatePlacementInLists(updatedPlacement);
      if (this.selectedPlacement?.id === data.id) {
        this.selectedPlacement = updatedPlacement;
      }
      // Show success message
      this.errorMessage = null;
    },
    error: (err) => {
      console.error('Erreur lors du refus du placement:', err);
      this.errorMessage = err.message || 'Échec du refus du placement';
    }
  });
}

  private updatePlacementInLists(updatedPlacement: Placement): void {
    this.placements = this.placements.map(p => 
      p.id === updatedPlacement.id ? updatedPlacement : p
    );
    this.filteredPlacements = this.filteredPlacements.map(p => 
      p.id === updatedPlacement.id ? updatedPlacement : p
    );
  }

  
  cancelEdit(): void {
    this.isEditing = false;
    if (this.selectedPlacement) {
      const original = this.placements.find(p => p.id === this.selectedPlacement?.id);
      if (original) {
        this.selectedPlacement = new Placement(original);
      }
    }
  }

  getStatusDisplay(status: PlacementStatus): string {
    switch(status) {
      case PlacementStatus.EN_ATTENTE: return 'En attente';
      case PlacementStatus.ACCEPTE: return 'Accepté';
      case PlacementStatus.REFUSE: return 'Refusé';
      default: return status;
    }
  }

  exportToExcel(): void {
    this.placementService.exportPlacementsToExcel().subscribe({
      next: (data) => {
        const today = new Date();
        const dateStr = today.toISOString().split('T')[0];
        this.fileDownloadService.downloadFile(data, `placements_${dateStr}.xlsx`);
      },
      error: (err) => {
        console.error('Error exporting to Excel:', err);
        this.errorMessage = 'Erreur lors de l\'export Excel';
      }
    });
  }

  onClientChange(event: any): void {
  const clientId = event.target.value;
  if (clientId) {
    const selectedClient = this.clients.find(c => c.id == clientId);
    if (selectedClient) {
      this.selectedPlacement!.client = new Client(selectedClient);
      this.selectedPlacement!.clientId = clientId;
    }
  } else {
    this.selectedPlacement!.client = undefined;
    this.selectedPlacement!.clientId = undefined;
  }
}
}