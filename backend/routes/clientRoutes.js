// routes/clientRoutes.js
const express = require("express");
const router = express.Router();
const fs = require("fs").promises;
const upload = require("../middleware/upload");
const authenticate = require('../middleware/auth');
const managerAuth = require('../middleware/managerAuth');
const uploadLimiter = require('../middleware/uploadLimiter');
const { validateCreateClient, validateUpdateClient } = require('../middleware/validateClient');
const { getAppPath } = require('../utils/paths');
const { STORAGE_DIR } = require(getAppPath('config/storage'));
const clientController = require('../controllers/clientController');

// Ensure upload directory exists
(async () => {
  try {
    await fs.mkdir(STORAGE_DIR, { recursive: true });
    console.log('✅ Upload directory ready:', STORAGE_DIR);
  } catch (err) {
    console.error('❌ Failed to create upload directory:', err);
  }
})();

// Document Routes
router.post("/:id/upload-doc", authenticate, uploadLimiter, upload.single("document"), clientController.uploadDocument);
router.post("/:id/delete-doc", authenticate, clientController.deleteDocument);
router.post("/:id/verify-documents", authenticate, clientController.verifyDocuments);

// Stats & Search
router.get("/stats", authenticate, clientController.getClientStats);
router.get("/search", authenticate, clientController.searchClients);

// Deleted Clients (Admin)
router.get("/deleted", authenticate, managerAuth, clientController.getDeletedClients);
router.post("/:id/restore", authenticate, managerAuth, clientController.restoreClient);

// CRUD Routes
router.get("/", authenticate, clientController.getClients);
router.post("/", authenticate, validateCreateClient, clientController.createClient);
router.get("/:id", authenticate, clientController.getClientById);
router.put("/:id", authenticate, validateUpdateClient, clientController.updateClient);
router.delete("/:id", authenticate, managerAuth, clientController.deleteClient);

// Legacy route for backwards compatibility
router.post("/add", authenticate, validateCreateClient, clientController.createClient);

module.exports = router;
