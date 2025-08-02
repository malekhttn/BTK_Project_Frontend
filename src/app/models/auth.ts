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
 role?: string;  // Make optional if not required
    codeAgence?: string; // Add if your backend expects it}
}
export enum UserRole {
  ADMIN = 'ADMIN',
  SUPER_ADMIN = 'SUPER_ADMIN',
  CHEF_AGENCE = 'CHEF_AGENCE'
}
