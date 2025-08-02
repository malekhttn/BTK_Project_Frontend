import { Component } from '@angular/core';
import { MatDialogRef } from '@angular/material/dialog';
import { AuthService } from '../../services/auth.service';
import { FormBuilder, FormGroup, Validators } from '@angular/forms';

@Component({
  selector: 'app-forgot-password-dialog',
  templateUrl: './forgot-password-dialog.component.html',
  styleUrls: ['./forgot-password-dialog.component.css']
})
export class ForgotPasswordDialogComponent {
  emailSent = false;
  isLoading = false;
  form: FormGroup;

  constructor(
    private dialogRef: MatDialogRef<ForgotPasswordDialogComponent>,
    private authService: AuthService,
    private fb: FormBuilder
  ) {
    this.form = this.fb.group({
      username: ['', Validators.required]
    });
  }

  sendResetEmail(): void {
  if (this.form.invalid) return;
  
  this.isLoading = true;
  const username = this.form.value.username;
  
  this.authService.sendAutoResetPassword(username).subscribe({
    next: (response) => {
      this.isLoading = false;
      this.emailSent = true;
      console.log('Success:', response.message);
    },
    error: (err: Error) => {
      this.isLoading = false;
      console.error('Error:', err.message);
      // Show user-friendly error
      alert(err.message || 'Failed to send credentials. Please try again.');
    }
  });
}

  close(): void {
    this.dialogRef.close();
  }
}