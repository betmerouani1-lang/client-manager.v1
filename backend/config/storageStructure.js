// config/storageStructure.js
/**
 * Configuration centralisée de la structure de stockage
 * Permet une migration facile vers un NAS
 */
const path = require('path');
const fs = require('fs');

// Charger la configuration du stockage
const configPath = path.join(__dirname, 'storageConfig.json');
let BASE_STORAGE_DIR;

try {
  const config = JSON.parse(fs.readFileSync(configPath, 'utf8'));
  let storagePath = config.storagePath || '../uploads/documents';

  // Handle absolute paths (Linux/Windows)
  if (path.isAbsolute(storagePath)) {
    BASE_STORAGE_DIR = storagePath;
  }
  // Handle UNC paths (Windows network shares: \\NAS\docs)
  else if (storagePath.startsWith('\\\\') || storagePath.startsWith('//')) {
    BASE_STORAGE_DIR = storagePath;
  }
  // Resolve relative paths to absolute (relative to config directory)
  else {
    BASE_STORAGE_DIR = path.resolve(__dirname, '..', storagePath);
  }
} catch {
  BASE_STORAGE_DIR = path.resolve(__dirname, '..', 'uploads', 'documents');
}

/**
 * Structure de stockage:
 * uploads/documents/
 *   ├── clients/
 *   │   └── {firstName}_{lastName}_{clientId}/
 *   │       ├── idCard.pdf
 *   │       ├── kbis.pdf
 *   │       └── ...
 *   └── projects/
 *       └── {projectId}/
 *           ├── doc-123456789.pdf
 *           ├── doc-987654321.jpg
 *           └── ...
 */

const STORAGE_PATHS = {
  BASE: BASE_STORAGE_DIR,
  CLIENTS: path.join(BASE_STORAGE_DIR, 'clients'),
  PROJECTS: path.join(BASE_STORAGE_DIR, 'projects'),
  CASHFLOWS: path.join(BASE_STORAGE_DIR, 'cashflows'),
};

/**
 * Obtenir le chemin de stockage pour un client
 * @param {string} clientId - ID du client
 * @param {string} firstName - Prénom du client
 * @param {string} lastName - Nom du client
 * @returns {string} Chemin complet du dossier client
 */
function getClientStoragePath(clientId, firstName = '', lastName = '') {
  const safeFirstName = String(firstName || '').replace(/[^a-zA-Z0-9_-]/g, '_');
  const safeLastName = String(lastName || '').replace(/[^a-zA-Z0-9_-]/g, '_');
  const safeId = String(clientId || '').replace(/[^a-zA-Z0-9_-]/g, '');
  return path.join(STORAGE_PATHS.CLIENTS, `${safeFirstName}_${safeLastName}_${safeId}`);
}

/**
 * Obtenir le chemin de stockage pour un projet
 * @param {string} projectId - ID du projet
 * @param {string} projectName - Nom du projet (optionnel)
 * @returns {string} Chemin complet du dossier projet
 */
function getProjectStoragePath(projectId, projectName = '') {
  const safeProjectName = String(projectName || '').replace(/[^a-zA-Z0-9_-]/g, '_');
  const safeId = String(projectId || '').replace(/[^a-zA-Z0-9_-]/g, '');

  // Si on a un nom de projet, utiliser le format: {nom}_{id}
  // Sinon, juste l'ID
  const folderName = safeProjectName ? `${safeProjectName}_${safeId}` : safeId;

  return path.join(STORAGE_PATHS.PROJECTS, folderName);
}

/**
 * Créer un dossier de manière récursive
 * @param {string} dirPath - Chemin du dossier à créer
 */
function ensureDirectoryExists(dirPath) {
  if (!fs.existsSync(dirPath)) {
    fs.mkdirSync(dirPath, { recursive: true });
    console.log('✅ Created directory:', dirPath);
  }
}

/**
 * Initialiser la structure de stockage
 */
function initializeStorage() {
  try {
    ensureDirectoryExists(STORAGE_PATHS.BASE);
    ensureDirectoryExists(STORAGE_PATHS.CLIENTS);
    ensureDirectoryExists(STORAGE_PATHS.PROJECTS);
    console.log('✅ Storage structure initialized');
    console.log('   BASE:', STORAGE_PATHS.BASE);
    console.log('   CLIENTS:', STORAGE_PATHS.CLIENTS);
    console.log('   PROJECTS:', STORAGE_PATHS.PROJECTS);
  } catch (err) {
    console.error('❌ Failed to initialize storage structure:', err);
  }
}

module.exports = {
  STORAGE_PATHS,
  getClientStoragePath,
  getProjectStoragePath,
  ensureDirectoryExists,
  initializeStorage,
};
