import { Injectable } from '@angular/core';
import { HttpClient, HttpErrorResponse, HttpHeaders } from '@angular/common/http';
import { catchError, map, Observable, throwError } from 'rxjs';
import { Placement, PlacementStatus } from '../models/placement.model';
import { Client } from '../models/client.model';
import { AuthService } from './auth.service';
import { UserRole } from '../models/users';

@Injectable({
  providedIn: 'root'
})
export class PlacementService {
  private apiUrl = 'http://localhost:8085/placements';
  private baseUrlL = 'http://localhost:8085/clients';

  constructor(private http: HttpClient, private authService: AuthService) { }

  getAllClients(): Observable<Client[]> {
    return this.http.get<Client[]>(`${this.baseUrlL}/ALL`, this.getHeaders());
  }
 getClientsForCurrentUser(): Observable<Client[]> {
  const user = this.authService.getCurrentUser();
  
  // Pour les chefs d'agence, on utilise leur codeAgence
  if (user?.role === UserRole.CHEF_AGENCE && user.codeAgence) {
    return this.http.get<Client[]>(
      `${this.baseUrlL}/by-agence/${user.codeAgence}`,
      this.getHeaders()
    );
  }
  
  // Pour les autres rôles (ADMIN/SUPER_ADMIN), on récupère tous les clients
  return this.http.get<Client[]>(`${this.baseUrlL}/ALL`, this.getHeaders());
}

  createPlacement(placement: Placement): Observable<Placement> {
    // Ensure client data is properly structured
    if (placement.clientId && !placement.client) {
      placement.client = { id: placement.clientId } as Client;
    }
    
    placement.statut = placement.statut || PlacementStatus.EN_ATTENTE;
    
    const user = this.authService.getCurrentUser();
    if (user?.role === UserRole.CHEF_AGENCE && user.codeAgence) {
      placement.codeAgence = user.codeAgence;
    }
    
    return this.http.post<Placement>(this.apiUrl, placement, this.getHeaders());
  }

  private getHeaders(): { headers: HttpHeaders } {
    return {
      headers: new HttpHeaders({
        'Authorization': `Bearer ${this.authService.getToken()}`,
        'Content-Type': 'application/json'
      })
    };
  }

  getAllPlacements(): Observable<Placement[]> {
  const user = this.authService.getCurrentUser();
  
  if (user?.role === UserRole.CHEF_AGENCE && user.codeAgence) {
    return this.http.get<Placement[]>(
      `${this.apiUrl}/by-agence/${user.codeAgence}`,
      this.getHeaders()
    ).pipe(
      map(placements => placements.map(p => new Placement(p))),
      catchError(this.handleError)
    );
  }
  
  return this.http.get<Placement[]>(this.apiUrl, this.getHeaders()).pipe(
    map(placements => placements.map(p => new Placement(p))),
    catchError(this.handleError)
  );
}

private handleError(error: HttpErrorResponse) {
  console.error('An error occurred:', error);
  return throwError(() => error);
}
  getPlacementById(id: number): Observable<Placement> {
    return this.http.get<Placement>(`${this.apiUrl}/${id}`, this.getHeaders()).pipe(
      catchError(error => {
        console.error('Error fetching placement:', error);
        return throwError(() => error);
      })
    );
  }

  updatePlacement(id: number, placement: Placement): Observable<Placement> {
  // Convert Placement to PlacementDTO before sending
  const placementDTO = this.convertToDTO(placement);
  
  return this.http.put<Placement>(
    `${this.apiUrl}/${id}`, 
    placementDTO, 
    this.getHeaders()
  ).pipe(
    catchError(error => {
      if (error.status === 401) {
        return throwError(() => new Error('Session expired, please try again'));
      }
      return throwError(() => error);
    })
  );
}

private convertToDTO(placement: Placement): any {
  return {
    id: placement.id,
    codeAgence: placement.codeAgence,
    typeClient: placement.typeClient,
    pin: placement.pin,
    naturePlacement: placement.naturePlacement,
    montant: placement.montant,
    tauxPropose: placement.tauxPropose,
    duree: placement.duree,
    origineFonds: placement.origineFonds,
    engagementRelation: placement.engagementRelation,
    tauxCredit: placement.tauxCredit,
    nantissement: placement.nantissement,
    statut: placement.statut,
    message: placement.message,
    clientId: placement.clientId
  };
}

  deletePlacement(id: number): Observable<void> {
    return this.http.delete<void>(`${this.apiUrl}/${id}`, this.getHeaders());
  }
  private ensureAuthenticated(): void {
  if (!this.authService.isAuthenticated()) {
    this.authService.logout();
    throw new Error('Session expirée');
  }
}

 acceptPlacement(id: number): Observable<Placement> {
  this.ensureAuthenticated();

  return this.http.patch<Placement>(
    `${this.apiUrl}/${id}/accept`, 
    {}, 
    this.getHeaders()
  ).pipe(
    catchError(error => {
      if (error.status === 401) {
        // The interceptor will handle the refresh automatically
        return throwError(() => new Error('Session expired, please try again'));
      }
      return throwError(() => error);
    })
  );
}
  rejectPlacement(id: number): Observable<Placement> {
  return this.http.patch<Placement>(`${this.apiUrl}/${id}/reject`, {}, this.getHeaders()).pipe(
    catchError(error => {
      console.error('Error rejecting placement:', error);
      if (error.status === 403) {
        throw new Error('Vous n\'avez pas les autorisations nécessaires pour cette action');
      }
      throw error;
    })
  );
}
  exportPlacementsToExcel(): Observable<Blob> {
    return this.http.get(`${this.apiUrl}/export/excel`, {
      responseType: 'blob',
      headers: new HttpHeaders({
        'Authorization': `Bearer ${this.authService.getToken()}`
      })
    });
  }

  getPlacementsByAgence(codeAgence: string): Observable<Placement[]> {
    return this.http.get<Placement[]>(`${this.apiUrl}/by-agence/${codeAgence}`, this.getHeaders());
  }
}