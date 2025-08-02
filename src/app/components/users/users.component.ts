 import { Component, OnInit } from '@angular/core';
import { FormBuilder, FormGroup, Validators } from '@angular/forms';
import { MatDialog } from '@angular/material/dialog';
import { MatSnackBar } from '@angular/material/snack-bar';
import { User, UserRole } from 'src/app/models/users';
import { UserService } from 'src/app/services/users.service';
@Component({
  selector: 'app-users',
  templateUrl: './users.component.html',
  styleUrls: ['./users.component.css']
})
export class UsersComponent implements OnInit {
 users: User[] = [];
  displayedColumns: string[] = ['id', 'username', 'email', 'role', 'actions'];
  loading = true;
  currentUser: User | null = null;
  
  // Form related properties
  showUserForm = false;
  isEditMode = false;
  selectedUser: User | null = null;
  userForm: FormGroup;
  roles = Object.values(UserRole);
  hidePassword = true;
  
  // Delete confirmation
  showDeleteConfirmation = false;
  userToDelete: User | null = null;

  constructor(
    private userService: UserService,
    private snackBar: MatSnackBar,
    private fb: FormBuilder,
    private dialog: MatDialog
  ) {
    this.userForm = this.fb.group({
      username: ['', [Validators.required, Validators.minLength(3)]],
      email: ['', [Validators.required, Validators.email]],
      role: ['', Validators.required],
      password: ['', [Validators.minLength(6)]]
    });
  }

 ngOnInit(): void {
  this.loadUsers();
  this.loadCurrentUser();
  
  // Always show actions column for ADMIN/SUPER_ADMIN
  if (this.currentUser?.role === UserRole.SUPER_ADMIN || 
      this.currentUser?.role === UserRole.ADMIN) {
    this.displayedColumns.push('actions');
  }
}

  loadUsers(): void {
    this.loading = true;
    this.userService.getAllUsers().subscribe({
      next: (users) => {
        this.users = users;
        this.loading = false;
      },
      error: (err) => {
        console.error('Error loading users:', err);
        this.snackBar.open('Failed to load users', 'Close', { duration: 3000 });
        this.loading = false;
      }
    });
  }

  loadCurrentUser(): void {
    this.userService.getCurrentUser().subscribe({
      next: (user) => {
        this.currentUser = user;
      },
      error: (err) => {
        console.error('Error loading current user:', err);
      }
    });
  }

  openAddUser(): void {
    this.isEditMode = false;
    this.selectedUser = null;
    this.userForm.reset();
    this.userForm.get('password')?.setValidators([Validators.required, Validators.minLength(6)]);
    this.userForm.get('password')?.updateValueAndValidity();
    this.showUserForm = true;
  }

  openEditUser(user: User): void {
    this.isEditMode = true;
    this.selectedUser = user;
    this.userForm.patchValue({
      username: user.username,
      email: user.email,
      role: user.role,
      password: ''
    });
    this.userForm.get('password')?.setValidators([Validators.minLength(6)]);
    this.userForm.get('password')?.updateValueAndValidity();
    this.showUserForm = true;
  }

  submitUserForm(): void {
    if (this.userForm.valid) {
      const userData = this.userForm.value;
      
      if (this.isEditMode && this.selectedUser) {
        // For edit, include the ID and only update password if it was changed
        const updatedUser: User = {
          ...this.selectedUser,
          username: userData.username,
          email: userData.email,
          role: userData.role
        };

        if (userData.password) {
          updatedUser.password = userData.password;
        }

        this.userService.updateUser(this.selectedUser.id!, updatedUser).subscribe({
          next: () => {
            this.snackBar.open('User updated successfully', 'Close', { duration: 3000 });
            this.showUserForm = false;
            this.loadUsers();
          },
          error: (err) => {
            console.error('Error updating user:', err);
            this.snackBar.open('Failed to update user', 'Close', { duration: 3000 });
          }
        });
      } else {
        // For add, create new user
        this.userService.createUser(userData).subscribe({
          next: () => {
            this.snackBar.open('User created successfully', 'Close', { duration: 3000 });
            this.showUserForm = false;
            this.loadUsers();
          },
          error: (err) => {
            console.error('Error creating user:', err);
            this.snackBar.open('Failed to create user', 'Close', { duration: 3000 });
          }
        });
      }
    }
  }

  cancelUserForm(): void {
    this.showUserForm = false;
    this.userForm.reset();
  }

  confirmDelete(user: User): void {
    this.userToDelete = user;
    this.showDeleteConfirmation = true;
  }

  deleteUser(): void {
    if (this.userToDelete) {
      this.userService.deleteUser(this.userToDelete.id!).subscribe({
        next: () => {
          this.snackBar.open('User deleted successfully', 'Close', { duration: 3000 });
          this.showDeleteConfirmation = false;
          this.loadUsers();
        },
        error: (err) => {
          console.error('Error deleting user:', err);
          this.snackBar.open('Failed to delete user', 'Close', { duration: 3000 });
          this.showDeleteConfirmation = false;
        }
      });
    }
  }

  cancelDelete(): void {
    this.showDeleteConfirmation = false;
    this.userToDelete = null;
  }

  canDelete(user: User): boolean {
    return this.currentUser?.role === UserRole.SUPER_ADMIN && 
           user.id !== this.currentUser?.id;
  }

  canEdit(user: User): boolean {
  // Users cannot edit themselves in the table (they should use a profile page)
  if (user.id === this.currentUser?.id) {
    return false;
  }
  
  // SUPER_ADMIN can edit anyone except themselves
  if (this.currentUser?.role === UserRole.SUPER_ADMIN) {
    return true;
  }
  
  // ADMIN can edit non-SUPER_ADMIN users
  if (this.currentUser?.role === UserRole.ADMIN) {
    return user.role !== UserRole.SUPER_ADMIN;
  }
  
  return false;
}

  canAdd(): boolean {
    return this.currentUser?.role === UserRole.SUPER_ADMIN || 
           this.currentUser?.role === UserRole.ADMIN ||
           this.currentUser?.role === UserRole.CHEF_AGENCE;
  }

  // Add this method to your UsersComponent class
canShowActions(): boolean {
  return this.currentUser?.role === UserRole.SUPER_ADMIN || 
         this.currentUser?.role === UserRole.ADMIN;
}

  
}
