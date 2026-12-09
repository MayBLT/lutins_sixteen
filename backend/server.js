// Importation des dépendances
const express = require('express');
const cors = require('cors');
require('dotenv').config();
const multer = require('multer');
const path = require('path');


// Création du serveur Express
const app = express();
// Dossier contenant les photos téléversées
const uploadDir = process.env.UPLOAD_DIR ||
  path.join(__dirname, 'uploads', 'photos');

// Configuration des middlewares
app.use(cors({
  origin: (origin, callback) => {
    const allowedOrigins = [
      'http://localhost:4200',
      process.env.FRONTEND_URL
    ].filter(Boolean);

    if (!origin || allowedOrigins.includes(origin)) {
      callback(null, true);
    } else {
      callback(new Error('Origine non autorisée par le CORS'));
    }
  }
}));
app.use(express.json());

// Rendre les photos accessibles depuis le frontend
app.use('/uploads/photos', express.static(uploadDir));

// Routes de gestion des scores
app.use('/api/scores', require('./routes/scores'));


// Routes d'authentification
app.use('/api/auth', require('./routes/auth'));
// Routes de gestion de la galerie photos
app.use('/api/photos', require('./routes/photos'));

// Route de vérification du serveur
app.get('/api', (req, res) => {
  res.json({
    message: 'Bienvenue sur l API du site des lutins !'
  });
});

// Démarrage du serveur
const PORT = process.env.PORT || 3000;

app.listen(PORT, () => {
  console.log(`Serveur démarré sur le port ${PORT}`);
});