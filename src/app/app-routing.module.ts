import { NgModule } from '@angular/core';
import { RouterModule, Routes } from '@angular/router';
import { ClientComponent } from './components/client/client.component';
import { PlacementComponent } from './components/placement/placement.component';
import { ReclamationComponent } from './components/reclamation/reclamation.component';
import { LoginComponent } from './components/login/login.component';
import { RegisterComponent } from './components/register/register.component';
import { DashboardComponent } from './components/dashboard/dashboard.component';
import { AuthGuard } from './guards/auth.guard';
import { ProfileComponent } from './components/profile/profile.component';
import { UsersComponent } from './components/users/users.component';
import { DashboardViewComponent } from './components/dashboard-view/dashboard-view.component';

const routes: Routes = [
   { path: 'login', component: LoginComponent },
  { path: 'register', component: RegisterComponent },
  { 
    path: 'dashboard', 
    component: DashboardComponent,
    canActivate: [AuthGuard],
    children: [
      { path: 'client', component: ClientComponent },
      { path: 'placement', 
        component: PlacementComponent,
        canActivate: [AuthGuard],
        data: { roles: ['ADMIN', 'SUPER_ADMIN', 'CHEF_AGENCE'] } },
      { path: 'reclamation', component: ReclamationComponent },
            { path: 'profile', component: ProfileComponent },
              { path: 'users', component: UsersComponent },
      { path: 'dashboards', component: DashboardViewComponent }, // Add this line

      { path: '', redirectTo: 'client', pathMatch: 'full' }
    ]
  },
  { path: '', redirectTo: '/login', pathMatch: 'full' },
  { path: '**', redirectTo: '/login' }
];

@NgModule({
  imports: [RouterModule.forRoot(routes)],
  exports: [RouterModule]
})
export class AppRoutingModule { }
