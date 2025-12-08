// scripts/listClients.js
// Usage: node scripts/listClients.js

const mongoose = require('mongoose');
const Client = require('../models/client');

const MONGO_URI = 'mongodb://localhost:27017/clientManager'; // Match backend DB name

async function main() {
  await mongoose.connect(MONGO_URI);
  const clients = await Client.find();
  if (!clients.length) {
    console.log('No clients found.');
    process.exit(0);
  }
  for (const c of clients) {
    console.log(`Client: ${c.firstName} ${c.lastName} | _id: ${c._id}`);
  }
  await mongoose.disconnect();
}

main().catch(err => { console.error(err); process.exit(1); });
