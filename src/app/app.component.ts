import { Component } from '@angular/core';
import { AuthService } from './services/auth.service';
import { Router } from '@angular/router';
import { MatIconRegistry } from '@angular/material/icon';
import { DomSanitizer } from '@angular/platform-browser';
import { MatDialog } from '@angular/material/dialog';
import { ConfirmLogoutDialogComponent } from './components/confirm-logout-dialog/confirm-logout-dialog.component';

@Component({
  selector: 'app-root',
  templateUrl: './app.component.html',
  styleUrls: ['./app.component.css']
})
export class AppComponent {
  currentYear = new Date().getFullYear();
  currentUser: any;
  
  constructor(
    public authService: AuthService,
    private router: Router,
    private matIconRegistry: MatIconRegistry,
    private domSanitizer: DomSanitizer,
    private dialog: MatDialog
  ) {
    this.loadCurrentUser();
    
    // Register Material Icons
    this.matIconRegistry.addSvgIcon(
      'btk-logo',
      this.domSanitizer.bypassSecurityTrustResourceUrl('../assets/Images/btk.svg')
    );
  }

  loadCurrentUser(): void {
    this.currentUser = this.authService.getCurrentUser();
  }

  isLoggedIn(): boolean {
    return this.authService.isAuthenticated();
  }
  
  logout(): void {
    const dialogRef = this.dialog.open(ConfirmLogoutDialogComponent, {
      width: '400px',
      data: { username: this.currentUser?.username }
    });

    dialogRef.afterClosed().subscribe(result => {
      if (result) {
        this.authService.logout();
        this.router.navigate(['/login']);
      }
    });
  }
  
  navigateToProfile(): void {
    this.router.navigate(['/profile'], {
      state: { 
        user: this.currentUser,
        editable: true 
      }
    });
  }
  
  navigateToSettings(): void {
    this.router.navigate(['/settings']);
  }
}