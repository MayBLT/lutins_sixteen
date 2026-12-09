
import { Component, OnDestroy, OnInit, ChangeDetectorRef } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { PhotosService } from '../../services/photos';
import { ScoresService } from '../../services/scores';

interface PuzzlePiece {
  id: number;
  correctIndex: number;

  // Forme des quatre côtés de la pièce
  topEdge: number;
  rightEdge: number;
  bottomEdge: number;
  leftEdge: number;
}

interface PhotoDimensions {
  width: number;
  height: number;
}

@Component({
  selector: 'app-puzzle',
  imports: [FormsModule],
  templateUrl: './puzzle.html',
  styleUrl: './puzzle.css',
})
export class Puzzle implements OnInit, OnDestroy {

  // Les 7 photos initiales de Sixteen
  availablePhotos: string[] = [
    '/images/sixteen/1.JPG',
    '/images/sixteen/2.JPG',
    '/images/sixteen/3.JPG',
    '/images/sixteen/4.JPG',
    '/images/sixteen/5.JPG',
    '/images/sixteen/6.JPG',
    '/images/sixteen/7.JPG',
  ];

  // Adresses temporaires des photos chargées depuis le serveur
private photoObjectUrls: string[] = [];

    constructor(
      private photosService: PhotosService,
      private scoresService: ScoresService,
      private cdr: ChangeDetectorRef
    ) {}

  // Photo choisie et dimensions des photos chargées
  selectedImage = this.availablePhotos[0];
  photoDimensions: Record<string, PhotoDimensions> = {};

  // Difficulté : nombre de pièces visé
  gridSize = 3;

  // Étape affichée : sélection ou jeu
  currentScreen: 'selection' | 'game' = 'selection';

  // Pièces du puzzle
  pieces: PuzzlePiece[] = [];

  // Statistiques
  moves = 0;
  elapsedTime = 0;
  hasWon = false;

  // Gestion du déplacement
  // Pièce actuellement sélectionnée pour être déplacée
draggedIndex: number | null = null;

  private timer: ReturnType<typeof setInterval> | null = null;

    // Charge les photos de la galerie en complément des photos originales
  // Charge les photos de la galerie en complément des photos originales
ngOnInit(): void {
  this.photosService.getPhotos().subscribe({
    next: (photos) => {
      const uploadedPhotos = photos.filter(photo => !photo.is_initial);

      uploadedPhotos.forEach(photo => {
        this.photosService.getPhotoImage(photo.id).subscribe({
          next: (blob) => {
            const imageUrl = URL.createObjectURL(blob);

            this.photoObjectUrls.push(imageUrl);
            this.availablePhotos.push(imageUrl);
            this.cdr.detectChanges();
          },
          error: (error) => {
            console.error(
              `Erreur lors du chargement de la photo ${photo.id} :`,
              error
            );
          }
        });
      });
    },
    error: (error) => {
      console.error('Erreur lors du chargement des photos :', error);
    }
  });
}

  // Mémorise les dimensions de chaque photo après son chargement
  registerPhotoDimensions(photo: string, event: Event): void {
    const image = event.target as HTMLImageElement;

    this.photoDimensions[photo] = {
      width: image.naturalWidth,
      height: image.naturalHeight,
    };
  }

  // Vérifie que la photo sélectionnée est prête
  get selectedPhotoIsReady(): boolean {
    return !!this.photoDimensions[this.selectedImage];
  }

  // Proportion de la photo sélectionnée
  get photoRatio(): number {
    const dimensions = this.photoDimensions[this.selectedImage];

    if (!dimensions || dimensions.height === 0) {
      return 1;
    }

    return dimensions.width / dimensions.height;
  }

  // Nombre de colonnes adapté à l'orientation de la photo
  get columns(): number {
    return Math.max(
      2,
      Math.round(Math.sqrt(this.gridSize * this.gridSize * this.photoRatio))
    );
  }

  // Nombre de lignes adapté à l'orientation de la photo
  get rows(): number {
    return Math.max(
      2,
      Math.round((this.gridSize * this.gridSize) / this.columns)
    );
  }

  // Nombre total de pièces
  get totalPieces(): number {
    return this.rows * this.columns;
  }

  // Proportion de la grille pour respecter celle de la photo
  get puzzleAspectRatio(): string {
    return `${this.columns} / ${this.rows}`;
  }

  // Taille de l'image utilisée pour découper les pièces
  get backgroundSize(): string {
    return `${this.columns * 100}% ${this.rows * 100}%`;
  }

  // Position de chaque pièce dans l'image originale
  getBackgroundPosition(correctIndex: number): string {
    const row = Math.floor(correctIndex / this.columns);
    const column = correctIndex % this.columns;

    const x = this.columns > 1
      ? (column / (this.columns - 1)) * 100
      : 0;

    const y = this.rows > 1
      ? (row / (this.rows - 1)) * 100
      : 0;

    return `${x}% ${y}%`;
  }
  // Génère le contour d'une pièce avec ses bosses et ses creux
  // Génère le véritable contour d'une pièce avec des bosses arrondies
getPiecePath(piece: PuzzlePiece): string {
  const path: string[] = ['M 0 0'];

  // Bord supérieur : de gauche à droite
  if (piece.topEdge === 0) {
    path.push('L 100 0');
  } else {
    const direction = -piece.topEdge;
    path.push(
      `L 35 0
       C 40 0, 40 ${direction * 20}, 50 ${direction * 20}
       C 60 ${direction * 20}, 60 0, 65 0
       L 100 0`
    );
  }

  // Bord droit : de haut en bas
  if (piece.rightEdge === 0) {
    path.push('L 100 100');
  } else {
    const direction = piece.rightEdge;
    path.push(
      `L 100 35
       C 100 40, ${100 + direction * 20} 40, ${100 + direction * 20} 50
       C ${100 + direction * 20} 60, 100 60, 100 65
       L 100 100`
    );
  }

  // Bord inférieur : de droite à gauche
  if (piece.bottomEdge === 0) {
    path.push('L 0 100');
  } else {
    const direction = piece.bottomEdge;
    path.push(
      `L 65 100
       C 60 100, 60 ${100 + direction * 20}, 50 ${100 + direction * 20}
       C 40 ${100 + direction * 20}, 40 100, 35 100
       L 0 100`
    );
  }

  // Bord gauche : de bas en haut
  if (piece.leftEdge === 0) {
    path.push('Z');
  } else {
    const direction = -piece.leftEdge;
    path.push(
      `L 0 65
       C 0 60, ${direction * 20} 60, ${direction * 20} 50
       C ${direction * 20} 40, 0 40, 0 35
       L 0 0 Z`
    );
  }

  return path.join(' ');
}
// Calcule le décalage horizontal de l'image dans la pièce
getPieceImageX(correctIndex: number): number {
  return -(correctIndex % this.columns) * 100;
}

// Calcule le décalage vertical de l'image dans la pièce
getPieceImageY(correctIndex: number): number {
  return -Math.floor(correctIndex / this.columns) * 100;
}

  // Lance une partie avec la photo et la difficulté choisies
  startGame(): void {
    if (!this.selectedPhotoIsReady) {
      return;
    }

    this.stopTimer();

    this.moves = 0;
    this.elapsedTime = 0;
    this.hasWon = false;
    this.draggedIndex = null;

    // Création des pièces dans leur ordre initial
    // Création des pièces avec des bords complémentaires
this.pieces = [];

for (let row = 0; row < this.rows; row++) {
  for (let column = 0; column < this.columns; column++) {

    const index = row * this.columns + column;

    // Les bords extérieurs restent droits
    const topEdge = row === 0
      ? 0
      : -this.pieces[index - this.columns].bottomEdge;

    const leftEdge = column === 0
      ? 0
      : -this.pieces[index - 1].rightEdge;

    // Les bords intérieurs sont générés aléatoirement
    const rightEdge = column === this.columns - 1
      ? 0
      : Math.random() < 0.5 ? 1 : -1;

    const bottomEdge = row === this.rows - 1
      ? 0
      : Math.random() < 0.5 ? 1 : -1;

    this.pieces.push({
      id: index,
      correctIndex: index,
      topEdge,
      rightEdge,
      bottomEdge,
      leftEdge,
    });
  }
}

    // Mélange les pièces jusqu'à obtenir un ordre différent
    this.shufflePieces();

    this.currentScreen = 'game';
  }

  // Mélange les pièces du puzzle
  private shufflePieces(): void {
    if (this.pieces.length < 2) {
      return;
    }

    do {
      for (let i = this.pieces.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));

        [this.pieces[i], this.pieces[j]] =
          [this.pieces[j], this.pieces[i]];
      }
    } while (this.isSolved());
  }

  // Revient à l'écran de sélection pour choisir une nouvelle photo
  backToSelection(): void {
    this.stopTimer();
    this.currentScreen = 'selection';
    this.hasWon = false;
    this.draggedIndex = null;
  }

  // Commence le chronomètre au premier déplacement
  private startTimer(): void {
    if (this.timer) return;

    this.timer = setInterval(() => {
      this.elapsedTime++;
    }, 1000);
  }

  // Début du déplacement d'une pièce
  dragStart(index: number): void {
    if (this.hasWon) return;

    this.draggedIndex = index;
  }
  // Sélectionne une pièce ou échange deux pièces
selectPiece(index: number): void {
  if (this.hasWon) return;

  // Premier toucher : sélection de la pièce
  if (this.draggedIndex === null) {
    this.draggedIndex = index;
    return;
  }

  // Deuxième toucher sur la même pièce : annule la sélection
  if (this.draggedIndex === index) {
    this.draggedIndex = null;
    return;
  }

  // Deuxième toucher : échange les deux pièces
  this.startTimer();

  const selectedPiece = this.pieces[this.draggedIndex];

  this.pieces[this.draggedIndex] = this.pieces[index];
  this.pieces[index] = selectedPiece;

  this.moves++;
  this.draggedIndex = null;

  this.checkVictory();
}

  // Autorise le dépôt d'une pièce
  allowDrop(event: DragEvent): void {
    event.preventDefault();
  }

  // Dépose une pièce sur une autre
  drop(targetIndex: number): void {
    if (
      this.draggedIndex === null ||
      this.draggedIndex === targetIndex ||
      this.hasWon
    ) {
      return;
    }

    this.startTimer();

    // Échange les deux pièces
    const draggedPiece = this.pieces[this.draggedIndex];

    this.pieces[this.draggedIndex] = this.pieces[targetIndex];
    this.pieces[targetIndex] = draggedPiece;

    this.moves++;
    this.draggedIndex = null;

    this.checkVictory();
  }

  // Vérifie si toutes les pièces sont à la bonne place
  private isSolved(): boolean {
    return this.pieces.every(
      (piece, index) => piece.correctIndex === index
    );
  }

  // Détecte la victoire
  // Détecte la victoire
private checkVictory(): void {
  if (this.isSolved()) {
    this.hasWon = true;
    this.stopTimer();

    // Enregistre le score uniquement si le joueur est connecté
    if (localStorage.getItem('token')) {
      this.scoresService.saveScore(
        'puzzle',
        this.elapsedTime,
        this.moves
      ).subscribe({
        next: () => {
          console.log('Score Puzzle enregistré !');
        },
        error: (error) => {
          console.error('Erreur lors de l’enregistrement du score :', error);
        }
      });
    }
  }
}

  // Arrête le chronomètre
  private stopTimer(): void {
    if (this.timer) {
      clearInterval(this.timer);
      this.timer = null;
    }
  }

  // Formate le temps en minutes et secondes
  get formattedTime(): string {
    const minutes = Math.floor(this.elapsedTime / 60);
    const seconds = this.elapsedTime % 60;

    return `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
  }

  ngOnDestroy(): void {
  this.stopTimer();

  this.photoObjectUrls.forEach(url => URL.revokeObjectURL(url));
}
}
