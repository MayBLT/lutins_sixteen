import { Component, OnInit, OnDestroy, ChangeDetectorRef } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { finalize } from 'rxjs';
import { PhotosService, Photo } from '../../services/photos';
import { AuthService } from '../../services/auth';

@Component({
  selector: 'app-galerie-photos',
  imports: [FormsModule],
  styleUrl: './galerie-photos.css',
  templateUrl: './galerie-photos.html',
})
export class GaleriePhotos implements OnInit, OnDestroy {

  photos: Photo[] = [];

  // Adresses temporaires des images chargées avec authentification
photoUrls: { [id: number]: string } = {};

  // Identifie l'utilisateur connecté
isLoggedIn = false;
currentUserId: number | null = null;
  // Photos originales de Sixteen, toujours visibles et non supprimables
initialPhotos = Array.from({ length: 7 }, (_, index) => ({
  filename: `/images/sixteen/${index + 1}.JPG`,
  original_name: `Sixteen - Photo ${index + 1}`
}));

  isLoading = false;
  isUploading = false;

  // Visibilité choisie pour les nouvelles photos
isPublic = false;

  errorMessage = '';
  successMessage = '';

  constructor(
    private photosService: PhotosService,
    private authService: AuthService,
    private cdr: ChangeDetectorRef
  ) {}

  // Charge les photos dès l'ouverture de la galerie
  ngOnInit(): void {
  this.isLoggedIn = this.authService.isLoggedIn();
  this.currentUserId = this.authService.getUser()?.id ?? null;

  this.loadPhotos();
}

  // Récupère les photos depuis le serveur
loadPhotos(): void {
  // Libère les anciennes adresses d'images
  Object.values(this.photoUrls).forEach(url => URL.revokeObjectURL(url));
  this.photoUrls = {};

  this.isLoading = true;
  this.errorMessage = '';

  this.photosService.getPhotos()
    .pipe(
      finalize(() => {
        this.isLoading = false;
        this.cdr.detectChanges();
      })
    )
    .subscribe({
      next: (photos) => {
        this.photos = photos;

        // Charge chaque image avec le jeton d'authentification
        photos.forEach(photo => {
          this.photosService.getPhotoImage(photo.id).subscribe({
            next: (blob) => {
              this.photoUrls[photo.id] = URL.createObjectURL(blob);
              this.cdr.detectChanges();
            },
            error: (error) => {
              console.error(
                `Impossible de charger la photo ${photo.id}`,
                error
              );
            }
          });
        });
      },
      error: () => {
        this.errorMessage = 'Impossible de charger les photos.';
        this.cdr.detectChanges();
      }
    });
}

  // Vérifie si la photo appartient à l'utilisateur connecté
isOwner(photo: Photo): boolean {
  console.log('Vérification propriétaire :', {
    isLoggedIn: this.isLoggedIn,
    currentUserId: this.currentUserId,
    photoUserId: photo.user_id,
    result: Number(photo.user_id) === Number(this.currentUserId)
  });

  return this.isLoggedIn
    && Number(photo.user_id) === Number(this.currentUserId);
}

  // Envoie une photo sélectionnée depuis l'ordinateur
  onFileSelected(event: Event): void {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];

    if (!file) return;

    this.errorMessage = '';
    this.successMessage = '';

    if (!file.type.startsWith('image/')) {
      this.errorMessage = 'Merci de sélectionner une image.';
      input.value = '';
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      this.errorMessage = 'La photo ne doit pas dépasser 5 Mo.';
      input.value = '';
      return;
    }

    this.isUploading = true;

    this.photosService.uploadPhoto(file, this.isPublic)
      .pipe(
        finalize(() => {
          this.isUploading = false;
          this.cdr.detectChanges();
        })
      )
      .subscribe({
        next: () => {
          this.successMessage = 'Ta photo a bien été ajoutée !';
          input.value = '';
          this.loadPhotos();
        },
        error: (error) => {
          this.errorMessage =
            error.error?.message || 'Impossible d’envoyer cette photo.';
          this.cdr.detectChanges();
        }
      });
  }

  // Supprime une photo après confirmation
  deletePhoto(photo: Photo): void {
    const confirmed = confirm(
      `Veux-tu vraiment supprimer "${photo.original_name}" ?`
    );

    if (!confirmed) return;

    this.errorMessage = '';
    this.successMessage = '';

    this.photosService.deletePhoto(photo.id).subscribe({
      next: () => {
        this.photos = this.photos.filter(item => item.id !== photo.id);
        this.successMessage = 'La photo a bien été supprimée.';
        this.cdr.detectChanges();
      },
      error: () => {
        this.errorMessage = 'Impossible de supprimer cette photo.';
        this.cdr.detectChanges();
      }
    });
  }


  // Libère les images temporaires lorsque la galerie est quittée
ngOnDestroy(): void {
  Object.values(this.photoUrls).forEach(url => URL.revokeObjectURL(url));
}
}