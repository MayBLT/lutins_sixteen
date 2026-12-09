import { Component, OnDestroy } from '@angular/core';
import { Router, RouterLink, RouterOutlet, NavigationEnd } from '@angular/router';
import { filter, Subscription } from 'rxjs';
import { AuthService, User } from './services/auth';

@Component({
  imports: [RouterOutlet, RouterLink],
  selector: 'app-root',
  styleUrl: './app.css',
  templateUrl: './app.html',
})
export class App implements OnDestroy {

  isLoggedIn = false;
  currentUser: User | null = null;

  private routerSubscription: Subscription;

  constructor(
    private authService: AuthService,
    private router: Router
  ) {
    // Actualise le menu à chaque changement de page
    this.updateUser();

    this.routerSubscription = this.router.events
      .pipe(filter(event => event instanceof NavigationEnd))
      .subscribe(() => {
        this.updateUser();
      });
  }

  // Récupère les informations de l'utilisateur connecté
  private updateUser(): void {
    this.isLoggedIn = this.authService.isLoggedIn();
    this.currentUser = this.authService.getUser();
  }

  // Déconnexion de l'utilisateur
  logout(): void {
    this.authService.logout();
    this.updateUser();
    this.router.navigate(['/']);
  }

  ngOnDestroy(): void {
    this.routerSubscription.unsubscribe();
  }
}