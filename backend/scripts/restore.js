// scripts/restore.js
const mongoose = require('mongoose');
const Client = require('../models/Client');
const Project = require('../models/Project');
const Architect = require('../models/Architect');
const Payment = require('../models/Payment');
const ProjectCashflow = require('../models/ProjectCashflow');
const ProjectDocument = require('../models/ProjectDocument');
const PlanType = require('../models/Plan');
const User = require('../models/User');
const Logo = require('../models/Logo');

// Helper function to migrate old client data to new schema
function migrateClientData(clientData) {
  if (clientData.name !== undefined && clientData.firstName === undefined) {
    clientData.firstName = clientData.name;
    delete clientData.name;
  }
  if (clientData.surname !== undefined && clientData.lastName === undefined) {
    clientData.lastName = clientData.surname;
    delete clientData.surname;
  }
  
  if (clientData.firstName === undefined) {
    clientData.firstName = "";
  }
  if (clientData.lastName === undefined) {
    clientData.lastName = "";
  }
  
  return clientData;
}

// Helper function to migrate old project data (if needed)
function migrateProjectData(projectData) {
  return projectData;
}

// Restore from in-memory JSON data (used by UI)
async function restoreFromData(backupData) {
  try {
    console.log('🗑️ Clearing existing data...');
    
    // ✅ Clear all collections
    await Client.deleteMany({});
    await Project.deleteMany({});
    await Architect.deleteMany({});
    await Payment.deleteMany({});
    await ProjectCashflow.deleteMany({});
    await ProjectDocument.deleteMany({});
    await PlanType.deleteMany({});
    await User.deleteMany({});
    await Logo.deleteMany({});

    console.log('📥 Restoring clients...');
    if (backupData.clients && backupData.clients.length > 0) {
      const migratedClients = backupData.clients.map(migrateClientData);
      await Client.insertMany(migratedClients);
    }

    console.log('📥 Restoring projects...');
    if (backupData.projects && backupData.projects.length > 0) {
      const migratedProjects = backupData.projects.map(migrateProjectData);
      await Project.insertMany(migratedProjects);
    }

    console.log('📥 Restoring architects...');
    if (backupData.architects && backupData.architects.length > 0) {
      await Architect.insertMany(backupData.architects);
    }

    console.log('📥 Restoring payments...');
    if (backupData.payments && backupData.payments.length > 0) {
      await Payment.insertMany(backupData.payments);
    }

    console.log('📥 Restoring project cashflows (suivis chantier)...');
    if (backupData.projectCashflows && backupData.projectCashflows.length > 0) {
      await ProjectCashflow.insertMany(backupData.projectCashflows);
    }

    console.log('📥 Restoring plan types (codification)...');
    if (backupData.planTypes && backupData.planTypes.length > 0) {
      await PlanType.insertMany(backupData.planTypes);
    }

    console.log('📥 Restoring project documents...');
    if (backupData.projectDocuments && backupData.projectDocuments.length > 0) {
      await ProjectDocument.insertMany(backupData.projectDocuments);
    }

    console.log('📥 Restoring users...');
    if (backupData.users && backupData.users.length > 0) {
      await User.insertMany(backupData.users);
    }

    console.log('📥 Restoring logos...');
    if (backupData.logos && backupData.logos.length > 0) {
      await Logo.insertMany(backupData.logos);
    }

    console.log('✅ Restore from data completed');
  } catch (err) {
    console.error('💥 Restore from data failed:', err.message);
    throw err;
  }
}

// Optional: Keep this for CLI use (not used by UI)
async function restoreFromJson(filePath) {
  const fs = require('fs');
  if (!fs.existsSync(filePath)) {
    throw new Error(`Backup file not found: ${filePath}`);
  }
  const rawData = fs.readFileSync(filePath, 'utf8');
  const backupData = JSON.parse(rawData);
  return restoreFromData(backupData);
}

module.exports = { restoreFromData, restoreFromJson };