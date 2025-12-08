// scripts/listProjects.js
// Usage: node scripts/listProjects.js

const mongoose = require('mongoose');
const Project = require('../models/Project');
const Client = require('../models/client');

const MONGO_URI = 'mongodb://localhost:27017/clientManager'; // Match backend DB name

async function main() {
  await mongoose.connect(MONGO_URI);
  const projects = await Project.find();
  if (!projects.length) {
    console.log('No projects found.');
    process.exit(0);
  }
  for (const p of projects) {
    const client = p.clientId ? await Client.findById(p.clientId) : null;
    console.log(`Project: ${p.name || '(no name)'} | clientId: ${p.clientId} | client: ${client ? client.firstName + ' ' + client.lastName : 'NOT FOUND'}`);
  }
  await mongoose.disconnect();
}

main().catch(err => { console.error(err); process.exit(1); });
