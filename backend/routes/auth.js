const express = require('express');
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const pool = require('../config/db');

const router = express.Router();

// Inscription d'un nouvel utilisateur
router.post('/register', async (req, res) => {
  try {
    const { pseudo, email, password } = req.body;

    // Vérification des champs
    if (!pseudo || !email || !password) {
      return res.status(400).json({
        message: 'Tous les champs sont obligatoires.'
      });
    }

    if (password.length < 8) {
      return res.status(400).json({
        message: 'Le mot de passe doit contenir au moins 8 caractères.'
      });
    }

    // Hachage du mot de passe
    const passwordHash = await bcrypt.hash(password, 10);

    // Enregistrement dans PostgreSQL
    const result = await pool.query(
      `INSERT INTO users (pseudo, email, password_hash)
       VALUES ($1, $2, $3)
       RETURNING id, pseudo, email`,
      [pseudo.trim(), email.trim().toLowerCase(), passwordHash]
    );

    const user = result.rows[0];

    // Création du token JWT
    const token = jwt.sign(
      { id: user.id, pseudo: user.pseudo },
      process.env.JWT_SECRET,
      { expiresIn: '24h' }
    );

    res.status(201).json({
      message: 'Compte créé avec succès !',
      user,
      token
    });

  } catch (error) {
    if (error.code === '23505') {
      return res.status(409).json({
        message: 'Cette adresse email est déjà utilisée.'
      });
    }

    console.error('Erreur inscription :', error.message);

    res.status(500).json({
      message: 'Erreur lors de la création du compte.'
    });
  }
});

// Connexion d'un utilisateur
router.post('/login', async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({
        message: 'Email et mot de passe obligatoires.'
      });
    }

    // Recherche du compte
    const result = await pool.query(
      'SELECT * FROM users WHERE email = $1',
      [email.trim().toLowerCase()]
    );

    const user = result.rows[0];

    if (!user) {
      return res.status(401).json({
        message: 'Email ou mot de passe incorrect.'
      });
    }

    // Vérification du mot de passe
    const passwordValid = await bcrypt.compare(
      password,
      user.password_hash
    );

    if (!passwordValid) {
      return res.status(401).json({
        message: 'Email ou mot de passe incorrect.'
      });
    }

    // Création du token JWT
    const token = jwt.sign(
      { id: user.id, pseudo: user.pseudo },
      process.env.JWT_SECRET,
      { expiresIn: '24h' }
    );

    res.json({
      message: 'Connexion réussie !',
      user: {
        id: user.id,
        pseudo: user.pseudo,
        email: user.email
      },
      token
    });

  } catch (error) {
    console.error('Erreur connexion :', error.message);

    res.status(500).json({
      message: 'Erreur lors de la connexion.'
    });
  }
});

module.exports = router;