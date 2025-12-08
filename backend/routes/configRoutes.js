// routes/configRoutes.js
const express = require('express');
const fs = require('fs');
const path = require('path');
const authenticate = require('../middleware/auth');
const managerAuth = require('../middleware/managerAuth');
const router = express.Router();

const configPath = path.join(__dirname, '../config/storageConfig.json');
const appConfigPath = path.join(__dirname, '../config/appConfig.json');

// Initialize app config if not exists
if (!fs.existsSync(appConfigPath)) {
  fs.writeFileSync(appConfigPath, JSON.stringify({ appName: 'ARCHISTAR Manager' }, null, 2));
}

// GET /config/storage-path - Public (for app name display on home page)
router.get('/storage-path', authenticate, managerAuth, (req, res) => {
  try {
    const config = JSON.parse(fs.readFileSync(configPath, 'utf8'));
    res.json({ storagePath: config.storagePath });
  } catch (err) {
    res.status(500).json({ error: 'Failed to read config' });
  }
});

// POST /config/storage-path - Manager only
router.post('/storage-path', authenticate, managerAuth, (req, res) => {
  const { storagePath } = req.body;
  if (!storagePath) return res.status(400).json({ error: 'storagePath required' });
  try {
    const config = { storagePath };
    fs.writeFileSync(configPath, JSON.stringify(config, null, 2));
    res.json({ ok: true, storagePath });
  } catch (err) {
    res.status(500).json({ error: 'Failed to write config' });
  }
});

// GET /config/app-name
router.get('/app-name', (req, res) => {
  try {
    const config = JSON.parse(fs.readFileSync(appConfigPath, 'utf8'));
    res.json({ appName: config.appName || 'ARCHISTAR Manager' });
  } catch (err) {
    res.json({ appName: 'ARCHISTAR Manager' });
  }
});

// POST /config/app-name - Manager only
router.post('/app-name', authenticate, managerAuth, (req, res) => {
  const { appName } = req.body;
  if (!appName || !appName.trim()) {
    return res.status(400).json({ error: 'App name is required' });
  }
  try {
    const config = { appName: appName.trim() };
    fs.writeFileSync(appConfigPath, JSON.stringify(config, null, 2));
    res.json({ ok: true, appName: config.appName });
  } catch (err) {
    res.status(500).json({ error: 'Failed to write config' });
  }
});

module.exports = router;
