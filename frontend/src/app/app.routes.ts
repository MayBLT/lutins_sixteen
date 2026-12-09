
import { Routes } from '@angular/router';

export const routes: Routes = [
  {
    path: '',
    loadComponent: () =>
      import('./pages/accueil/accueil').then(m => m.Accueil),
  },
  {
    path: 'memory',
    loadComponent: () =>
      import('./pages/memory/memory').then(m => m.Memory),
  },
  {
    path: 'puzzle',
    loadComponent: () =>
      import('./pages/puzzle/puzzle').then(m => m.Puzzle),
  },
  {
  path: 'login',
  loadComponent: () =>
    import('./pages/login/login').then(m => m.Login),
},
{
  path: 'register',
  loadComponent: () =>
    import('./pages/register/register').then(m => m.Register),
},
  {
    path: 'galerie-photos',
    loadComponent: () =>
      import('./pages/galerie-photos/galerie-photos').then(m => m.GaleriePhotos),
  },
  {
  path: 'scores',
  loadComponent: () =>
    import('./pages/scores/scores').then(m => m.Scores),
},
  {
    path: '**',
    redirectTo: '',
  },
];
