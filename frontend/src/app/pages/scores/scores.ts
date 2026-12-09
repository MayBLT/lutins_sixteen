import { Component, OnInit, ChangeDetectorRef } from '@angular/core';
import { ScoresService, Score } from '../../services/scores';

@Component({
  selector: 'app-scores',
  imports: [],
  templateUrl: './scores.html',
  styleUrl: './scores.css',
})
export class Scores implements OnInit {

  // Jeu actuellement affiché
  selectedGame: 'memory' | 'puzzle' = 'memory';

  // Classements des deux jeux
  memoryScores: Score[] = [];
  puzzleScores: Score[] = [];

  // Indique si les données sont en cours de chargement
  isLoading = false;

  // Message en cas d'erreur
  errorMessage = '';

  constructor(
  private scoresService: ScoresService,
  private cdr: ChangeDetectorRef
) {}

  ngOnInit(): void {
    this.loadScores();
  }

  // Charge les meilleurs scores du jeu sélectionné
  loadScores(): void {
    this.isLoading = true;
    this.errorMessage = '';

    this.scoresService.getLeaderboard(this.selectedGame).subscribe({
      next: (scores) => {
  if (this.selectedGame === 'memory') {
    this.memoryScores = scores;
  } else {
    this.puzzleScores = scores;
  }

  console.log('Scores reçus :', scores);

  this.isLoading = false;
  this.cdr.detectChanges();
},
      error: (error) => {
        console.error('Erreur lors du chargement des scores :', error);
        this.errorMessage = 'Impossible de charger le classement.';
        console.log('Erreur chargement :', error);
        this.isLoading = false;
        this.cdr.detectChanges();
      }
    });
  }

  // Change le jeu affiché
  selectGame(game: 'memory' | 'puzzle'): void {
    this.selectedGame = game;
    this.loadScores();
  }

  // Retourne le classement actuellement affiché
  get currentScores(): Score[] {
    return this.selectedGame === 'memory'
      ? this.memoryScores
      : this.puzzleScores;
  }

  // Convertit les secondes en minutes et secondes
  formatTime(seconds: number): string {
    const minutes = Math.floor(seconds / 60);
    const remainingSeconds = seconds % 60;

    return `${String(minutes).padStart(2, '0')}:${String(remainingSeconds).padStart(2, '0')}`;
  }

  // Formate la date d'enregistrement du score
  formatDate(date: string): string {
    return new Date(date).toLocaleDateString('fr-FR');
  }
}
