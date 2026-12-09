const jwt = require('jsonwebtoken');

// Authentification facultative : permet aussi aux visiteurs non connectés
// de consulter les photos publiques.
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
