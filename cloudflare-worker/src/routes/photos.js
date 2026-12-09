
import { Hono } from 'hono';
import { optionalAuth, requireAuth } from '../middleware/auth.js';

const photos = new Hono();

// Récupération des photos visibles par le visiteur

 // Récupération des photos visibles par le visiteur
photos.get('/', optionalAuth, async (c) => {
  try {
    const user = c.get('user');

    let result;

    if (user) {
      result = await c.env.DB.prepare(`
        SELECT id, user_id, filename, original_name,
               is_public, is_initial, created_at
        FROM photos
        WHERE is_initial = 1
           OR is_public = 1
           OR user_id = ?
        ORDER BY is_initial DESC, created_at DESC
      `).bind(user.id).all();
    } else {
      result = await c.env.DB.prepare(`
        SELECT id, user_id, filename, original_name,
               is_public, is_initial, created_at
        FROM photos
        WHERE is_initial = 1 OR is_public = 1
        ORDER BY is_initial DESC, created_at DESC
      `).all();
    }

    const photosList = result.results.map(photo => ({
      ...photo,
      is_public: Boolean(photo.is_public),
      is_initial: Boolean(photo.is_initial)
    }));

    return c.json(photosList);

  } catch (error) {
    console.error('Erreur récupération photos :', error.message);

    return c.json({
      message: 'Impossible de récupérer les photos.'
    }, 500);
  }
});




// Envoi d'une nouvelle photo
photos.post('/', requireAuth, async (c) => {
  let filename = null;

  try {
    const body = await c.req.parseBody();
    const file = body.photo;
    const user = c.get('user');

    if (!file || typeof file === 'string') {
      return c.json({
        message: 'Aucune photo sélectionnée.'
      }, 400);
    }

    if (!file.type.startsWith('image/')) {
      return c.json({
        message: 'Seules les images sont autorisées.'
      }, 400);
    }

    if (file.size > 5 * 1024 * 1024) {
      return c.json({
        message: 'La photo ne doit pas dépasser 5 Mo.'
      }, 400);
    }

    const isPublic = body.isPublic === 'true';
    filename = crypto.randomUUID();

    // Enregistrement du fichier dans KV
    await c.env.PHOTOS.put(
      `photo:${filename}`,
      await file.arrayBuffer(),
      {
        metadata: {
          contentType: file.type
        }
      }
    );

    // Enregistrement des informations dans D1
    const result = await c.env.DB.prepare(
      `INSERT INTO photos
       (user_id, filename, original_name, is_public, is_initial)
       VALUES (?, ?, ?, ?, 0)`
    ).bind(
      user.id,
      filename,
      file.name,
      isPublic ? 1 : 0
    ).run();

    const photo = await c.env.DB.prepare(
      'SELECT * FROM photos WHERE id = ?'
    ).bind(result.meta.last_row_id).first();

    return c.json({
      message: 'Photo ajoutée avec succès !',
      photo
    }, 201);

  } catch (error) {
    // Nettoyage du fichier KV si l'enregistrement D1 échoue
    if (filename) {
      await c.env.PHOTOS.delete(`photo:${filename}`);
    }

    console.error('Erreur envoi photo :', error.message);

    return c.json({
      message: "Impossible d'envoyer cette photo."
    }, 500);
  }
});


// Suppression d'une photo appartenant à l'utilisateur
photos.delete('/:id', requireAuth, async (c) => {
  try {
    const user = c.get('user');
    const id = Number(c.req.param('id'));

    if (!Number.isInteger(id) || id <= 0) {
      return c.json({
        message: 'Identifiant de photo invalide.'
      }, 400);
    }

    // Vérification du propriétaire et suppression dans D1
    const result = await c.env.DB.prepare(
      `DELETE FROM photos
       WHERE id = ?
         AND user_id = ?
         AND is_initial = 0
       RETURNING filename`
    ).bind(id, user.id).first();

    if (!result) {
      return c.json({
        message: 'Photo introuvable ou suppression non autorisée.'
      }, 404);
    }

    // Suppression du fichier correspondant dans KV
    await c.env.PHOTOS.delete(`photo:${result.filename}`);

    return c.json({
      message: 'Photo supprimée avec succès.'
    });

  } catch (error) {
    console.error('Erreur suppression photo :', error.message);

    return c.json({
      message: 'Impossible de supprimer cette photo.'
    }, 500);
  }
});


 // Affichage sécurisé d'une photo stockée dans KV

 // Affichage sécurisé d'une photo stockée dans KV
photos.get('/image/:id', optionalAuth, async (c) => {
  try {
    const id = Number(c.req.param('id'));
    const user = c.get('user');

    if (!Number.isInteger(id) || id <= 0) {
      return c.json({
        message: 'Identifiant de photo invalide.'
      }, 400);
    }

    // Récupération des informations de la photo
    const photo = await c.env.DB.prepare(
      'SELECT * FROM photos WHERE id = ?'
    ).bind(id).first();

    if (!photo) {
      return c.json({
        message: 'Photo introuvable.'
      }, 404);
    }

    // Vérification des droits d'accès
    const isOwner = user && Number(user.id) === Number(photo.user_id);
    const isAllowed =
      Boolean(photo.is_public) ||
      Boolean(photo.is_initial) ||
      isOwner;

    if (!isAllowed) {
      return c.json({
        message: 'Accès à cette image refusé.'
      }, 403);
    }

    // Récupération du fichier dans KV
    const stored = await c.env.PHOTOS.getWithMetadata(
      `photo:${photo.filename}`,
      'arrayBuffer'
    );

    if (!stored || !stored.value) {
      return c.json({
        message: 'Fichier image introuvable.'
      }, 404);
    }

    return new Response(stored.value, {
      headers: {
        'Content-Type': stored.metadata?.contentType || 'application/octet-stream',
        'Cache-Control': 'private, no-store',
        'X-Content-Type-Options': 'nosniff'
      }
    });

  } catch (error) {
    console.error('Erreur affichage photo :', error.message);

    return c.json({
      message: "Impossible d'afficher cette photo."
    }, 500);
  }
});


export default photos;
