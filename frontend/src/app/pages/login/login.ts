
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { finalize } from 'rxjs';
import { AuthService } from '../../services/auth';
import { Component, ChangeDetectorRef } from '@angular/core';

@Component({
  selector: 'app-login',
  imports: [FormsModule, RouterLink],
  templateUrl: './login.html',
  styleUrl: './login.css',
})
export class Login {

  email = '';
  password = '';

  errorMessage = '';
  isLoading = false;

  constructor(
  private authService: AuthService,
  private router: Router,
  private cdr: ChangeDetectorRef
) {}

  // Connexion de l'utilisateur
  login(): void {
    this.errorMessage = '';

    if (!this.email.trim() || !this.password) {
      this.errorMessage = 'Merci de remplir tous les champs.';
      return;
    }

    this.isLoading = true;
    this.authService.login(this.email, this.password)
      .pipe(
        // Arrête toujours le chargement à la fin de la requête
        finalize(() => {
          this.isLoading = false;
          this.cdr.detectChanges();
        })
      )
      .subscribe({
  next: () => {
    this.router.navigate(['/']);
  },
  error: (error) => {
    if (error.status === 401) {
      this.errorMessage = 'Email ou mot de passe incorrect.';
    } else if (error.status === 0) {
      this.errorMessage = 'Impossible de contacter le serveur. Réessaie plus tard.';
    } else {
      this.errorMessage =
        error.error?.message || 'Une erreur est survenue.';
    }

    this.cdr.detectChanges();
  }
});
  }
}