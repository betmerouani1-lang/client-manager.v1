// routes/backupRoutes.js
const express = require('express');
const multer = require('multer');
const fs = require('fs');
const { getBackupData } = require('../scripts/backup');
const { restoreFromData } = require('../scripts/restore');

const authenticate = require('../middleware/auth');
const managerAuth = require('../middleware/managerAuth');

const router = express.Router();

const upload = multer({
  dest: 'uploads/',
  limits: { fileSize: 50 * 1024 * 1024 } // 50MB limit
});

router.post('/backup', authenticate, managerAuth, async (req, res) => {
  try {
    console.log('📥 API backup requested');
    const backupData = await getBackupData();

    res.setHeader('Content-Disposition', `attachment; filename="backup-${new Date().toISOString().split('T')[0]}.json"`);
    res.setHeader('Content-Type', 'application/json');
    res.status(200).json(backupData);
  } catch (error) {
    console.error('💥 API backup failed:', error);
    res.status(500).json({
      error: 'Backup generation failed',
      message: error.message
    });
  }
});

router.post('/restore', authenticate, managerAuth, upload.single('backupFile'), async (req, res) => {
  if (!req.file) {
    return res.status(400).json({ error: 'No backup file provided' });
  }

  try {
    if (!req.file.originalname.endsWith('.json')) {
      fs.unlinkSync(req.file.path);
      return res.status(400).json({ error: 'Invalid file type. Please upload a .json file' });
    }

    // Read file asynchronously to avoid blocking event loop
    const rawData = await fs.promises.readFile(req.file.path, 'utf8');
    const backupData = JSON.parse(rawData);
    fs.unlinkSync(req.file.path);

    // Validate backup has minimum required collections
    if (!backupData.clients || !backupData.projects || !backupData.architects || !backupData.payments) {
      return res.status(400).json({ error: 'Invalid backup file format: missing required collections' });
    }

    // Note: projectCashflows and planTypes are optional for backward compatibility with old backups

    await restoreFromData(backupData);
    console.log('✅ Restore completed successfully');

    res.json({ message: 'Restore completed successfully' });

  } catch (error) {
    console.error('💥 Restore failed:', error);
    if (req.file && fs.existsSync(req.file.path)) {
      fs.unlinkSync(req.file.path);
    }
    res.status(500).json({
      error: 'Restore failed',
      message: error.message
    });
  }
});

module.exports = router;