// routes/databaseRoutes.js
const express = require('express');
const path = require('path');
const { getAppPath, paths } = require('../utils/paths');
const Client = require(path.join(paths.models, 'client'));
const Project = require(path.join(paths.models, 'Project'));
const Architect = require(path.join(paths.models, 'Architect'));

const router = express.Router();

// DELETE /database/clear → Empty all collections
router.delete('/clear', async (req, res) => {
  try {
    console.log('🗑️ Clearing all database collections...');
    
    await Client.deleteMany({});
    await Project.deleteMany({});
    await Architect.deleteMany({});
    
    console.log('✅ Database cleared successfully');
    res.json({ message: 'Database cleared successfully' });
    
  } catch (error) {
    console.error('💥 Database clear failed:', error);
    res.status(500).json({ 
      error: 'Failed to clear database',
      message: error.message 
    });
  }
});

module.exports = router;