const express = require('express');
const pool = require('../config/db');
const authMiddleware = require('../middleware/auth');

const router = express.Router();

// Enregistrement du score d'un joueur connecté
router.post('/', authMiddleware, async (req, res) => {
  try {
    const { game, elapsed_time, moves } = req.body;

    if (
      !['memory', 'puzzle'].includes(game) ||
      !Number.isInteger(elapsed_time) ||
      elapsed_time < 0 ||
      !Number.isInteger(moves) ||
      moves < 0
    ) {
      return res.status(400).json({
        message: 'Données du score invalides.'
      });
    }

    const result = await pool.query(
      `INSERT INTO scores (user_id, game, elapsed_time, moves)
       VALUES ($1, $2, $3, $4)
       RETURNING *`,
      [req.user.id, game, elapsed_time, moves]
    );

    res.status(201).json({
      message: 'Score enregistré avec succès !',
      score: result.rows[0]
    });

  } catch (error) {
    console.error('Erreur enregistrement score :', error.message);
    res.status(500).json({
      message: "Impossible d'enregistrer le score."
    });
  }
});

// Récupération des 10 meilleurs scores d'un jeu
router.get('/leaderboard/:game', async (req, res) => {
  try {
    const { game } = req.params;

    if (!['memory', 'puzzle'].includes(game)) {
      return res.status(400).json({
        message: 'Jeu invalide.'
      });
    }

    const result = await pool.query(
      `SELECT *
       FROM (
         SELECT DISTINCT ON (s.user_id)
           s.id,
           s.user_id,
           u.pseudo,
           s.game,
           s.elapsed_time,
           s.moves,
           s.created_at
         FROM scores s
         JOIN users u ON u.id = s.user_id
         WHERE s.game = $1
         ORDER BY s.user_id, s.elapsed_time ASC, s.moves ASC, s.created_at ASC
       ) AS best_scores
       ORDER BY elapsed_time ASC, moves ASC, created_at ASC
       LIMIT 10`,
      [game]
    );

    res.json(result.rows);

  } catch (error) {
    console.error('Erreur récupération classement :', error.message);
    res.status(500).json({
      message: 'Impossible de récupérer le classement.'
    });
  }
});

module.exports = router;
