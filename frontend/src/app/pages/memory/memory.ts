import { Component, OnDestroy, OnInit, ChangeDetectorRef} from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ScoresService } from '../../services/scores';
import { PhotosService } from '../../services/photos';
interface MemoryCard {
  id: number;
  image: string;
  isFlipped: boolean;
  isMatched: boolean;
}

@Component({
  selector: 'app-memory',
  imports: [FormsModule],
  templateUrl: './memory.html',
  styleUrl: './memory.css',
})
export class Memory implements OnDestroy, OnInit {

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

            // Adapte le nombre de paires aux photos disponibles
            this.selectedPairs = Math.min(
              this.selectedPairs,
              this.maxPairs
            );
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

  // Nombre de paires choisi par le joueur
  selectedPairs = 6;

  // Cartes de la partie
  cards: MemoryCard[] = [];

  // Statistiques
  moves = 0;
  elapsedTime = 0;
  hasWon = false;

  private firstCard: MemoryCard | null = null;
  private secondCard: MemoryCard | null = null;
  private timer: ReturnType<typeof setInterval> | null = null;
  private mismatchTimeout: ReturnType<typeof setTimeout> | null = null;

  // Nombre maximal de paires selon les photos disponibles
  get maxPairs(): number {
    return this.availablePhotos.length;
  }

  // Liste des nombres de paires proposés
  get pairOptions(): number[] {
    return Array.from(
      { length: this.maxPairs - 1 },
      (_, index) => index + 2
    );
  }

  // Préparation d'une nouvelle partie
  startGame(): void {
    this.stopTimer();

    if (this.mismatchTimeout) {
      clearTimeout(this.mismatchTimeout);
      this.mismatchTimeout = null;
    }

    this.selectedPairs = Math.min(this.selectedPairs, this.maxPairs);
    this.moves = 0;
    this.elapsedTime = 0;
    this.hasWon = false;
    this.firstCard = null;
    this.secondCard = null;

    // Sélection aléatoire des photos
    const selectedPhotos = [...this.availablePhotos]
      .sort(() => Math.random() - 0.5)
      .slice(0, this.selectedPairs);

    // Création de deux cartes pour chaque photo
    const duplicatedPhotos = [...selectedPhotos, ...selectedPhotos];

    this.cards = duplicatedPhotos
      .map((image, index) => ({
        id: index,
        image,
        isFlipped: false,
        isMatched: false,
      }))
      .sort(() => Math.random() - 0.5);
  }

  // Retourne une carte
  flipCard(card: MemoryCard): void {
    if (
      card.isFlipped ||
      card.isMatched ||
      this.secondCard ||
      this.hasWon
    ) {
      return;
    }

    if (!this.timer) {
      this.startTimer();
    }

    card.isFlipped = true;

    if (!this.firstCard) {
      this.firstCard = card;
      return;
    }

    this.secondCard = card;
    this.moves++;

    // Vérification des deux cartes
    if (this.firstCard.image === this.secondCard.image) {
      this.firstCard.isMatched = true;
      this.secondCard.isMatched = true;

      this.firstCard = null;
      this.secondCard = null;

      this.checkVictory();
    } else {
      this.mismatchTimeout = setTimeout(() => {
        if (this.firstCard) {
          this.firstCard.isFlipped = false;
        }

        if (this.secondCard) {
          this.secondCard.isFlipped = false;
        }

        this.firstCard = null;
        this.secondCard = null;
        this.mismatchTimeout = null;
      }, 900);
    }
  }

  // Vérifie si toutes les paires ont été trouvées
  // Vérifie si toutes les paires ont été trouvées
private checkVictory(): void {
  if (this.cards.every(card => card.isMatched)) {
    this.hasWon = true;
    this.stopTimer();

    // Enregistre le score uniquement si le joueur est connecté
    if (localStorage.getItem('token')) {
      this.scoresService.saveScore(
        'memory',
        this.elapsedTime,
        this.moves
      ).subscribe({
        next: () => {
          console.log('Score Memory enregistré !');
        },
        error: (error) => {
          console.error('Erreur lors de l’enregistrement du score :', error);
        }
      });
    }
  }
}

  // Démarre le chronomètre
  private startTimer(): void {
    this.timer = setInterval(() => {
      this.elapsedTime++;
    }, 1000);
  }

  // Arrête le chronomètre
  private stopTimer(): void {
    if (this.timer) {
      clearInterval(this.timer);
      this.timer = null;
    }
  }

  // Affiche le temps au format minutes:secondes
  get formattedTime(): string {
    const minutes = Math.floor(this.elapsedTime / 60);
    const seconds = this.elapsedTime % 60;

    return `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
  }

  ngOnDestroy(): void {
  this.stopTimer();

  if (this.mismatchTimeout) {
    clearTimeout(this.mismatchTimeout);
  }

  this.photoObjectUrls.forEach(url => URL.revokeObjectURL(url));
}
}
