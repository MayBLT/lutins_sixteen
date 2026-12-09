
import { jwtVerify } from 'jose';

// Vérifie le JWT sans bloquer les visiteurs non connectés
export async function optionalAuth(c, next) {
  const authHeader = c.req.header('Authorization');

  c.set('user', null);

  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return next();
  }

  const token = authHeader.slice(7);

  try {
    const key = new TextEncoder().encode(c.env.JWT_SECRET);
    const { payload } = await jwtVerify(token, key);

    c.set('user', payload);
  } catch (error) {
    c.set('user', null);
  }

  await next();
}

// Exige un JWT valide pour accéder à une route protégée
export async function requireAuth(c, next) {
  await optionalAuth(c, async () => {});

  const user = c.get('user');

  if (!user || !user.id) {
    return c.json({
      message: 'Authentification requise.'
    }, 401);
  }

  await next();
}
