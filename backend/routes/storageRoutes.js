const express = require('express');
const router = express.Router();
const path = require('path');
const fs = require('fs').promises;
const fsSync = require('fs');
const { STORAGE_DIR, setStorageDir } = require('../config/storage');
const { migrateFiles, cleanupSourceDirectory } = require('../utils/storageMigration');
const activityLogger = require('../utils/activityLogger');
const configPath = path.join(__dirname, '../config/storageConfig.json');

/**
 * GET /api/storage/settings
 * Get current storage settings
 */
router.get('/settings', async (req, res) => {
  try {
    let config = {};
    try {
      config = JSON.parse(await fs.readFile(configPath, 'utf8'));
    } catch (e) {
      // Config file doesn't exist yet
    }
    
    // Get current path from config or use default
    const currentPath = config.storagePath || path.join(__dirname, '../uploads/documents');
    
    res.json({
      currentPath: currentPath,
      allowedPaths: config.allowedPaths || [],
      status: {
        exists: await fs.access(currentPath).then(() => true).catch(() => false),
        writable: await fs.access(currentPath, fsSync.constants.W_OK).then(() => true).catch(() => false)
      }
    });
  } catch (err) {
    console.error('Error getting storage settings:', err);
    res.status(500).json({ error: 'Failed to get storage settings' });
  }
});

/**
 * POST /api/storage/settings
 * Update storage path
 */
router.post('/settings', async (req, res) => {
  try {
    const { path: newPath } = req.body;
    if (!newPath) {
      return res.status(400).json({ error: 'Le chemin de stockage est requis' });
    }

    // Read config
    let config = {};
    try {
      config = JSON.parse(await fs.readFile(configPath, 'utf8'));
    } catch (e) {
      // Config doesn't exist yet
    }
    
    const allowedPaths = config.allowedPaths || [];
    
    // In portable mode or when no paths are defined, allow any path
    const isPortableMode = process.env.PORTABLE_MODE === 'true';
    const isAllowed = isPortableMode || allowedPaths.length === 0 || allowedPaths.some(allowedPath => 
      newPath === allowedPath || newPath.startsWith(allowedPath + path.sep)
    );

    if (!isAllowed) {
      return res.status(403).json({ 
        error: 'Chemin non autorisé. Veuillez choisir parmi les chemins autorisés.',
        allowedPaths
      });
    }

    // Create directory if it doesn't exist
    await fs.mkdir(newPath, { recursive: true });

    // Test write access
    try {
      const testFile = path.join(newPath, '.write-test');
      await fs.writeFile(testFile, '');
      await fs.unlink(testFile);
    } catch (err) {
      return res.status(403).json({ error: 'Pas de permission d\'écriture dans ce répertoire' });
    }

    const oldPath = STORAGE_DIR;
    
    // Start migration (if old path exists and has files)
    let migrationResults = { total: 0, success: 0, failed: 0, errors: [] };
    try {
      migrationResults = await migrateFiles(oldPath, newPath);
    } catch (migErr) {
      console.log('Migration skipped or failed:', migErr.message);
      // Continue anyway - migration is not critical for updating path
    }
    
    // Log migration results for debugging
    console.log('Migration results:', migrationResults);

    // Update storage path regardless of migration results
    setStorageDir(newPath);

    // Log storage path change
    await activityLogger.storagePathChange(req, oldPath, newPath);

    // Clean up old directory if migration was successful
    if (req.body.cleanup && migrationResults.success > 0) {
      const cleanupResults = await cleanupSourceDirectory(oldPath);
      return res.json({
        message: 'Storage path updated and old files cleaned up',
        newPath,
        status: {
          exists: true,
          writable: true
        },
        migration: migrationResults,
        cleanup: cleanupResults
      });
    }

    res.json({ 
      message: 'Storage path updated and files migrated',
      newPath,
      status: {
        exists: true,
        writable: true
      },
      migration: migrationResults
    });
  } catch (err) {
    console.error('Error updating storage path:', err);
    res.status(500).json({ error: 'Échec de la mise à jour du chemin de stockage' });
  }
});

/**
 * POST /api/storage/paths
 * Add new allowed path
 */
router.post('/paths', async (req, res) => {
  try {
    const { path: newPath } = req.body;
    if (!newPath) {
      return res.status(400).json({ error: 'Path is required' });
    }

    const config = JSON.parse(await fs.readFile(configPath, 'utf8'));
    const allowedPaths = config.allowedPaths || [];

    if (allowedPaths.includes(newPath)) {
      return res.status(400).json({ error: 'Path already in allowed list' });
    }

    // Add new path
    allowedPaths.push(newPath);
    await fs.writeFile(configPath, JSON.stringify({ 
      ...config, 
      allowedPaths 
    }, null, 2));

    res.json({ 
      message: 'Path added to allowed list',
      allowedPaths
    });
  } catch (err) {
    console.error('Error adding allowed path:', err);
    res.status(500).json({ error: 'Failed to add allowed path' });
  }
});

module.exports = router;