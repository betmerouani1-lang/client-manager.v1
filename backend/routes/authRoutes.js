// client-manager/routes/authRoutes.js
const express = require('express');
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const path = require('path');
const rateLimit = require('express-rate-limit');
const { getAppPath, paths } = require('../utils/paths');
const Architect = require(path.join(paths.models, 'Architect'));
const activityLogger = require('../utils/activityLogger');
const router = express.Router();

// Middleware import (for verify route)
const authenticate = require('../middleware/auth');

// Rate limiter for login attempts (5 attempts per 15 minutes)
// Disabled in development/test mode for testing
const loginLimiter = process.env.NODE_ENV === 'production'
  ? rateLimit({
    windowMs: 15 * 60 * 1000, // 15 minutes
    max: 5, // 5 attempts
    message: { error: 'Too many login attempts, please try again after 15 minutes' },
    standardHeaders: true,
    legacyHeaders: false,
  })
  : (req, res, next) => next(); // Skip rate limiting in dev/test

// POST /auth/login
router.post('/login', loginLimiter, async (req, res) => {
  try {
    const { firstName, password } = req.body; // ✅ Use firstName instead of name

    // 🔹 Architect login: requires firstName + password
    if (firstName && password) {
      // ✅ Find architect by firstName (case-insensitive)
      const architect = await Architect.findOne({
        firstName: { $regex: new RegExp(`^${firstName}$`, 'i') } // ✅ Exact match, case-insensitive
      });

      if (architect && architect.password) {
        const isMatch = await bcrypt.compare(password, architect.password);
        if (isMatch) {
          // ✅ Construct full name using firstName and lastName
          const fullName = [architect.firstName, architect.lastName]
            .filter(part => part && typeof part === 'string' && part.trim() !== '')
            .join(' ')
            .trim() || 'Architect';

          // ✅ Include firstName in JWT payload (for ArchitectDashboard.jsx)
          const token = jwt.sign(
            {
              role: 'architect',
              id: architect._id.toString(),
              firstName: architect.firstName, // ✅ Critical for dashboard greeting
              name: fullName // Keep for backward compatibility if needed
            },
            process.env.JWT_SECRET,
            { expiresIn: '8h' } // Token expires after 8 hours (work day)
          );

          // Log successful architect login
          await activityLogger.loginSuccess(req, { _id: architect._id, username: architect.firstName, role: 'architect', fullName });

          return res.json({
            token,
            role: 'architect',
            firstName: architect.firstName, // ✅ Return firstName
            name: fullName, // Keep for frontend compatibility
            id: architect._id
          });
        }
      }
      // Log failed architect login
      await activityLogger.loginFailed(req, firstName, 'Mot de passe incorrect');
    }

    // 🔹 Director login: password only (no firstName)
    if (password && !firstName) {
      if (!process.env.ADMIN_PASSWORD_HASH) {
        return res.status(500).json({ error: "Admin password not configured" });
      }

      const isMatch = await bcrypt.compare(password, process.env.ADMIN_PASSWORD_HASH);
      if (isMatch) {
        const token = jwt.sign(
          {
            role: 'admin',
            name: 'Director'
          },
          process.env.JWT_SECRET,
          { expiresIn: '8h' }
        );

        // Log successful admin login
        await activityLogger.loginSuccess(req, { _id: null, username: 'admin', role: 'admin', fullName: 'Director' });

        return res.json({
          token,
          role: 'admin',
          name: 'Director'
        });
      }
      // Log failed admin login
      await activityLogger.loginFailed(req, 'admin', 'Mot de passe incorrect');
    }

    // ❌ Invalid credentials
    return res.status(401).json({ error: "Invalid credentials" });

  } catch (err) {
    console.error("Login error:", err);
    return res.status(500).json({ error: "Server error during login" });
  }
});

// GET /auth/verify
router.get('/verify', authenticate, (req, res) => {
  res.json({
    valid: true,
    user: {
      id: req.user.id,
      role: req.user.role,
      firstName: req.user.firstName, // ✅ Include firstName
      name: req.user.name // Keep for compatibility
    }
  });
});

module.exports = router;