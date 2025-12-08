const express = require('express');
const router = express.Router();
const path = require('path');
const { getAppPath, paths } = require('../utils/paths');
const Logo = require(path.join(paths.models, 'Logo'));
const multer = require('multer');
const authenticate = require('../middleware/auth');
const managerAuth = require('../middleware/managerAuth');

const storage = multer.memoryStorage();
const upload = multer({ storage });

// Upload or update logo - Manager only
router.post('/', authenticate, managerAuth, upload.single('logo'), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ error: 'No file uploaded' });
    }

    // Remove old logo (keep only one)
    await Logo.deleteMany({});

    const newLogo = new Logo({
      image: req.file.buffer,
      contentType: req.file.mimetype
    });

    await newLogo.save();
    res.json({ message: 'Logo uploaded' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Get logo
router.get('/', async (req, res) => {
  try {
    const logo = await Logo.findOne();
    if (!logo) return res.status(404).send();

    res.set('Content-Type', logo.contentType);
    res.send(logo.image);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
