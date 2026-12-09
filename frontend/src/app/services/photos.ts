
import { Injectable } from '@angular/core';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../environments/environment';

// Informations d'une photo enregistrée
export interface Photo {
  id: number;
  user_id: number | null;
  filename: string;
  original_name: string;
  is_public: boolean;
  is_initial: boolean;
  created_at: string;
}

@Injectable({
  providedIn: 'root'
})
export class PhotosService {

  private apiUrl = `${environment.apiUrl}/api/photos`;

  constructor(private http: HttpClient) {}

  // Prépare les en-têtes avec le jeton de connexion
  private getHeaders(): HttpHeaders {
    const token = localStorage.getItem('token');

    return token
      ? new HttpHeaders({ Authorization: `Bearer ${token}` })
      : new HttpHeaders();
  }

  // Récupère les photos visibles par l'utilisateur
  getPhotos(): Observable<Photo[]> {
    return this.http.get<Photo[]>(this.apiUrl, {
      headers: this.getHeaders()
    });
  }

  // Récupère le contenu d'une photo avec les droits de l'utilisateur
  getPhotoImage(id: number): Observable<Blob> {
    return this.http.get(`${this.apiUrl}/image/${id}`, {
      headers: this.getHeaders(),
      responseType: 'blob'
    });
  }

  // Envoie une photo avec son choix de visibilité
  uploadPhoto(file: File, isPublic: boolean): Observable<any> {
    const formData = new FormData();

    formData.append('photo', file);
    formData.append('isPublic', String(isPublic));

    return this.http.post(this.apiUrl, formData, {
      headers: this.getHeaders()
    });
  }

  // Supprime une photo
  deletePhoto(id: number): Observable<any> {
    return this.http.delete(`${this.apiUrl}/${id}`, {
      headers: this.getHeaders()
    });
  }
}
