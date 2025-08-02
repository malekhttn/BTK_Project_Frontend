import { Component, OnInit } from '@angular/core';
import { Client, Placement } from 'src/app/models/client.model';
import { ClientService } from 'src/app/services/client.service';
import { MatSnackBar } from '@angular/material/snack-bar';
import { AuthService } from 'src/app/services/auth.service';
import { firstValueFrom } from 'rxjs';

@Component({
  selector: 'app-client',
  templateUrl: './client.component.html',
  styleUrls: ['./client.component.css']
})
export class ClientComponent implements OnInit {
  clients: Client[] = [];
  filteredClients: Client[] = [];
  selectedClient: Client | null = null;
  isLoading = true;
  errorMessage: string | null = null;
  searchTerm = '';
  isEditing = false;

  constructor(
    private clientService: ClientService,
    private snackBar: MatSnackBar,
    public authService: AuthService
  ) {}

  ngOnInit(): void {
    this.loadClients();
  }

  async loadClients(): Promise<void> {
    try {
      this.isLoading = true;
      this.errorMessage = null;
      
      let clients$;
      if (this.authService.currentUserRole === 'CHEF_AGENCE') {
        // Utiliser la nouvelle méthode qui retourne tous les clients de l'agence
        clients$ = this.clientService.getClientsByAgence(this.authService.currentUserCodeAgence || '');
      } else {
        clients$ = this.clientService.getAllClientsWithPlacements();
      }

      this.clients = await firstValueFrom(clients$);
      this.filteredClients = [...this.clients];
    } catch (err) {
      console.error('Error loading clients:', err);
      this.errorMessage = 'Erreur lors du chargement des clients';
      this.showNotification('Erreur lors du chargement des clients', 'error');
    } finally {
      this.isLoading = false;
    }
  }

  selectClient(client: Client): void {
    this.selectedClient = new Client(client);
  }

  openCreateModal(): void {
    this.selectedClient = new Client({
      id: null,
      name: '',
      hasUnpaidCredit: false,
      isLoyal: false,
      registrationDate: new Date(),
      codeAgence: this.authService.currentUserCodeAgence || null
    });
    this.isEditing = true;
  }

  openEditModal(client: Client): void {
    this.selectedClient = new Client(client);
    this.isEditing = true;
  }
  async saveClient(): Promise<void> {
    if (!this.selectedClient?.name) {
      this.showNotification('Le nom du client est obligatoire', 'error');
      return;
    }

    try {
      // S'assurer que les valeurs booléennes sont correctes
      const clientToSave = new Client({
        ...this.selectedClient,
        isLoyal: Boolean(this.selectedClient.isLoyal), // Force la conversion
        hasUnpaidCredit: Boolean(this.selectedClient.hasUnpaidCredit)
      });

      const operation = this.selectedClient.id
        ? this.clientService.updateClient(this.selectedClient.id, clientToSave)
        : this.clientService.createClient(clientToSave);

      const savedClient = await firstValueFrom(operation);
      this.showNotification('Client enregistré avec succès');
      
      await this.loadClients();
      this.isEditing = false;
    } catch (err) {
      console.error('Error saving client:', err);
      this.showNotification('Erreur lors de l\'enregistrement du client', 'error');
    }
  }

  async deleteClient(id: number | null): Promise<void> {
    if (!id) return;
    
    if (confirm('Êtes-vous sûr de vouloir supprimer ce client ?')) {
      try {
        await firstValueFrom(this.clientService.deleteClient(id));
        this.showNotification('Client supprimé avec succès');
        await this.loadClients();
        if (this.selectedClient?.id === id) {
          this.selectedClient = null;
        }
      } catch (err) {
        console.error('Error deleting client:', err);
        this.showNotification('Erreur lors de la suppression du client', 'error');
      }
    }
  }

  filterClients(): void {
    if (!this.searchTerm) {
      this.filteredClients = [...this.clients];
      return;
    }
    
    const term = this.searchTerm.toLowerCase();
    this.filteredClients = this.clients.filter(client => 
      client.name?.toLowerCase().includes(term) ||
      (client.codeAgence?.toLowerCase().includes(term)) ||
      (client.id?.toString().includes(term))
    );
  }

  showNotification(message: string, type: string = 'success'): void {
    this.snackBar.open(message, 'Fermer', {
      duration: 3000,
      panelClass: type === 'success' ? 'success-snackbar' : 'error-snackbar'
    });
  }

  getPlacementTypeClass(placement: Placement): string {
    if (!placement?.naturePlacement) return 'bg-secondary';
    
    const type = placement.naturePlacement.toLowerCase();
    switch(type) {
      case 'cat': return 'bg-primary';
      case 'bdc': return 'bg-info';
      case 'cd': return 'bg-success';
      default: return 'bg-secondary';
    }
  }

  getPlacementStatusClass(placement: Placement): string {
    if (!placement?.statut) return 'bg-secondary';
    
    const status = placement.statut.toLowerCase();
    switch(status) {
      case 'en attente': return 'bg-warning';
      case 'approuvé': return 'bg-success';
      case 'rejeté': return 'bg-danger';
      case 'en cours': return 'bg-info';
      case 'terminé': return 'bg-secondary';
      default: return 'bg-secondary';
    }
  }

  // Dans ClientComponent
validateClientForm(): boolean {
  if (!this.selectedClient) return false;
  
  // Validation du nom
  if (!this.selectedClient.name || this.selectedClient.name.trim().length < 2) {
    this.showNotification('Le nom doit contenir au moins 2 caractères', 'error');
    return false;
  }
  
  // Validation du code agence (sauf pour les chefs d'agence)
  if (this.authService.currentUserRole !== 'CHEF_AGENCE' && 
      (!this.selectedClient.codeAgence || this.selectedClient.codeAgence.trim().length === 0)) {
    this.showNotification('Le code agence est obligatoire', 'error');
    return false;
  }
  
  return true;
}


}
