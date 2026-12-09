
import { Hono } from 'hono';
import { cors } from 'hono/cors';
import bcrypt from 'bcryptjs';
import { SignJWT } from 'jose';
import scores from './routes/scores.js';
import photos from './routes/photos.js';
const app = new Hono();
// Autorise le frontend Angular à communiquer avec l'API
app.use('/api/*', cors({
  origin: [
  'http://localhost:4200',
  'http://127.0.0.1:4200',
  'https://lutins-ecurieludmann.pages.dev'
],
  allowMethods: ['GET', 'POST', 'DELETE', 'OPTIONS'],
  allowHeaders: ['Content-Type', 'Authorization']
}));

// Création d'un token JWT valable 24 heures
async function createToken(user, secret) {
  const key = new TextEncoder().encode(secret);

  return await new SignJWT({
    id: user.id,
    pseudo: user.pseudo
  })
    .setProtectedHeader({ alg: 'HS256' })
    .setIssuedAt()
    .setExpirationTime('24h')
    .sign(key);
}

// Vérification de l'API
app.get('/api', (c) => {
  return c.json({
    message: 'Bienvenue sur l API du site des lutins !',
    status: 'ok'
  });
});

// Vérification de la connexion à D1
app.get('/api/health', async (c) => {
  try {
    const result = await c.env.DB.prepare(
      'SELECT COUNT(*) AS total FROM users'
    ).first();

    return c.json({
      status: 'ok',
      database: 'connected',
      users: result.total
    });
  } catch (error) {
    return c.json({
      status: 'error',
      database: 'disconnected'
    }, 500);
  }
});

// Inscription d'un nouvel utilisateur
app.post('/api/auth/register', async (c) => {
  try {
    const { pseudo, email, password } = await c.req.json();

    if (
      typeof pseudo !== 'string' ||
      typeof email !== 'string' ||
      typeof password !== 'string' ||
      !pseudo.trim() ||
      !email.trim() ||
      !password
    ) {
      return c.json({
        message: 'Tous les champs sont obligatoires.'
      }, 400);
    }

    if (password.length < 8) {
      return c.json({
        message: 'Le mot de passe doit contenir au moins 8 caractères.'
      }, 400);
    }

    const cleanPseudo = pseudo.trim();
    const cleanEmail = email.trim().toLowerCase();

    const passwordHash = await bcrypt.hash(password, 10);

    const result = await c.env.DB.prepare(
      `INSERT INTO users (pseudo, email, password_hash)
       VALUES (?, ?, ?)`
    ).bind(
      cleanPseudo,
      cleanEmail,
      passwordHash
    ).run();

    const user = await c.env.DB.prepare(
      'SELECT id, pseudo, email FROM users WHERE id = ?'
    ).bind(result.meta.last_row_id).first();

    const token = await createToken(user, c.env.JWT_SECRET);

    return c.json({
      message: 'Compte créé avec succès !',
      user,
      token
    }, 201);

  } catch (error) {
    if (error.message?.includes('UNIQUE constraint failed')) {
      return c.json({
        message: 'Cette adresse email est déjà utilisée.'
      }, 409);
    }

    console.error('Erreur inscription :', error.message);

    return c.json({
      message: 'Erreur lors de la création du compte.'
    }, 500);
  }
});

// Connexion d'un utilisateur
app.post('/api/auth/login', async (c) => {
  try {
    const { email, password } = await c.req.json();

    if (
      typeof email !== 'string' ||
      typeof password !== 'string' ||
      !email.trim() ||
      !password
    ) {
      return c.json({
        message: 'Email et mot de passe obligatoires.'
      }, 400);
    }

    const user = await c.env.DB.prepare(
      'SELECT * FROM users WHERE email = ?'
    ).bind(email.trim().toLowerCase()).first();

    if (!user) {
      return c.json({
        message: 'Email ou mot de passe incorrect.'
      }, 401);
    }

    const passwordValid = await bcrypt.compare(
      password,
      user.password_hash
    );

    if (!passwordValid) {
      return c.json({
        message: 'Email ou mot de passe incorrect.'
      }, 401);
    }

    const token = await createToken(user, c.env.JWT_SECRET);

    return c.json({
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

    return c.json({
      message: 'Erreur lors de la connexion.'
    }, 500);
  }
});
// Routes de gestion des scores
app.route('/api/scores', scores);
app.route('/api/photos', photos);
export default app;
