
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { AuthService } from '../../services/auth';
import { Component, ChangeDetectorRef } from '@angular/core';
import { finalize } from 'rxjs';

@Component({
  selector: 'app-register',
  imports: [FormsModule, RouterLink],
  templateUrl: './register.html',
  styleUrl: './register.css',
})
export class Register {

  pseudo = '';
  email = '';
  password = '';
  confirmPassword = '';

  errorMessage = '';
  isLoading = false;

  constructor(
    private authService: AuthService,
    private router: Router,
    private cdr: ChangeDetectorRef
  ) {}

  // Inscription d'un nouvel utilisateur
  register(): void {
    this.errorMessage = '';

    if (!this.pseudo.trim() || !this.email.trim() || !this.password || !this.confirmPassword) {
      this.errorMessage = 'Merci de remplir tous les champs.';
      return;
    }

    if (this.password !== this.confirmPassword) {
      this.errorMessage = 'Les mots de passe ne correspondent pas.';
      return;
    }

    if (this.password.length < 8) {
      this.errorMessage = 'Le mot de passe doit contenir au moins 8 caractères.';
      return;
    }

    this.isLoading = true;

    this.authService.register(
      this.pseudo.trim(),
      this.email.trim(),
      this.password
    ).pipe(
      finalize(() => {
        this.isLoading = false;
        this.cdr.detectChanges();
      })
    ).subscribe({
      next: () => {
        this.router.navigate(['/']);
      },
      error: (error) => {

        this.cdr.detectChanges();

        if (error.status === 409) {
          this.errorMessage = 'Cette adresse email est déjà utilisée. Essaie de te connecter.';
        } else if (error.status === 0) {
          this.errorMessage = 'Impossible de contacter le serveur. Réessaie plus tard.';
        } else {
          this.errorMessage =
            error.error?.message || 'Une erreur est survenue.';
        }this.cdr.detectChanges();
      }
    });
  }
}