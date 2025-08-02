import { Injectable } from '@angular/core';
import { HttpClient, HttpHeaders, HttpParams, HttpErrorResponse } from '@angular/common/http';
import { catchError, Observable, switchMap, throwError } from 'rxjs';
import { Reclamation, ReclamationReponse, StatutReclamation, Placement, ReclamationStats, Page } from '../models/reclamation';
import { AuthService } from './auth.service';
import { Router } from '@angular/router';

@Injectable({
  providedIn: 'root'
})
export class ReclamationService {
  private readonly apiUrl = 'http://localhost:8085/api/reclamations';
  private readonly placementsUrl = 'http://localhost:8085/placements';

  constructor(private http: HttpClient, private authService: AuthService , private router: Router) { }

  private getHeaders(): HttpHeaders {
    const token = this.authService.getToken();
    return new HttpHeaders({
      'Authorization': `Bearer ${token}`,
      'Content-Type': 'application/json'
    });
  }

  // Update handleError to work with interceptor
private handleError(error: HttpErrorResponse): Observable<never> {
    if (error.status === 401) {
        // Let the interceptor handle refresh
        return throwError(() => error);
    }
    return throwError(() => error);
}

  getAllReclamations(page: number, size: number, statut?: string): Observable<any> {
    let url = `${this.apiUrl}?page=${page}&size=${size}`;
    if (statut && statut !== 'all') {
      url += `&statut=${statut}`;
    }
    return this.http.get(url, { headers: this.getHeaders() }).pipe(
      catchError(error => this.handleError(error))
    );
  }

  getReclamationById(id: number): Observable<Reclamation> {
    return this.http.get<Reclamation>(`${this.apiUrl}/${id}`, {
      headers: this.getHeaders()
    }).pipe(
      catchError(error => this.handleError(error))
    );
  }

  createReclamation(reclamation: Reclamation): Observable<Reclamation> {
    return this.http.post<Reclamation>(this.apiUrl, reclamation, {
      headers: this.getHeaders()
    }).pipe(
      catchError(error => this.handleError(error))
    );
  }

  updateReclamation(id: number, reclamation: Reclamation): Observable<Reclamation> {
    return this.http.put<Reclamation>(`${this.apiUrl}/${id}`, reclamation, {
      headers: this.getHeaders()
    }).pipe(
      catchError(error => this.handleError(error))
    );
  }


deleteReclamation(id: number): Observable<void> {
  return this.http.delete<void>(
    `${this.apiUrl}/${id}`,
    { headers: this.getHeaders() }
  ).pipe(
    catchError(error => {
      if (error.status === 401) {
        // Let the interceptor handle refresh
        return throwError(() => error);
      }
      return throwError(() => error);
    })
  );
}




  addResponse(reclamationId: number, response: ReclamationReponse): Observable<ReclamationReponse> {
    const currentUser = this.authService.getCurrentUser();
    if (currentUser) {
      response.reponsePar = `${currentUser.username} (${currentUser.role})`;
    }

    const request$ = this.http.post<ReclamationReponse>(
      `${this.apiUrl}/${reclamationId}/reponses`,
      response,
      { headers: this.getHeaders() }
    );

    return request$.pipe(
      catchError(error => {
        if (error.status === 401) {
          return this.handleError(error).pipe(
            switchMap(() => this.addResponse(reclamationId, response))
          );
        }
        return throwError(() => error);
      })
    );
  }

  changeStatus(reclamationId: number, status: StatutReclamation): Observable<Reclamation> {
    const request$ = this.http.patch<Reclamation>(
      `${this.apiUrl}/${reclamationId}/statut`,
      { statut: status },
      { headers: this.getHeaders() }
    );

    return request$.pipe(
      catchError(error => {
        if (error.status === 401) {
          return this.handleError(error).pipe(
            switchMap(() => this.changeStatus(reclamationId, status))
          );
        }
        return throwError(() => error);
      })
    );
  }

  getReclamationsByAgence(
    codeAgence: string,
    page: number,
    size: number,
    statut?: StatutReclamation,
    placementId?: number | null,
    search?: string
  ): Observable<Page<Reclamation>> {
    let params = new HttpParams()
      .set('page', page.toString())
      .set('size', size.toString());

    if (statut) params = params.set('statut', statut);
    if (placementId !== undefined && placementId !== null) {
      params = params.set('placementId', placementId.toString());
    }
    if (search) params = params.set('search', search);

    return this.http.get<Page<Reclamation>>(`${this.apiUrl}/by-agence/${codeAgence}`, { 
      params,
      headers: this.getHeaders()
    }).pipe(
      catchError(error => this.handleError(error))
    );
  }

  getStats(): Observable<ReclamationStats> {
    return this.http.get<ReclamationStats>(`${this.apiUrl}/stats`, {
      headers: this.getHeaders()
    }).pipe(
      catchError(error => this.handleError(error))
    );
  }

  getPlacements(): Observable<Placement[]> {
    return this.http.get<Placement[]>(this.placementsUrl, {
      headers: this.getHeaders()
    }).pipe(
      catchError(error => this.handleError(error))
    );
  }

  deleteResponse(responseId: number): Observable<void> {
    return this.http.delete<void>(`${this.apiUrl}/reponses/${responseId}`, {
      headers: this.getHeaders()
    }).pipe(
      catchError(error => this.handleError(error))
    );
  }

  updateResponse(response: ReclamationReponse): Observable<ReclamationReponse> {
    return this.http.put<ReclamationReponse>(
      `${this.apiUrl}/reponses/${response.id}`,
      response,
      { headers: this.getHeaders() }
    ).pipe(
      catchError(error => this.handleError(error))
    );
  }

  markAsRead(id: number): Observable<Reclamation> {
    const request$ = this.http.patch<Reclamation>(
      `${this.apiUrl}/${id}/mark-as-read`,
      {},
      { headers: this.getHeaders() }
    );

    return request$.pipe(
      catchError(error => {
        if (error.status === 401) {
          return this.handleError(error).pipe(
            switchMap(() => this.markAsRead(id))
          );
        }
        return throwError(() => error);
      })
    );
  }

  getAllReclamationsCountByStatus(): Observable<ReclamationStats> {
    return this.http.get<ReclamationStats>(`${this.apiUrl}/stats`, {
      headers: this.getHeaders()
    }).pipe(
      catchError(error => this.handleError(error))
    );
  }
}