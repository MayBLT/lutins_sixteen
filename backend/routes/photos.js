const express = require('express');
const fs = require('fs');
const path = require('path');
const multer = require('multer');
const crypto = require('crypto');

const pool = require('../config/db');
const authMiddleware = require('../middleware/auth');
const optionalAuth = require('../middleware/optionalAuth');

const router = express.Router();
// Dossier de stockage des photos
const uploadDir = process.env.UPLOAD_DIR ||
  path.join(__dirname, '..', 'uploads', 'photos');

// Création du dossier s'il n'existe pas
fs.mkdirSync(uploadDir, { recursive: true });

// Configuration du stockage des photos
const storage = multer.diskStorage({
  destination: (req, file, callback) => {
    callback(null, uploadDir);
  },
  filename: (req, file, callback) => {
    const extension = path.extname(file.originalname);
    const uniqueName = `${Date.now()}-${crypto.randomUUID()}${extension}`;
    callback(null, uniqueName);
  }
});

// Vérification du type et de la taille des fichiers
const upload = multer({
  storage,
  limits: {
    fileSize: 5 * 1024 * 1024
  },
  fileFilter: (req, file, callback) => {
    if (file.mimetype.startsWith('image/')) {
      callback(null, true);
    } else {
      callback(new Error('Seules les images sont autorisées.'));
    }
  }
});

// Récupération des photos visibles par le visiteur
router.get('/', optionalAuth, async (req, res) => {
  try {
    let result;

    if (req.user) {
      // Un utilisateur connecté voit les photos publiques,
      // les photos originales et ses propres photos privées.
      result = await pool.query(
        `SELECT id, user_id, filename, original_name,
                is_public, is_initial, created_at
         FROM photos
         WHERE is_initial = TRUE
            OR is_public = TRUE
            OR user_id = $1
         ORDER BY is_initial DESC, created_at DESC`,
        [req.user.id]
      );
    } else {
      // Un visiteur voit uniquement les photos publiques
      // et les photos originales de Sixteen.
      result = await pool.query(
        `SELECT id, user_id, filename, original_name,
                is_public, is_initial, created_at
         FROM photos
         WHERE is_initial = TRUE OR is_public = TRUE
         ORDER BY is_initial DESC, created_at DESC`
      );
    }

    res.json(result.rows);

  } catch (error) {
    console.error('Erreur récupération photos :', error.message);
    res.status(500).json({
      message: 'Impossible de récupérer les photos.'
    });
  }
});

// Ajout d'une photo par un utilisateur connecté
router.post('/', authMiddleware, upload.single('photo'), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({
        message: 'Aucune photo reçue.'
      });
    }

    const isPublic = req.body.isPublic === 'true';

    const result = await pool.query(
      `INSERT INTO photos
        (user_id, filename, original_name, is_public, is_initial)
       VALUES ($1, $2, $3, $4, FALSE)
       RETURNING id, user_id, filename, original_name,
                 is_public, is_initial, created_at`,
      [
        req.user.id,
        req.file.filename,
        req.file.originalname,
        isPublic
      ]
    );

    res.status(201).json({
      message: 'Photo ajoutée avec succès !',
      photo: result.rows[0]
    });

  } catch (error) {
    if (req.file && fs.existsSync(req.file.path)) {
      fs.unlinkSync(req.file.path);
    }

    console.error('Erreur ajout photo :', error.message);
    res.status(500).json({
      message: 'Impossible d’ajouter la photo.'
    });
  }
});

// Suppression d'une photo par son propriétaire
router.delete('/:id', authMiddleware, async (req, res) => {
  try {
    const result = await pool.query(
      `DELETE FROM photos
       WHERE id = $1
         AND user_id = $2
         AND is_initial = FALSE
       RETURNING filename`,
      [req.params.id, req.user.id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({
        message: 'Photo introuvable ou suppression non autorisée.'
      });
    }

    const filePath = path.join(uploadDir, result.rows[0].filename);

    if (fs.existsSync(filePath)) {
      fs.unlinkSync(filePath);
    }

    res.json({
      message: 'Photo supprimée avec succès !'
    });

  } catch (error) {
    console.error('Erreur suppression photo :', error.message);
    res.status(500).json({
      message: 'Impossible de supprimer la photo.'
    });
  }
});

// Gestion des erreurs d'envoi de fichiers
router.use((error, req, res, next) => {
  if (error instanceof multer.MulterError) {
    if (error.code === 'LIMIT_FILE_SIZE') {
      return res.status(400).json({
        message: 'La photo ne doit pas dépasser 5 Mo.'
      });
    }
  }

  res.status(400).json({
    message: error.message || 'Erreur lors de l’envoi de la photo.'
  });
});

module.exports = router;