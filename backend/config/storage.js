// config/storage.js
const path = require('path');
const fs = require('fs');

const configPath = path.join(__dirname, 'storageConfig.json');

function getStorageDir() {
  try {
    const config = JSON.parse(fs.readFileSync(configPath, 'utf8'));
    let storagePath = config.storagePath || path.join(__dirname, '../uploads/documents');

    // ✅ Handle absolute paths (Linux/Windows)
    if (path.isAbsolute(storagePath)) {
      return storagePath;
    }

    // ✅ Handle UNC paths (Windows network shares: \\NAS\docs)
    if (storagePath.startsWith('\\\\') || storagePath.startsWith('//')) {
      return storagePath;
    }

    // ✅ Resolve relative paths to absolute (relative to project root)
    return path.resolve(__dirname, '..', storagePath);
  } catch {
    // Fallback to absolute path
    return path.resolve(__dirname, '..', 'uploads', 'documents');
  }
}

function setStorageDir(newPath) {
  if (!fs.existsSync(newPath)) {
    throw new Error(`Storage path does not exist: ${newPath}`);
  }

  // ✅ Save exactly as provided (preserve UNC paths)
  const config = { storagePath: newPath };
  fs.writeFileSync(configPath, JSON.stringify(config, null, 2));
}

module.exports = {
  get STORAGE_DIR() {
    return getStorageDir();
  },
  setStorageDir
};