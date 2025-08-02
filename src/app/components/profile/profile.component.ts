import { Component, OnInit } from '@angular/core';
import { FormBuilder, FormGroup, Validators } from '@angular/forms';
import { UserService } from '../../services/users.service';
import { User, UserRole } from '../../models/users';
import { ToastrService } from 'ngx-toastr';
import { AuthService } from 'src/app/services/auth.service';
import { Router } from '@angular/router';

@Component({
  selector: 'app-profile',
  templateUrl: './profile.component.html',
  styleUrls: ['./profile.component.css']
})
export class ProfileComponent implements OnInit {
   UserRole = UserRole;
  
  profileForm: FormGroup;
  passwordForm: FormGroup;
  currentUser: User = {
    username: '',
    email: '',
    role: UserRole.CHEF_AGENCE,
    password: ''
  };
  isLoading = false;
  isEditing = false;
   hideCurrentPassword = true;
  hideNewPassword = true;
  hideConfirmPassword = true;;
  isTempPasswordUser = false;

  constructor(
    private fb: FormBuilder,
    private userService: UserService,
        private authService: AuthService,
    private router: Router,

    private toastr: ToastrService
  ) {
    this.profileForm = this.fb.group({
      username: ['', [Validators.required, Validators.minLength(3)]],
      email: ['', [Validators.required, Validators.email]]
    });

    this.passwordForm = this.fb.group({
      currentPassword: ['', [Validators.required, Validators.minLength(6)]],
      newPassword: ['', [Validators.required, Validators.minLength(6)]],
      confirmPassword: ['', [Validators.required]]
    }, { validator: this.checkPasswords });
  }

 

  ngOnInit(): void {
    this.loadUserProfile();
        this.checkTempPasswordStatus();

  }
 checkPasswords(group: FormGroup) {
    const pass = group.get('newPassword')?.value;
    const confirmPass = group.get('confirmPassword')?.value;
    return pass === confirmPass ? null : { notSame: true };
  }

  checkTempPasswordStatus(): void {
    this.isTempPasswordUser = this.authService.isUsingTempPassword();
    if (this.isTempPasswordUser) {
      this.passwordForm.get('currentPassword')?.setValue('temporary-password');
      this.passwordForm.get('currentPassword')?.disable();
    }
  }

  loadUserProfile(): void {
    this.isLoading = true;
    this.userService.getCurrentUser().subscribe({
      next: (user: User) => {
        this.currentUser = user;
        this.profileForm.patchValue({
          username: user.username,
          email: user.email
        });
        this.isLoading = false;
      },
      error: () => {
        this.toastr.error('Failed to load user profile');
        this.isLoading = false;
      }
    });
  }

  updateProfile(): void {
    if (this.profileForm.invalid) {
      return;
    }

    this.isLoading = true;
    const userUpdate = {
      ...this.currentUser,
      ...this.profileForm.value
    };

    this.userService.updateProfile(userUpdate).subscribe({
      next: (updatedUser: User) => {
        this.currentUser = updatedUser;
        this.toastr.success('Profile updated successfully');
        this.isEditing = false;
        this.isLoading = false;
      },
      error: () => {
        this.toastr.error('Failed to update profile');
        this.isLoading = false;
      }
    });
  }

  changePassword(): void {
    if (this.passwordForm.invalid) {
      return;
    }

    this.isLoading = true;
    const currentPassword = this.passwordForm.get('currentPassword')?.value;
    const newPassword = this.passwordForm.get('newPassword')?.value;

    this.userService.changePassword(currentPassword, newPassword, this.isTempPasswordUser)
      .subscribe({
        next: () => {
          this.toastr.success('Password changed successfully');
          this.passwordForm.reset();
          this.isLoading = false;

          if (this.isTempPasswordUser) {
            this.toastr.info('Please login with your new password');
            setTimeout(() => {
              this.authService.logout();
              this.router.navigate(['/login']);
            }, 2000);
          }
        },
        error: (err) => {
          this.toastr.error(err.message || 'Failed to change password');
          this.isLoading = false;
        }
      });
  }

  toggleEdit(): void {
    this.isEditing = !this.isEditing;
    if (!this.isEditing) {
      this.profileForm.patchValue({
        username: this.currentUser.username,
        email: this.currentUser.email
      });
    }
  }

   isAdminOrSuperAdmin(): boolean {
    return this.currentUser.role === UserRole.ADMIN || 
           this.currentUser.role === UserRole.SUPER_ADMIN;
  }

  
}