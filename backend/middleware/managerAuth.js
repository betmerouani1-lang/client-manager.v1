// client-manager/middleware/managerAuth.js
/**
 * Manager/Admin authorization middleware
 * Requires user to be authenticated and have admin role
 * This replaces the old insecure hardcoded password check
 */
module.exports = function managerAuth(req, res, next) {
  // User must already be authenticated via auth middleware
  if (!req.user) {
    return res.status(401).json({ error: 'Authentication required' });
  }

  // Check if user has admin role (from JWT token)
  if (req.user.role !== 'admin') {
    return res.status(403).json({ error: `Manager authorization required. Admin access only. (Current role: ${req.user.role})` });
  }

  next();
};