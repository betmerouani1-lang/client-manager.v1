// scripts/migrate-storage-path.js
// Script to update file paths in database when moving to NAS

const mongoose = require('mongoose');
const path = require('path');
require('dotenv').config();

const ProjectDocument = require('../models/ProjectDocument');

const OLD_BASE = 'C:\\Users\\serip\\client-manager\\uploads\\documents';
const NEW_BASE = '\\\\NAS\\documents'; // Change this to your NAS path

async function migrateStoragePath() {
  try {
    // Connect to MongoDB
    await mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/client-manager');
    console.log('✅ Connected to MongoDB');

    // Get all documents
    const documents = await ProjectDocument.find({});
    console.log(`📄 Found ${documents.length} documents to migrate`);

    let updated = 0;
    let failed = 0;

    for (const doc of documents) {
      try {
        if (doc.filePath && doc.filePath.startsWith(OLD_BASE)) {
          // Replace old base path with new base path
          const relativePath = doc.filePath.substring(OLD_BASE.length);
          const newPath = path.join(NEW_BASE, relativePath);
          
          // Update document
          doc.filePath = newPath;
          
          // Update fileUrl if needed
          if (doc.fileUrl) {
            doc.fileUrl = doc.fileUrl; // Keep relative URL same
          }
          
          await doc.save();
          updated++;
          console.log(`✅ Updated: ${doc.originalFileName}`);
        }
      } catch (err) {
        failed++;
        console.error(`❌ Failed to update ${doc.originalFileName}:`, err.message);
      }
    }

    console.log('\n📊 Migration Summary:');
    console.log(`   Total: ${documents.length}`);
    console.log(`   Updated: ${updated}`);
    console.log(`   Failed: ${failed}`);
    console.log(`   Skipped: ${documents.length - updated - failed}`);

    await mongoose.connection.close();
    console.log('\n✅ Migration complete!');
  } catch (err) {
    console.error('❌ Migration error:', err);
    process.exit(1);
  }
}

migrateStoragePath();
