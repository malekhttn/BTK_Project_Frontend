import { Injectable } from '@angular/core';
import { HttpClient, HttpErrorResponse, HttpHeaders, HttpParams } from '@angular/common/http';
import { Observable, BehaviorSubject, throwError, of } from 'rxjs';
import { catchError, tap } from 'rxjs/operators';
import { JwtHelperService } from '@auth0/angular-jwt';
import { Router } from '@angular/router';
import { CurrentUser, UserRole } from '../models/users';
import { jwtDecode } from 'jwt-decode';
export interface AuthResponse {
  token: string;
}

export interface UserCredentials {
  username: string;
  password: string;
}

export interface UserRegistration {
  username: string;
  password: string;
  email: string;
  role: string;
}

@Injectable({
  providedIn: 'root'
})
export class AuthService {
  private apiUrl = 'http://localhost:8085/api/auth';
  private tokenKey = 'auth_token';
  public currentUserSubject = new BehaviorSubject<any>(null);
  public currentUserRole: UserRole | null = null;
  private _currentUserCodeAgence: string | null = null;

  constructor(
    private http: HttpClient,
    private jwtHelper: JwtHelperService,
    private router: Router
  ) {
    this.loadCurrentUser();
  }

  setTokens(token: string, refreshToken: string): void {
  localStorage.setItem('token', token);
  localStorage.setItem('refresh_token', refreshToken);
}
 isTokenExpired(): boolean {
  const token = this.getToken();
  if (!token) return true;
  
  try {
    const decoded = jwtDecode<{ exp?: number }>(token);
    return decoded.exp ? decoded.exp < Date.now() / 1000 : true;
  } catch {
    return true;
  }
}
refreshTokenIfNeeded(): Observable<any> {
  if (this.isTokenExpired()) {
    return this.refreshToken();
  }
  return of(null);
}
login(credentials: UserCredentials): Observable<AuthResponse> {
    return this.http.post<AuthResponse>(`${this.apiUrl}/login`, credentials).pipe(
      tap(response => {
        this.storeToken(response.token);
        const decoded = this.jwtHelper.decodeToken(response.token);
        const user: CurrentUser = {
          username: decoded.sub,
          role: decoded.role as UserRole,
          codeAgence: decoded.codeAgence
        };
        this.currentUserSubject.next(user);
        this.currentUserRole = decoded.role;
        this._currentUserCodeAgence = decoded.codeAgence;
      }),
      catchError(error => {
        console.error('Login error:', error);
        return throwError(() => this.getErrorMessage(error));
      })
    );
  }
 private getErrorMessage(error: any): string {
    if (error.error?.message) {
      return error.error.message;
    }
    if (error.status === 401) {
      return 'Nom d\'utilisateur ou mot de passe incorrect';
    }
    return 'Une erreur est survenue lors de la connexion';
  }

  register(userData: UserRegistration): Observable<any> {
    const headers = new HttpHeaders({
        'Content-Type': 'application/json'
    });
    
    return this.http.post(`${this.apiUrl}/register`, userData, { headers })
        .pipe(
            catchError((error: HttpErrorResponse) => {
                console.error('Registration error:', error);
                let errorMsg = 'Registration failed';
                if (error.error?.message) {
                    errorMsg = error.error.message;
                } else if (error.status === 403) {
                    errorMsg = 'Access denied - check server configuration';
                }
                return throwError(() => new Error(errorMsg));
            })
        );
}

  forgotPassword(email: string): Observable<any> {
    return this.http.post(`${this.apiUrl}/forgot-password`, { email });
  }

 
 
  loadCurrentUser(): void {
    const token = this.getToken();
    if (token && !this.jwtHelper.isTokenExpired(token)) {
      const decoded = this.jwtHelper.decodeToken(token);
      const user: CurrentUser = {
        username: decoded.sub,
        role: decoded.role,
        codeAgence: decoded.codeAgence
      };
      this.currentUserSubject.next(user);
      this.currentUserRole = decoded.role;
      this._currentUserCodeAgence = decoded.codeAgence;
    }
  }

  getToken(): string {
    return localStorage.getItem(this.tokenKey) || '';
  }

  get currentUserCodeAgence(): string | null {
    return this._currentUserCodeAgence;
  }

  isAuthenticated(): boolean {
    const token = this.getToken();
    return token ? !this.jwtHelper.isTokenExpired(token) : false;
  }



  getAuthHeaders(): { [header: string]: string } {
  return {
    'Authorization': `Bearer ${this.getToken()}`
  };
}
sendAutoResetPassword(username: string): Observable<any> {
    return this.http.post(`${this.apiUrl}/auto-reset-password`, null, {
      params: new HttpParams().set('username', username),
      observe: 'response'
    }).pipe(
      catchError((error: HttpErrorResponse) => {
        let errorMsg = 'Failed to send password reset';
        
        if (error.status === 404) {
          errorMsg = 'User not found';
        } else if (error.status === 400) {
          errorMsg = 'User has no email address configured';
        } else if (error.status === 503) {
          errorMsg = 'Email service temporarily unavailable. Please try again later.';
        } else if (error.error?.message) {
          errorMsg = error.error.message;
        }
        
        return throwError(() => new Error(errorMsg));
      })
    );
}
  
  // Puis dans auth.service.ts
getCurrentUser(): CurrentUser | null {
    const token = this.getToken();
    if (!token) return null;

    const decoded = this.jwtHelper.decodeToken(token);
    return {
      username: decoded.sub,
      role: decoded.role,
      codeAgence: decoded.codeAgence
    };
  }

autoLogin(credentials: { username: string, password: string }): Observable<AuthResponse> {
  const params = new HttpParams()
    .set('username', credentials.username)
    .set('password', credentials.password);

  return this.http.post<AuthResponse>(`${this.apiUrl}/auto-login`, params.toString(), {
    headers: new HttpHeaders({
      'Content-Type': 'application/x-www-form-urlencoded'
    })
  }).pipe(
    tap(response => {
      if (response?.token) {
        this.storeToken(response.token);
        const decoded = this.jwtHelper.decodeToken(response.token);
        const user: CurrentUser = {
          username: decoded.sub,
          role: decoded.role as UserRole,
          codeAgence: decoded.codeAgence
        };
        this.currentUserSubject.next(user);
      }
    }),
    catchError(error => {
      console.error('Auto login error:', error);
      let errorMsg = 'Auto login failed';
      if (error.error?.message) {
        errorMsg = error.error.message;
      } else if (error.status === 401) {
        errorMsg = 'Invalid temporary credentials';
      }
      return throwError(() => new Error(errorMsg));
    })
  );
}
// In auth.service.ts
hasRole(role: UserRole): boolean {
  const user = this.getCurrentUser();
  return user?.role === role;
}

hasAnyRole(roles: UserRole[]): boolean {
  const user = this.getCurrentUser();
  return user ? roles.includes(user.role) : false;
}

 getRefreshToken(): string | null {
    return localStorage.getItem('refresh_token');
  }

 // Update the refreshToken method
refreshToken(): Observable<any> {
    const refreshToken = this.getRefreshToken();
    if (!refreshToken || !this.hasValidRefreshToken()) {
        this.logout();
        return throwError(() => new Error('No valid refresh token available'));
    }

    return this.http.post(`${this.apiUrl}/refresh-token`, { refreshToken }).pipe(
        tap((response: any) => {
            if (response?.token) {
                this.storeToken(response.token);
                const decoded = this.jwtHelper.decodeToken(response.token);
                const user: CurrentUser = {
                    username: decoded.sub,
                    role: decoded.role as UserRole,
                    codeAgence: decoded.codeAgence
                };
                this.currentUserSubject.next(user);
            }
        }),
        catchError(error => {
            this.logout();
            return throwError(() => error);
        })
    );
}
storeToken(token: string, refreshToken?: string): void {
    localStorage.setItem(this.tokenKey, token);
    if (refreshToken) {
        localStorage.setItem('refresh_token', refreshToken);
    }
    this.loadCurrentUser();
}

hasRefreshToken(): boolean {
    return !!localStorage.getItem('refresh_token');
}
hasValidRefreshToken(): boolean {
  const refreshToken = this.getRefreshToken();
  if (!refreshToken) return false;
  
  try {
    const decoded = jwtDecode<{ exp?: number }>(refreshToken);
    return decoded.exp ? decoded.exp > Date.now() / 1000 : false;
  } catch {
    return false;
  }
}
logout(): void {
  localStorage.removeItem(this.tokenKey);
  localStorage.removeItem('refresh_token');
  this.currentUserSubject.next(null);
  this.router.navigate(['/login']);
}
 isUsingTempPassword(): boolean {
    const token = this.getToken();
    if (!token) return false;
    
    try {
      const decoded = jwtDecode<any>(token);
      return decoded.tempPassword === true;
    } catch {
      return false;
    }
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
    
    return this.http.put(`${this.apiUrl}/change-password`, null, { params })
      .pipe(catchError(this.handleError));
  }

  private handleError(error: HttpErrorResponse) {
    let errorMessage = 'An error occurred';
    if (error.error instanceof ErrorEvent) {
      errorMessage = error.error.message;
    } else {
      errorMessage = error.error?.message || error.statusText;
    }
    return throwError(() => new Error(errorMessage));
  }


}