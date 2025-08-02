export enum UserRole {
  ADMIN = 'ADMIN',
  SUPER_ADMIN = 'SUPER_ADMIN',
  CHEF_AGENCE = 'CHEF_AGENCE'
}

export interface User {
  id?: number;
  username: string;
  email: string;
  role: UserRole;
  password?: string;
  resetToken?: string;
  resetTokenExpiry?: Date;
}

export interface UserProfileUpdate {
  username?: string;
  email?: string;
  currentPassword?: string;
  newPassword?: string;
}
export interface CurrentUser {
  username: string;
  role: UserRole;
  codeAgence?: string;
  // autres propriétés utilisateur...
}
export interface CurrentUser {
  username: string;
  role: UserRole;
  codeAgence?: string;
}


