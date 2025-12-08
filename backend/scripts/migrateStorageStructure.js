// scripts/migrateStorageStructure.js
/**
 * Script de migration pour réorganiser les documents existants
 * Déplace les fichiers vers la nouvelle structure :
 * - uploads/documents/clients/{clientFolder}/
 * - uploads/documents/projects/{projectId}/
 */

const fs = require('fs').promises;
const path = require('path');
const mongoose = require('mongoose');

const DOCS_DIR = path.join(__dirname, '../uploads/documents');
const CLIENTS_DIR = path.join(DOCS_DIR, 'clients');
const PROJECTS_DIR = path.join(DOCS_DIR, 'projects');

async function migrateStorage() {
  try {
    console.log('🔄 Starting storage migration...\n');

    // Créer les dossiers principaux s'ils n'existent pas
    await fs.mkdir(CLIENTS_DIR, { recursive: true });
    await fs.mkdir(PROJECTS_DIR, { recursive: true });
    console.log('✅ Created base directories');

    // Lire tous les fichiers/dossiers dans uploads/documents
    const items = await fs.readdir(DOCS_DIR, { withFileTypes: true });

    for (const item of items) {
      const itemPath = path.join(DOCS_DIR, item.name);

      // Ignorer les dossiers "clients" et "projects"
      if (item.name === 'clients' || item.name === 'projects') {
        console.log(`⏭️  Skipping: ${item.name} (new structure)`);
        continue;
      }

      // Si c'est un dossier, c'est probablement un dossier client
      if (item.isDirectory()) {
        const destPath = path.join(CLIENTS_DIR, item.name);
        
        // Vérifier si le dossier existe déjà dans clients/
        try {
          await fs.access(destPath);
          console.log(`⚠️  Already exists: clients/${item.name}`);
        } catch {
          // Le dossier n'existe pas, on peut le déplacer
          await fs.rename(itemPath, destPath);
          console.log(`✅ Moved client folder: ${item.name} → clients/`);
        }
      }
      // Si c'est un fichier commençant par "doc-", c'est un document de projet orphelin
      else if (item.name.startsWith('doc-')) {
        // Créer un dossier "orphaned" pour les documents sans projet
        const orphanedDir = path.join(PROJECTS_DIR, '_orphaned');
        await fs.mkdir(orphanedDir, { recursive: true });
        
        const destPath = path.join(orphanedDir, item.name);
        await fs.rename(itemPath, destPath);
        console.log(`📦 Moved orphaned document: ${item.name} → projects/_orphaned/`);
      }
      // Autres fichiers (logos, etc.)
      else {
        console.log(`ℹ️  Keeping file at root: ${item.name}`);
      }
    }

    console.log('\n✅ Migration completed successfully!');
    console.log('\n📂 New structure:');
    console.log('   uploads/documents/');
    console.log('   ├── clients/');
    console.log('   │   └── {firstName}_{lastName}_{id}/');
    console.log('   └── projects/');
    console.log('       ├── {projectId}/');
    console.log('       └── _orphaned/  (documents sans projet)');

  } catch (error) {
    console.error('❌ Migration failed:', error);
    process.exit(1);
  }
}

// Exécuter la migration
migrateStorage()
  .then(() => process.exit(0))
  .catch(err => {
    console.error(err);
    process.exit(1);
  });
