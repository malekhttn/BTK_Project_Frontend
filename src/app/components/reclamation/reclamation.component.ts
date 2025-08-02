import { Component, OnInit, OnDestroy } from '@angular/core';
import { Reclamation, StatutReclamation, ProblemePlacement, ReclamationReponse, Placement, Page } from '../../models/reclamation';
import { ReclamationService } from '../../services/reclamation.service';
import { interval, Subscription, catchError, Observable, throwError, switchMap, of } from 'rxjs';
import { AuthService } from 'src/app/services/auth.service';
import { UserRole } from '../../models/users';
import { Router } from '@angular/router';

interface ReclamationStats {
  NEW_TODAY: number;
  UNREAD: number;
  RESOLUE: number;
  EN_ATTENTE: number;
  EN_COURS: number;
  REJETEE: number;
  TOTAL: number;
  [key: string]: number;
}

@Component({
  selector: 'app-reclamation',
  templateUrl: './reclamation.component.html',
  styleUrls: ['./reclamation.component.css']
})
export class ReclamationComponent implements OnInit, OnDestroy {
  StatutReclamation = StatutReclamation;
  UserRole = UserRole;

  allReclamationsStats: ReclamationStats = {
    NEW_TODAY: 0,
    UNREAD: 0,
    RESOLUE: 0,
    EN_ATTENTE: 0,
    EN_COURS: 0,
    REJETEE: 0,
    TOTAL: 0
  };

  reclamations: (Reclamation & { 
    expanded?: boolean, 
    newResponse?: string,
    isNew?: boolean,
    isUnread?: boolean,
    isRead?: boolean
  })[] = [];
  
  placements: Placement[] = [];
  editingResponse: { [key: number]: boolean } = {};
  editedResponseText: { [key: number]: string } = {};
  loadingResponses: { [key: number]: boolean } = {};
  loadingStats: boolean = true;

  stats: ReclamationStats = {
    NEW_TODAY: 0,
    UNREAD: 0,
    RESOLUE: 0,
    EN_ATTENTE: 0,
    EN_COURS: 0,
    REJETEE: 0,
    TOTAL: 0
  };
  
  newReclamation: Partial<Reclamation> = {
    statut: StatutReclamation.EN_ATTENTE
  };
  
  selectedStatus: string = 'all';
  selectedPlacement: number | null = null;
  searchQuery: string = '';
  
  currentPage: number = 0;
  pageSize: number = 20;
  totalPages: number = 1;
  totalElements: number = 0;
  
  isLoading: boolean = false;
  placementLoading: boolean = false;
  showNewReclamationModal: boolean = false;
  editingReclamation: boolean = false;
  
  notification = {
    show: false,
    message: '',
    type: 'success' as 'success' | 'danger'
  };

  statusOptions = [
    { value: StatutReclamation.EN_ATTENTE, label: 'En Attente' },
    { value: StatutReclamation.EN_COURS, label: 'En Cours' },
    { value: StatutReclamation.RESOLUE, label: 'Résolue' },
    { value: StatutReclamation.REJETEE, label: 'Rejetée' }
  ];

  problemTypes = Object.values(ProblemePlacement);

  private refreshSubscription!: Subscription;
  private readonly REFRESH_INTERVAL = 30000;

  constructor(
    private reclamationService: ReclamationService,
    public authService: AuthService,
    private router: Router
  ) {}

  ngOnInit(): void {
    this.loadPlacements();
    this.loadInitialData();
    this.setupAutoRefresh();
  }

  private loadInitialData(): void {
    this.loadingStats = true;
    this.reclamationService.getAllReclamationsCountByStatus().pipe(
      catchError(error => {
        console.error('Error loading stats:', error);
        return of(this.getDefaultStats());
      })
    ).subscribe(stats => {
      this.allReclamationsStats = stats;
      this.loadingStats = false;
      this.loadReclamations();
    });
  }

  private getDefaultStats(): ReclamationStats {
    return {
      NEW_TODAY: 0,
      UNREAD: 0,
      RESOLUE: 0,
      EN_ATTENTE: 0,
      EN_COURS: 0,
      REJETEE: 0,
      TOTAL: 0
    };
  }

  ngOnDestroy(): void {
    if (this.refreshSubscription) {
      this.refreshSubscription.unsubscribe();
    }
  }

  private setupAutoRefresh(): void {
    this.refreshSubscription = interval(this.REFRESH_INTERVAL).subscribe(() => {
      this.loadAllReclamationsStats();
      this.loadReclamations();
    });
  }

  private loadAllReclamationsStats(): void {
    this.loadingStats = true;
    this.reclamationService.getAllReclamationsCountByStatus().pipe(
      catchError(error => {
        console.error('Error loading stats:', error);
        return of(this.getDefaultStats());
      })
    ).subscribe(stats => {
      this.allReclamationsStats = stats;
      this.loadingStats = false;
    });
  }

  private updateReclamationStatuses(reclamations: Reclamation[]): void {
    const now = new Date();
    const fiveMinutesAgo = new Date(now.getTime() - (5 * 60 * 1000));
    
    reclamations.forEach(rec => {
      if (!rec.dateCreation) return;
      
      const creationDate = new Date(rec.dateCreation);
      rec.isNew = !rec.lu && creationDate > fiveMinutesAgo;
      rec.isUnread = !rec.lu && creationDate <= fiveMinutesAgo;
      rec.isRead = rec.lu || false;
    });
  }

  loadReclamations(): void {
    this.isLoading = true;
    const statutParam = this.selectedStatus !== 'all' ? this.selectedStatus as StatutReclamation : undefined;

    if (this.authService.currentUserRole === UserRole.CHEF_AGENCE) {
      const codeAgence = this.authService.currentUserCodeAgence;
      if (codeAgence) {
        this.reclamationService.getReclamationsByAgence(
          codeAgence,
          this.currentPage,
          this.pageSize,
          statutParam,
          this.selectedPlacement,
          this.searchQuery
        ).subscribe({
          next: (page: Page<Reclamation>) => {
            this.processReclamations(page.content);
            this.totalPages = page.totalPages;
            this.totalElements = page.totalElements;
          },
          error: (error) => {
            console.error('Error loading reclamations:', error);
            this.isLoading = false;
          }
        });
      }
    } else {
      this.reclamationService.getAllReclamations(
        this.currentPage,
        this.pageSize,
        statutParam as string
      ).subscribe({
        next: (response: any) => {
          this.processReclamations(response.content);
          this.totalPages = response.totalPages;
          this.totalElements = response.totalElements;
        },
        error: (error) => {
          console.error('Error loading reclamations:', error);
          this.isLoading = false;
        }
      });
    }
  }

  private processReclamations(reclamations: Reclamation[]): void {
    this.reclamations = reclamations.map(rec => ({
      ...rec,
      expanded: false,
      newResponse: '',
      isNew: false,
      isUnread: false,
      isRead: false
    }));
    this.updateReclamationStatuses(this.reclamations);
    this.isLoading = false;
    this.calculateStats();
  }

  addResponse(reclamation: Reclamation & { newResponse?: string }): void {
    if (!reclamation.newResponse?.trim() || !reclamation.id) return;

    const currentUser = this.authService.getCurrentUser();
    const currentUserRole = this.authService.currentUserRole;

    const response: ReclamationReponse = {
      message: reclamation.newResponse,
      reclamationId: reclamation.id,
      reponsePar: `${currentUserRole} (${currentUser?.username})`
    };

    const tempResponse: ReclamationReponse = {
      ...response,
      id: -1,
      dateReponse: new Date().toISOString()
    };

    if (!reclamation.reponses) {
      reclamation.reponses = [];
    }

    reclamation.reponses.push(tempResponse);
    const originalResponse = reclamation.newResponse;
    reclamation.newResponse = '';

    this.reclamationService.addResponse(reclamation.id, response).subscribe({
      next: (created) => {
        if (!reclamation.reponses) {
          reclamation.reponses = [];
                  this.updateStatsAfterAction();

        }
        
        created.reponsePar = `${currentUserRole} (${currentUser?.username})`;
        
        const index = reclamation.reponses.findIndex(r => r.id === -1);
        if (index !== -1) {
          reclamation.reponses[index] = created;
        } else {
          reclamation.reponses.push(created);
        }
        
        this.reclamations = [...this.reclamations];
      },
      error: (error) => {
        if (reclamation.reponses) {
          reclamation.reponses = reclamation.reponses.filter(r => r.id !== -1);
        }
        reclamation.newResponse = originalResponse;
        
        console.error('Error adding response:', error);
        if (error.status === 401) {
          this.showNotification('Session expired. Please login again.', 'danger');
          this.authService.logout();
          this.router.navigate(['/login']);
        } else {
          this.showNotification('Error adding response', 'danger');
        }
      }
    });
  }

  markAsRead(reclamation: Reclamation & { isNew?: boolean, isUnread?: boolean, isRead?: boolean }): void {
    if (reclamation.id && !reclamation.lu) {
      this.reclamationService.markAsRead(reclamation.id).subscribe({
        next: () => {
          reclamation.lu = true;
          reclamation.isNew = false;
          reclamation.isUnread = false;
          reclamation.isRead = true;
          this.calculateStats();
        },
        error: (error) => {
          console.error('Error marking as read:', error);
          this.showNotification('Erreur lors du marquage comme lu', 'danger');
        }
      });
    }
  }

  private calculateStats(): void {
    const now = new Date();
    const fiveMinutesAgo = new Date(now.getTime() - (5 * 60 * 1000));
    
    this.stats = {
      NEW_TODAY: this.reclamations.filter(r => 
        !r.lu && r.dateCreation && 
        new Date(r.dateCreation) > fiveMinutesAgo
      ).length,
      UNREAD: this.reclamations.filter(r => 
        !r.lu && r.dateCreation && 
        new Date(r.dateCreation) <= fiveMinutesAgo
      ).length,
      RESOLUE: this.reclamations.filter(r => r.statut === StatutReclamation.RESOLUE).length,
      EN_ATTENTE: this.reclamations.filter(r => r.statut === StatutReclamation.EN_ATTENTE).length,
      EN_COURS: this.reclamations.filter(r => r.statut === StatutReclamation.EN_COURS).length,
      REJETEE: this.reclamations.filter(r => r.statut === StatutReclamation.REJETEE).length,
      TOTAL: this.reclamations.length
    };

    // Mettre à jour également allReclamationsStats pour cohérence
    this.allReclamationsStats = {
      ...this.allReclamationsStats,
      ...this.stats
    };
  }
  loadStats(): void {
    this.reclamationService.getStats().subscribe({
      next: (stats: ReclamationStats) => {
        this.stats = {
          NEW_TODAY: stats.NEW_TODAY || 0,
          UNREAD: stats.UNREAD || 0,
          RESOLUE: stats.RESOLUE || 0,
          EN_ATTENTE: stats.EN_ATTENTE || 0,
          EN_COURS: stats.EN_COURS || 0,
          REJETEE: stats.REJETEE || 0,
          TOTAL: stats.TOTAL || 0
        };
      },
      error: (error: any) => {
        console.error('Error loading stats:', error);
        this.showNotification('Erreur lors du chargement des statistiques', 'danger');
      }
    });
  }

  filterByStatus(event: any): void {
    this.selectedStatus = event.target.value;
    this.currentPage = 0;
    this.loadReclamations();
  }

  filterByPlacement(event: any): void {
    const value = event.target.value;
    this.selectedPlacement = value === 'null' ? null : Number(value);
    this.currentPage = 0;
    this.loadReclamations();
  }

  applySearch(): void {
    this.currentPage = 0;
    this.loadReclamations();
  }
  
  resetFilters(): void {
    this.selectedStatus = 'all';
    this.selectedPlacement = null;
    this.searchQuery = '';
    this.currentPage = 0;
    this.loadReclamations();
  }

  loadPlacements(): void {
    this.placementLoading = true;
    this.reclamationService.getPlacements().subscribe({
      next: (placements: Placement[]) => {
        this.placements = placements;
        this.placementLoading = false;
      },
      error: (error) => {
        console.error('Error loading placements:', error);
        this.placementLoading = false;
        this.showNotification('Erreur lors du chargement des placements', 'danger');
      }
    });
  }

  loadReclamationDetails(id: number): void {
    this.loadingResponses[id] = true;
    this.reclamationService.getReclamationById(id).subscribe({
      next: (reclamation: Reclamation) => {
        const index = this.reclamations.findIndex(r => r.id === id);
        if (index !== -1) {
          this.reclamations[index] = {
            ...this.reclamations[index],
            ...reclamation,
            expanded: true
          };
        }
        this.loadingResponses[id] = false;
      },
      error: (error) => {
        console.error('Error loading reclamation details:', error);
        this.showNotification('Erreur lors du chargement des détails', 'danger');
        this.loadingResponses[id] = false;
      }
    });
  }

  toggleDetails(reclamation: Reclamation & { expanded?: boolean }): void {
    if (!reclamation.expanded) {
      reclamation.expanded = true;
      this.loadingResponses[reclamation.id!] = true;
      this.loadReclamationDetails(reclamation.id!);
    } else {
      reclamation.expanded = false;
      this.loadingResponses[reclamation.id!] = false;
    }
  }

  openNewReclamationModal(): void {
    this.newReclamation = {
      statut: StatutReclamation.EN_ATTENTE
    };
    this.editingReclamation = false;
    this.showNewReclamationModal = true;
  }

  closeNewReclamationModal(): void {
    this.showNewReclamationModal = false;
  }

  createReclamation(): void {
    if (!this.isReclamationValid()) return;
    
    this.reclamationService.createReclamation(this.newReclamation as Reclamation).subscribe({
      next: () => {
        this.showNotification('Réclamation créée avec succès');
        this.loadReclamations();
                this.updateStatsAfterAction();

        this.closeNewReclamationModal();
      },
      error: (error) => {
        this.showNotification('Erreur lors de la création', 'danger');
        console.error('Error:', error);
      }
    });
  }

  editReclamation(reclamation: Reclamation): void {
    this.newReclamation = { ...reclamation };
    this.editingReclamation = true;
    this.showNewReclamationModal = true;
  }

  updateReclamation(): void {
    if (!this.newReclamation.id || !this.isReclamationValid()) return;
    
    this.reclamationService.updateReclamation(this.newReclamation.id, this.newReclamation as Reclamation).subscribe({
      next: () => {
        this.showNotification('Réclamation mise à jour avec succès');
        this.loadReclamations();
        this.closeNewReclamationModal();
      },
      error: (error) => {
        this.showNotification('Erreur lors de la mise à jour', 'danger');
        console.error('Error:', error);
      }
    });
  }

  deleteReclamation(id: number): void {
    if (confirm('Êtes-vous sûr de vouloir supprimer cette réclamation ?')) {
      this.authService.refreshTokenIfNeeded().pipe(
        switchMap(() => this.reclamationService.deleteReclamation(id))
      ).subscribe({
        next: () => {
          this.showNotification('Réclamation supprimée avec succès');
          this.loadReclamations();
                  this.updateStatsAfterAction();

        },
        error: (error) => {
          if (error.status === 401) {
            this.showNotification('Session expirée. Veuillez vous reconnecter.', 'danger');
            this.authService.logout();
            this.router.navigate(['/login']);
          } else {
            this.showNotification('Erreur lors de la suppression', 'danger');
            console.error('Error:', error);
          }
        }
      });
    }
  }

  changeStatus(reclamation: Reclamation, newStatus: StatutReclamation): void {
    if (!reclamation.id) return;

    this.reclamationService.changeStatus(reclamation.id, newStatus).subscribe({
      next: (updatedReclamation) => {
        const index = this.reclamations.findIndex(r => r.id === reclamation.id);
        if (index !== -1) {
          this.reclamations[index].statut = newStatus;
                  this.updateStatsAfterAction();

        }
        
        this.showNotification(`Statut changé en "${this.getStatusText(newStatus)}"`);
        this.calculateStats();
      },
      error: (error) => {
        console.error('Error changing status:', error);
        this.showNotification('Erreur lors du changement de statut', 'danger');
      }
    });
  }

  onPageChange(page: number): void {
    this.currentPage = page;
    this.loadReclamations();
  }

  showNotification(message: string, type: 'success' | 'danger' = 'success') {
    this.notification = {
      show: true,
      message: message,
      type: type
    };
    setTimeout(() => this.dismissNotification(), 5000);
  }

  dismissNotification() {
    this.notification.show = false;
  }

  getStatusText(status: StatutReclamation | undefined): string {
    if (!status) return 'Inconnu';
    switch (status) {
      case StatutReclamation.EN_ATTENTE: return 'En Attente';
      case StatutReclamation.EN_COURS: return 'En Cours';
      case StatutReclamation.RESOLUE: return 'Résolue';
      case StatutReclamation.REJETEE: return 'Rejetée';
      default: return status;
    }
  }

  getProblemTypeLabel(type: ProblemePlacement | undefined): string {
    if (!type) return 'Inconnu';
    switch (type) {
      case ProblemePlacement.RETARD_PAIEMENT: return 'Retard de paiement';
      case ProblemePlacement.ERREUR_MONTANT: return 'Erreur de montant';
      case ProblemePlacement.PROBLEME_ECHEANCE: return 'Problème d\'échéance';
      case ProblemePlacement.TAUX_INCORRECT: return 'Taux incorrect';
      case ProblemePlacement.DOCUMENT_MANQUANT: return 'Document manquant';
      case ProblemePlacement.PRELEVEMENT_NON_AUTHORISE: return 'Prélèvement non autorisé';
      case ProblemePlacement.FRAIS_INATTENDUS: return 'Frais inattendus';
      case ProblemePlacement.NON_RESPECT_DELAI: return 'Non-respect du délai';
      case ProblemePlacement.INFORMATION_INCORRECTE: return 'Information incorrecte';
      case ProblemePlacement.PROBLEME_RACHAT: return 'Problème de rachat';
      case ProblemePlacement.AUTRE_PROBLEME: return 'Autre problème';
      default: return type;
    }
  }

  isReclamationValid(): boolean {
    return !!this.newReclamation.placementId && 
           !!this.newReclamation.titre && 
           !!this.newReclamation.typeProbleme && 
           !!this.newReclamation.description;
  }

  deleteResponse(reclamationId: number, responseId: number): void {
    if (confirm('Êtes-vous sûr de vouloir supprimer cette réponse ?')) {
      this.reclamationService.deleteResponse(responseId).subscribe({
        next: () => {
          this.showNotification('Réponse supprimée avec succès');
          const reclamation = this.reclamations.find(r => r.id === reclamationId);
          if (reclamation && reclamation.reponses) {
            reclamation.reponses = reclamation.reponses.filter(r => r.id !== responseId);
          }
        },
        error: (error) => {
          this.showNotification('Erreur lors de la suppression', 'danger');
          console.error('Error:', error);
        }
      });
    }
  }

  startEditResponse(response: ReclamationReponse): void {
    this.editingResponse[response.id!] = true;
    this.editedResponseText[response.id!] = response.message;
  }

  cancelEditResponse(responseId: number): void {
    this.editingResponse[responseId] = false;
    this.editedResponseText[responseId] = '';
  }

  saveEditedResponse(reclamationId: number, response: ReclamationReponse): void {
    if (!this.editedResponseText[response.id!]?.trim()) return;

    const updatedResponse: ReclamationReponse = {
      ...response,
      message: this.editedResponseText[response.id!]
    };

    this.reclamationService.updateResponse(updatedResponse).subscribe({
      next: () => {
        this.showNotification('Réponse modifiée avec succès');
        this.editingResponse[response.id!] = false;
        const reclamation = this.reclamations.find(r => r.id === reclamationId);
        if (reclamation && reclamation.reponses) {
          const index = reclamation.reponses.findIndex(r => r.id === response.id);
          if (index !== -1) {
            reclamation.reponses[index] = updatedResponse;
          }
        }
      },
      error: (error) => {
        this.showNotification('Erreur lors de la modification', 'danger');
        console.error('Error:', error);
      }
    });
  }

  getPercentage(count: number | undefined): number {
    if (count === undefined || count === 0) return 0;
    const total = this.allReclamationsStats['TOTAL'] || 1;
    return Math.round((count / total) * 100);
  }

  getPageNumbers(): number[] {
    const pagesToShow = 5;
    const startPage = Math.max(0, this.currentPage - Math.floor(pagesToShow / 2));
    const endPage = Math.min(this.totalPages - 1, startPage + pagesToShow - 1);
    
    return Array.from({ length: endPage - startPage + 1 }, (_, i) => startPage + i + 1);
  }

  isCurrentUserResponse(response: ReclamationReponse): boolean {
    const currentUser = this.authService.getCurrentUser();
    if (!currentUser || !response.reponsePar) return false;
    return response.reponsePar.includes(currentUser.username);
  }

   private updateStatsAfterAction(): void {
    this.calculateStats();
    this.loadAllReclamationsStats(); // Pour synchroniser avec le serveur
  }
}