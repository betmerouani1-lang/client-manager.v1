// routes/documentConfigRoutes.js
const express = require('express');
const router = express.Router();
const fs = require('fs');
const path = require('path');
const authenticate = require('../middleware/auth');
const managerAuth = require('../middleware/managerAuth');

const CONFIG_FILE = path.join(__dirname, '../config/documentConfig.json');

// Helper to read config
const readConfig = () => {
  try {
    const data = fs.readFileSync(CONFIG_FILE, 'utf8');
    return JSON.parse(data);
  } catch (err) {
    // Return defaults if file doesn't exist
    return {
      documentTypes: [
        'Lettre de réserve',
        'Notification',
        "Demande d'autorisation",
        'Réponse administration',
        'Certificat',
        'Rapport',
        'Autre'
      ],
      administrationSources: [
        'APC',
        'DUC',
        'Wilaya',
        "Direction de l'Urbanisme",
        'Protection Civile',
        'Sonelgaz',
        'ADE',
        'Autre'
      ]
    };
  }
};

// Helper to write config
const writeConfig = (config) => {
  try {
    fs.writeFileSync(CONFIG_FILE, JSON.stringify(config, null, 2), 'utf8');
  } catch (err) {
    console.error('Error writing document config:', err);
    throw err;
  }
};

// GET document types
router.get('/document-types', authenticate, async (req, res) => {
  try {
    const config = readConfig();
    res.json({ documentTypes: config.documentTypes });
  } catch (err) {
    console.error('Error fetching document types:', err);
    res.status(500).json({ error: 'Erreur serveur' });
  }
});

// GET administration sources
router.get('/administration-sources', authenticate, async (req, res) => {
  try {
    const config = readConfig();
    res.json({ administrationSources: config.administrationSources });
  } catch (err) {
    console.error('Error fetching administration sources:', err);
    res.status(500).json({ error: 'Erreur serveur' });
  }
});

// ADD document type (Director only)
router.post('/document-types', authenticate, managerAuth, async (req, res) => {
  try {
    const { type } = req.body;
    if (!type || !type.trim()) {
      return res.status(400).json({ error: 'Type de document requis' });
    }
    
    const config = readConfig();
    
    if (config.documentTypes.includes(type.trim())) {
      return res.status(400).json({ error: 'Ce type existe déjà' });
    }
    
    config.documentTypes.push(type.trim());
    writeConfig(config);
    res.json({ documentTypes: config.documentTypes, message: 'Type ajouté avec succès' });
  } catch (err) {
    console.error('Error adding document type:', err);
    res.status(500).json({ error: 'Erreur serveur' });
  }
});

// DELETE document type (Director only)
router.delete('/document-types/:type', authenticate, managerAuth, async (req, res) => {
  try {
    const { type } = req.params;
    const decodedType = decodeURIComponent(type);
    
    const config = readConfig();
    config.documentTypes = config.documentTypes.filter(t => t !== decodedType);
    writeConfig(config);
    res.json({ documentTypes: config.documentTypes, message: 'Type supprimé avec succès' });
  } catch (err) {
    console.error('Error deleting document type:', err);
    res.status(500).json({ error: 'Erreur serveur' });
  }
});

// ADD administration source (Director only)
router.post('/administration-sources', authenticate, managerAuth, async (req, res) => {
  try {
    const { source } = req.body;
    if (!source || !source.trim()) {
      return res.status(400).json({ error: 'Source d\'administration requise' });
    }
    
    const config = readConfig();
    
    if (config.administrationSources.includes(source.trim())) {
      return res.status(400).json({ error: 'Cette source existe déjà' });
    }
    
    config.administrationSources.push(source.trim());
    writeConfig(config);
    res.json({ administrationSources: config.administrationSources, message: 'Source ajoutée avec succès' });
  } catch (err) {
    console.error('Error adding administration source:', err);
    res.status(500).json({ error: 'Erreur serveur' });
  }
});

// DELETE administration source (Director only)
router.delete('/administration-sources/:source', authenticate, managerAuth, async (req, res) => {
  try {
    const { source } = req.params;
    const decodedSource = decodeURIComponent(source);
    
    const config = readConfig();
    config.administrationSources = config.administrationSources.filter(s => s !== decodedSource);
    writeConfig(config);
    res.json({ administrationSources: config.administrationSources, message: 'Source supprimée avec succès' });
  } catch (err) {
    console.error('Error deleting administration source:', err);
    res.status(500).json({ error: 'Erreur serveur' });
  }
});

module.exports = router;
