import { Component, OnInit } from '@angular/core';
import { Router } from '@angular/router';
import { MatIconRegistry } from '@angular/material/icon';
import { DomSanitizer } from '@angular/platform-browser';
import { MatDialog } from '@angular/material/dialog';
import { AuthService } from '../../services/auth.service';
import { ConfirmLogoutDialogComponent } from '../confirm-logout-dialog/confirm-logout-dialog.component';
import { CurrentUser } from '../../models/users';

@Component({
  selector: 'app-navbar',
  templateUrl: './navbar.component.html',
  styleUrls: ['./navbar.component.css']
})
export class NavbarComponent implements OnInit {
  currentYear = new Date().getFullYear();
  currentUser: CurrentUser | null = null;

  constructor(
    public authService: AuthService,
    private router: Router,
    private matIconRegistry: MatIconRegistry,
    private domSanitizer: DomSanitizer,
    private dialog: MatDialog
  ) {
    this.matIconRegistry.addSvgIcon(
      'btk-logo',
      this.domSanitizer.bypassSecurityTrustResourceUrl('../assets/Images/btk.svg')
    );
  }

  ngOnInit(): void {
    this.authService.currentUserSubject.subscribe(user => {
      this.currentUser = user;
        this.currentUser = this.authService.getCurrentUser();

    });
    this.loadCurrentUser();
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
      data: { username: this.currentUser?.username || 'Utilisateur' }
    });

    dialogRef.afterClosed().subscribe(result => {
      if (result) {
        this.authService.logout();
        this.router.navigate(['/login']);
      }
    });
  }
  
 navigateToProfile() {
  this.router.navigate(['/dashboard/profile']);
}
  
  navigateToUsers(): void {
    this.router.navigate(['/dashboard/users']);
  }

   navigateToPlacement(): void {
    this.router.navigate(['/dashboard/placement']);
  }

  isAdminUser(): boolean {
  if (!this.currentUser) return false;
  return this.currentUser.role === 'ADMIN' || this.currentUser.role === 'SUPER_ADMIN';
}
}