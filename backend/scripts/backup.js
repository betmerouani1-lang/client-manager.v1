// scripts/backup.js
const fs = require('fs');
const path = require('path');
const mongoose = require('mongoose');

// ✅ Import ALL your models
const Architect = require('../models/Architect');
const Client = require('../models/Client');
const Payment = require('../models/Payment');
const Project = require('../models/Project');
const ProjectCashflow = require('../models/ProjectCashflow');
const ProjectDocument = require('../models/ProjectDocument');
const PlanType = require('../models/Plan');
const User = require('../models/User');
const Logo = require('../models/Logo');

// ✅ Define all collections to backup
const COLLECTIONS = {
  architects: Architect,
  clients: Client,
  payments: Payment,
  projects: Project,
  projectCashflows: ProjectCashflow,
  projectDocuments: ProjectDocument,
  planTypes: PlanType,
  users: User,
  logos: Logo
};

async function createBackup() {
  try {
    const BACKUP_DIR = path.join(__dirname, '../backups');
    if (!fs.existsSync(BACKUP_DIR)) {
      fs.mkdirSync(BACKUP_DIR, { recursive: true });
    }

    const TIMESTAMP = new Date().toISOString().replace(/[:.]/g, '-');
    const FILE_PATH = path.join(BACKUP_DIR, `backup-${TIMESTAMP}.json`);

    const backupData = {
      exportedAt: new Date().toISOString(),
      version: '1.0',
      // Add metadata about what's included
      backupIncludes: Object.keys(COLLECTIONS)
    };

    // ✅ Backup all collections dynamically
    for (const [key, Model] of Object.entries(COLLECTIONS)) {
      console.log(`📦 Fetching ${key}...`);
      backupData[key] = await Model.find().lean();
    }

    fs.writeFileSync(FILE_PATH, JSON.stringify(backupData, null, 2));
    console.log(`✅ Backup saved: ${FILE_PATH}`);
    return FILE_PATH;
  } catch (err) {
    console.error('💥 Backup failed:', err.message);
    throw err;
  }
}

// ✅ Function for API backup (used by frontend)
async function getBackupData() {
  const backupData = {
    exportedAt: new Date().toISOString(),
    version: '1.0',
    backupIncludes: Object.keys(COLLECTIONS)
  };

  for (const [key, Model] of Object.entries(COLLECTIONS)) {
    console.log(`📦 Fetching ${key}...`);
    backupData[key] = await Model.find().lean();
  }

  return backupData;
}

if (require.main === module) {
  const MONGO_URI = process.env.MONGODB_URI || 'mongodb://localhost:27017/clientManager';

  mongoose.connect(MONGO_URI, {
    useNewUrlParser: true,
    useUnifiedTopology: true,
  });

  mongoose.connection.on('connected', () => {
    console.log('✅ Connected to MongoDB');
    createBackup()
      .then(() => {
        mongoose.connection.close();
        process.exit(0);
      })
      .catch((err) => {
        console.error('💥 Backup error:', err);
        mongoose.connection.close();
        process.exit(1);
      });
  });

  mongoose.connection.on('error', (err) => {
    console.error('❌ MongoDB connection error:', err);
    process.exit(1);
  });
}

module.exports = { createBackup, getBackupData };