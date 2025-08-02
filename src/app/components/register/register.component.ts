// register.component.ts
import { Component } from '@angular/core';
import { FormBuilder, FormGroup, Validators } from '@angular/forms';
import { AuthService } from '../../services/auth.service';
import { Router } from '@angular/router';
import { MatSnackBar } from '@angular/material/snack-bar';
import { UserRole } from '../../models/auth';

@Component({
  selector: 'app-register',
  templateUrl: './register.component.html',
  styleUrls: ['./register.component.css']
})
export class RegisterComponent {
  registerForm: FormGroup;
  isLoading = false;
  hidePassword = true;
  showCodeAgenceField = false;
  roles = Object.values(UserRole);

  constructor(
    private fb: FormBuilder,
    private authService: AuthService,
    private router: Router,
    private snackBar: MatSnackBar
  ) {
    this.registerForm = this.fb.group({
      username: ['', [Validators.required, Validators.minLength(3)]],
      password: ['', [Validators.required, Validators.minLength(6)]],
      email: ['', [Validators.required, Validators.email]],
      role: ['', Validators.required],
      codeAgence: ['']
    });

    this.registerForm.get('role')?.valueChanges.subscribe((role: UserRole) => {
      this.showCodeAgenceField = role === UserRole.CHEF_AGENCE;
      const codeAgenceControl = this.registerForm.get('codeAgence');
      if (this.showCodeAgenceField) {
        codeAgenceControl?.setValidators([Validators.required]);
      } else {
        codeAgenceControl?.clearValidators();
        codeAgenceControl?.setValue(''); // Clear the value when hidden
      }
      codeAgenceControl?.updateValueAndValidity();
    });
  }

  onSubmit(): void {
    if (this.registerForm.valid) {
      this.isLoading = true;
      const userData = this.registerForm.value;
      
      // If not a chef d'agence, remove codeAgence
      if (userData.role !== UserRole.CHEF_AGENCE) {
        delete userData.codeAgence;
      }
      
      this.authService.register(userData).subscribe({
        next: () => {
          this.isLoading = false;
          this.snackBar.open('Inscription réussie', 'Fermer', { duration: 3000 });
          this.router.navigate(['/login']);
        },
        error: (err) => {
          this.isLoading = false;
          this.snackBar.open(err.error?.message || "Échec de l'inscription", 'Fermer', { duration: 3000 });
        }
      });
    }
  }
}