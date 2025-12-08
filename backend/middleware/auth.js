// backend/middleware/auth.js
const jwt = require('jsonwebtoken');

const authenticate = (req, res, next) => {
  console.log(">>> [AUTH MIDDLEWARE] Checking request to:", req.originalUrl);
  const authHeader = req.header('Authorization');
  // Log removed for security

  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    console.error("<<< [AUTH MIDDLEWARE ERROR] Missing or malformed Authorization header");
    return res.status(401).json({ error: "Access denied. No valid token provided." });
  }

  const token = authHeader.replace('Bearer ', '');

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    console.log(">>> [AUTH MIDDLEWARE] Token verified successfully for:", decoded.role);
    req.user = decoded;
    next();
  } catch (err) {
    console.error("<<< [AUTH MIDDLEWARE ERROR] Token verification failed:", err.message);
    return res.status(401).json({ error: "Invalid or expired token." });
  }
};

// Middleware to require admin role
const requireAdmin = (req, res, next) => {
  if (!req.user || req.user.role !== 'admin') {
    return res.status(403).json({ error: 'Accès refusé. Administrateur requis.' });
  }
  next();
};

module.exports = authenticate;
module.exports.authenticate = authenticate;
module.exports.requireAdmin = requireAdmin;