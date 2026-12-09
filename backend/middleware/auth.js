const jwt = require('jsonwebtoken');

// Identifie l'utilisateur si un token valide est fourni,
// mais autorise également les visiteurs sans compte.
function optionalAuth(req, res, next) {
  const authHeader = req.headers.authorization;

  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    req.user = null;
    return next();
  }

  const token = authHeader.split(' ')[1];

  try {
    req.user = jwt.verify(token, process.env.JWT_SECRET);
  } catch (error) {
    req.user = null;
  }

  next();
}

module.exports = optionalAuth;