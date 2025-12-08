// routes/projectRoutes.js
const express = require("express");
const router = express.Router();
const jwt = require('jsonwebtoken');
const authenticate = require('../middleware/auth');
const managerAuth = require('../middleware/managerAuth');
const projectController = require('../controllers/projectController');

const checkProjectAccess = async (req, res, next) => {
  console.log(`>>> [PROJECT ACCESS] Checking ${req.method} ${req.path}`);
  const token = req.header('Authorization')?.replace('Bearer ', '');
  if (!token) {
    return res.status(401).json({ error: "Access denied. No token provided." });
  }

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);

    if (decoded.role === 'admin') {
      req.user = decoded;
      console.log(`>>> [PROJECT ACCESS] Admin access granted, calling next()`);
      return next();
    }

    if (decoded.role === 'architect') {
      req.user = decoded;
      console.log(`>>> [PROJECT ACCESS] Architect access granted, calling next()`);
      return next();
    }

    return res.status(401).json({ error: "Invalid token role" });
  } catch (err) {
    console.error("Project Access Check Error:", err);
    return res.status(401).json({ error: "Invalid or expired token." });
  }
};

// Stats Routes
router.get("/stats/projects", checkProjectAccess, projectController.getProjectStats);

// Deleted Projects (Admin)
router.get("/deleted", authenticate, managerAuth, projectController.getDeletedProjects);
router.post("/:id/restore", authenticate, managerAuth, projectController.restoreProject);

// Architect Transfer
router.post("/:id/transfer-architect", checkProjectAccess, projectController.transferArchitect);
router.get("/:id/architect-history", checkProjectAccess, projectController.getArchitectHistory);

// Payment Routes
router.get("/:id/payments", checkProjectAccess, projectController.getPayments);
router.post("/:id/payments", checkProjectAccess, projectController.addPayment);
router.delete("/:projectId/payments/:paymentIndex", checkProjectAccess, projectController.deletePayment);

// CRUD Routes
router.get("/", checkProjectAccess, projectController.getProjects);
router.get("/:id", checkProjectAccess, projectController.getProjectById);
router.post("/add", checkProjectAccess, projectController.createProject);
router.put("/:id", checkProjectAccess, projectController.updateProject);
router.delete("/:id", checkProjectAccess, projectController.deleteProject);

module.exports = router;