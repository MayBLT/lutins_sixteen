import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, tap } from 'rxjs';
import { environment } from '../../environments/environment';

// Informations de l'utilisateur connecté
export interface User {
  id: number;
  pseudo: string;
  email: string;
}

// Réponse renvoyée par le backend
interface AuthResponse {
  message: string;
  user: User;
  token: string;
}

@Injectable({
  providedIn: 'root'
})
export class AuthService {

  private apiUrl = `${environment.apiUrl}/api/auth`;

  constructor(private http: HttpClient) {}

  // Inscription d'un nouvel utilisateur
  register(pseudo: string, email: string, password: string): Observable<AuthResponse> {
    return this.http.post<AuthResponse>(`${this.apiUrl}/register`, {
      pseudo,
      email,
      password
    }).pipe(
      tap(response => this.saveSession(response))
    );
  }

  // Connexion d'un utilisateur
  login(email: string, password: string): Observable<AuthResponse> {
    return this.http.post<AuthResponse>(`${this.apiUrl}/login`, {
      email,
      password
    }).pipe(
      tap(response => this.saveSession(response))
    );
  }

  // Enregistre les informations de connexion
  private saveSession(response: AuthResponse): void {
    localStorage.setItem('token', response.token);
    localStorage.setItem('user', JSON.stringify(response.user));
  }

  // Récupère le token JWT
  getToken(): string | null {
    return localStorage.getItem('token');
  }

  // Récupère l'utilisateur connecté
  getUser(): User | null {
    const user = localStorage.getItem('user');
    return user ? JSON.parse(user) as User : null;
  }

  // Vérifie si un utilisateur est connecté
  isLoggedIn(): boolean {
    return this.getToken() !== null;
  }

  // Déconnexion
  logout(): void {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
  }
}