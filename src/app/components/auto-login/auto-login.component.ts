import { Component, OnInit } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { AuthService } from '../../services/auth.service';

@Component({
  selector: 'app-auto-login',
  template: `
    <div class="loading-container">
      <mat-spinner></mat-spinner>
      <p>Logging you in...</p>
    </div>
  `,
  styles: [`
    .loading-container {
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      height: 100vh;
    }
  `]
})
export class AutoLoginComponent implements OnInit {
  constructor(
    private route: ActivatedRoute,
    private authService: AuthService,
    private router: Router
  ) {}
// In your auto-login.component.ts
// In your auto-login.component.ts
ngOnInit() {
  this.route.queryParams.subscribe(params => {
    const username = params['username'];
    const password = params['password'];

    if (!username || !password) {
      this.router.navigate(['/login'], { 
        queryParams: { error: 'invalid_credentials' } 
      });
      return;
    }

    this.authService.autoLogin({ username, password }).subscribe({
      next: () => {
        // Redirect to password change or dashboard
        this.router.navigate(['/change-password'], {
          queryParams: { firstLogin: true }
        });
      },
      error: (err) => {
        console.error('Auto login error:', err);
        this.router.navigate(['/login'], {
          queryParams: { 
            error: err.error?.message || 'auto_login_failed',
            username: username 
          }
        });
      }
    });
  });
}
 }