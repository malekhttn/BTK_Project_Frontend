import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { map } from 'rxjs/operators';
import { Client } from '../models/client.model';
import { AuthService } from './auth.service';
import { UserRole } from '../models/auth';

@Injectable({
  providedIn: 'root'
})
export class ClientService {
  private baseUrl = 'http://localhost:8085/clients';

  constructor(private http: HttpClient, private authService: AuthService) {}

  getAllClients(): Observable<Client[]> {
    return this.http.get<any[]>(`${this.baseUrl}/ALL`).pipe(
      map(clients => clients.map(c => new Client(c)))
    );
  }

  getAllClientsWithPlacements(): Observable<Client[]> {
    return this.http.get<any[]>(`${this.baseUrl}/with-placements`).pipe(
      map(clients => clients.map(c => new Client(c)))
    );
  }
// Dans client.service.ts

getClientsForForms(): Observable<Client[]> {
  const user = this.authService.getCurrentUser();
  
  if (user?.role === UserRole.CHEF_AGENCE && user.codeAgence) {
    return this.getClientsByAgence(user.codeAgence);
  }
  
  return this.getAllClients();
}
getClientsByAgence(codeAgence: string): Observable<Client[]> {
    return this.http.get<any[]>(`${this.baseUrl}/by-agence/${codeAgence}`, {
        headers: this.authService.getAuthHeaders()
    }).pipe(
        map(clients => clients.map(c => new Client(c)))
    );
}

  getClientById(id: number): Observable<Client> {
    return this.http.get<any>(`${this.baseUrl}/${id}`).pipe(
      map(client => new Client(client))
    );
  }

  getClientWithPlacements(id: number): Observable<Client> {
    return this.http.get<any>(`${this.baseUrl}/${id}/with-placements`).pipe(
      map(client => new Client(client))
    );
  }

createClient(client: Client): Observable<Client> {
    // Crée un objet propre pour l'envoi
    const clientToSend = {
      name: client.name,
      hasUnpaidCredit: client.hasUnpaidCredit,
      loyal: client.isLoyal, // Map vers le nom du champ backend
      codeAgence: client.codeAgence,
      registrationDate: client.registrationDate.toISOString().split('T')[0]
    };

    return this.http.post<Client>(this.baseUrl, clientToSend).pipe(
      map(response => new Client(response))
    );
  }

  updateClient(id: number, client: Client): Observable<Client> {
    const clientToSend = {
      name: client.name,
      hasUnpaidCredit: client.hasUnpaidCredit,
      loyal: client.isLoyal, // Map vers le nom du champ backend
      codeAgence: client.codeAgence
    };

    return this.http.put<Client>(`${this.baseUrl}/${id}`, clientToSend).pipe(
      map(response => new Client(response))
    );
  }


  deleteClient(id: number): Observable<void> {
    return this.http.delete<void>(`${this.baseUrl}/${id}`);
  }

  hasUnpaidCredit(clientId: number): Observable<boolean> {
    return this.http.get<boolean>(`${this.baseUrl}/${clientId}/hasUnpaidCredit`);
  }

  isLoyalClient(clientId: number): Observable<boolean> {
    return this.http.get<boolean>(`${this.baseUrl}/${clientId}/isLoyal`);
  }

  generateClientQRCode(id: number): Observable<string> {
    return this.http.get<string>(`${this.baseUrl}/${id}/qrcode-data`);
  }
}