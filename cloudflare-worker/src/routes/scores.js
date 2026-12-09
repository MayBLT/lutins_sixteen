
import { Hono } from 'hono';
import { requireAuth } from '../middleware/auth.js';

const scores = new Hono();

// Enregistrement du score d'un joueur connecté
scores.post('/', requireAuth, async (c) => {
  try {
    const { game, elapsed_time, moves } = await c.req.json();
    const user = c.get('user');

    if (
      !['memory', 'puzzle'].includes(game) ||
      !Number.isInteger(elapsed_time) ||
      elapsed_time < 0 ||
      !Number.isInteger(moves) ||
      moves < 0
    ) {
      return c.json({
        message: 'Données du score invalides.'
      }, 400);
    }

    const result = await c.env.DB.prepare(
      `INSERT INTO scores (user_id, game, elapsed_time, moves)
       VALUES (?, ?, ?, ?)`
    ).bind(
      user.id,
      game,
      elapsed_time,
      moves
    ).run();

    const score = await c.env.DB.prepare(
      'SELECT * FROM scores WHERE id = ?'
    ).bind(result.meta.last_row_id).first();

    return c.json({
      message: 'Score enregistré avec succès !',
      score
    }, 201);

  } catch (error) {
    console.error('Erreur enregistrement score :', error.message);

    return c.json({
      message: "Impossible d'enregistrer le score."
    }, 500);
  }
});

// Récupération des 10 meilleurs scores d'un jeu
scores.get('/leaderboard/:game', async (c) => {
  try {
    const { game } = c.req.param();

    if (!['memory', 'puzzle'].includes(game)) {
      return c.json({
        message: 'Jeu invalide.'
      }, 400);
    }

    const result = await c.env.DB.prepare(
      `SELECT
         id,
         user_id,
         pseudo,
         game,
         elapsed_time,
         moves,
         created_at
       FROM (
         SELECT
           s.id,
           s.user_id,
           u.pseudo,
           s.game,
           s.elapsed_time,
           s.moves,
           s.created_at,
           ROW_NUMBER() OVER (
             PARTITION BY s.user_id
             ORDER BY s.elapsed_time ASC, s.moves ASC, s.created_at ASC
           ) AS position
         FROM scores s
         JOIN users u ON u.id = s.user_id
         WHERE s.game = ?
       )
       WHERE position = 1
       ORDER BY elapsed_time ASC, moves ASC, created_at ASC
       LIMIT 10`
    ).bind(game).all();

    return c.json(result.results);

  } catch (error) {
    console.error('Erreur récupération classement :', error.message);

    return c.json({
      message: 'Impossible de récupérer le classement.'
    }, 500);
  }
});

export default scores;
