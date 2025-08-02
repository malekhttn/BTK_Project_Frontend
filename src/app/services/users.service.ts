import { Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { User, UserRole, UserProfileUpdate } from '../models/users';

@Injectable({
  providedIn: 'root'
})
export class UserService {
  private apiUrl = 'http://localhost:8085/users';

  constructor(private http: HttpClient) { }

  // Profile methods
  getCurrentUser(): Observable<User> {
    return this.http.get<User>(`${this.apiUrl}/me`);
  }

  updateProfile(userUpdate: User): Observable<User> {
    return this.http.put<User>(`${this.apiUrl}/profile`, userUpdate);
  }

    changePassword(
    currentPassword: string, 
    newPassword: string,
    isTempPasswordUser: boolean = false
  ): Observable<any> {
    let params = new HttpParams()
      .set('currentPassword', currentPassword)
      .set('newPassword', newPassword);
      
    if (isTempPasswordUser) {
      params = params.set('isTempPasswordUser', 'true');
    }
    
    return this.http.put(`${this.apiUrl}/change-password`, null, { params });
  }
  // Méthode pour créer un utilisateur (admin seulement)
  createUser(user: User): Observable<User> {
    return this.http.post<User>(this.apiUrl, user);
  }

  // Méthode pour obtenir tous les utilisateurs
  getAllUsers(): Observable<User[]> {
    return this.http.get<User[]>(this.apiUrl);
  }

  // Méthode pour obtenir un utilisateur par ID
  getUserById(id: number): Observable<User> {
    return this.http.get<User>(`${this.apiUrl}/${id}`);
  }

  // Méthode pour mettre à jour un utilisateur
  updateUser(id: number, user: User): Observable<User> {
    return this.http.put<User>(`${this.apiUrl}/${id}`, user);
  }

  // Méthode pour supprimer un utilisateur (super admin seulement)
  deleteUser(id: number): Observable<void> {
    return this.http.delete<void>(`${this.apiUrl}/${id}`);
  }

  // Méthode pour obtenir un utilisateur par username
  getUserByUsername(username: string): Observable<User> {
    return this.http.get<User>(`${this.apiUrl}/username/${username}`);
  }

 
}