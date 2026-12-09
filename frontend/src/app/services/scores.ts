
import { Injectable } from '@angular/core';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../environments/environment';

// Informations d'un score enregistré
export interface Score {
  id: number;
  user_id: number;
  pseudo: string;
  game: 'memory' | 'puzzle';
  elapsed_time: number;
  moves: number;
  created_at: string;
}

@Injectable({
  providedIn: 'root'
})
export class ScoresService {

  private apiUrl = `${environment.apiUrl}/api/scores`;

  constructor(private http: HttpClient) {}

  // Récupère le token de l'utilisateur connecté
  private getHeaders(): HttpHeaders {
    const token = localStorage.getItem('token');

    return new HttpHeaders({
      Authorization: `Bearer ${token}`
    });
  }

  // Enregistre le score d'un utilisateur connecté
  saveScore(game: 'memory' | 'puzzle', elapsedTime: number, moves: number): Observable<any> {
    return this.http.post(
      this.apiUrl,
      {
        game,
        elapsed_time: elapsedTime,
        moves
      },
      {
        headers: this.getHeaders()
      }
    );
  }

  // Récupère les 10 meilleurs scores d'un jeu
  getLeaderboard(game: 'memory' | 'puzzle'): Observable<Score[]> {
    return this.http.get<Score[]>(`${this.apiUrl}/leaderboard/${game}`);
  }
}
