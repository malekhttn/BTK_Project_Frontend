import { NgModule } from '@angular/core';
import { BrowserModule } from '@angular/platform-browser';
import { AppRoutingModule } from './app-routing.module';
import { AppComponent } from './app.component';
import { HttpClientModule } from '@angular/common/http';
import { FormsModule, ReactiveFormsModule } from '@angular/forms';
import { CommonModule } from '@angular/common';
import { BrowserAnimationsModule } from '@angular/platform-browser/animations';

// Components
import { ClientComponent } from './components/client/client.component';
import { PlacementComponent } from './components/placement/placement.component';
import { UsersComponent } from './components/users/users.component';
import { ReclamationComponent } from './components/reclamation/reclamation.component';
import { LoginComponent } from './components/login/login.component';
import { RegisterComponent } from './components/register/register.component';
import { DashboardComponent } from './components/dashboard/dashboard.component';
import { ProfileComponent } from './components/profile/profile.component';

// Angular Material Modules
import { MatCardModule } from '@angular/material/card';
import { MatInputModule } from '@angular/material/input';
import { MatButtonModule } from '@angular/material/button';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatSelectModule } from '@angular/material/select';
import { MatToolbarModule } from '@angular/material/toolbar';
import { MatMenuModule } from '@angular/material/menu';
import { MatDividerModule } from '@angular/material/divider';
import { MatDialogModule } from '@angular/material/dialog';
import { MatSnackBarModule } from '@angular/material/snack-bar';
import { MatDatepickerModule } from '@angular/material/datepicker';
import { MatNativeDateModule } from '@angular/material/core';

// Services and Pipes
import { TruncatePipe } from './shared/pipes/truncate.pipe';
import { ToastrModule } from 'ngx-toastr';
import { FontAwesomeModule } from '@fortawesome/angular-fontawesome';
import { HTTP_INTERCEPTORS } from '@angular/common/http';
import { AuthInterceptor } from './interceptors/auth.interceptor';
import { JwtHelperService, JWT_OPTIONS } from '@auth0/angular-jwt';
import { NavbarComponent } from './components/navbar/navbar.component';
import { ConfirmLogoutDialogComponent } from './components/confirm-logout-dialog/confirm-logout-dialog.component';
import { ForgotPasswordDialogComponent } from './components/forgot-password-dialog/forgot-password-dialog.component';
import { ClientFormComponent } from './client-form/client-form.component';
import { QrScannerComponent } from './qr-scanner/qr-scanner.component';
import { QrDisplayComponent } from './qr-display/qr-display.component';
import { MatTableModule } from '@angular/material/table';
import { AutoLoginComponent } from './components/auto-login/auto-login.component';
import { DashboardViewComponent } from './components/dashboard-view/dashboard-view.component';



@NgModule({
  declarations: [
    AppComponent,
    ClientComponent,
    PlacementComponent,
    UsersComponent,
    ReclamationComponent,
    TruncatePipe,
    ClientFormComponent,
    QrScannerComponent,
    QrDisplayComponent,
    LoginComponent,
    RegisterComponent,
  
    DashboardComponent,
       ForgotPasswordDialogComponent,
       ConfirmLogoutDialogComponent,
       NavbarComponent,
       ProfileComponent,
       AutoLoginComponent,
       DashboardViewComponent,
  ],
  imports: [
    BrowserModule,
    CommonModule,

    AppRoutingModule,
    HttpClientModule,
    FormsModule,
    ReactiveFormsModule,
    BrowserAnimationsModule,
    
    // Angular Material
    MatCardModule,
    MatInputModule,
    MatButtonModule,
    MatFormFieldModule,
    MatProgressSpinnerModule,
    MatSelectModule,
    MatToolbarModule,
    MatIconModule,
    MatMenuModule,
    MatDividerModule,
    MatDialogModule,
    MatSnackBarModule,
    MatDatepickerModule,
    MatNativeDateModule,
    MatTableModule,
    ToastrModule.forRoot(),
    FontAwesomeModule
  ],
  providers: [
    { provide: HTTP_INTERCEPTORS, useClass: AuthInterceptor, multi: true },
    { provide: JWT_OPTIONS, useValue: JWT_OPTIONS },
    JwtHelperService,
    MatDatepickerModule
  ],
  bootstrap: [AppComponent]
})
export class AppModule { }