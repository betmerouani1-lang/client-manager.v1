#!/usr/bin/env node

/**
 * Phase 3: Prepare Backend
 * Copies backend files and prepares them for portable distribution
 */

const fs = require('fs');
const path = require('path');
const { execSync } = require('child_process');

const BUILD_DIR = 'c:\\project-manager-build';
const SOURCE_DIR = 'c:\\project-manager';
const BACKEND_DEST = path.join(BUILD_DIR, 'app', 'backend');

console.log('🚀 Starting Phase 3: Prepare Backend\n');

// Step 1: Copy backend files
console.log('📁 Step 1: Copying backend files...');

// Ensure destination exists
if (!fs.existsSync(BACKEND_DEST)) {
    fs.mkdirSync(BACKEND_DEST, { recursive: true });
}

// List of files/dirs to exclude
const EXCLUDES = [
    'node_modules',
    '.git',
    '.env',
    'tests',
    'coverage',
    'logs',
    'tmp'
];

function copyDir(src, dest) {
    if (!fs.existsSync(dest)) {
        fs.mkdirSync(dest, { recursive: true });
    }

    const entries = fs.readdirSync(src, { withFileTypes: true });

    for (const entry of entries) {
        const srcPath = path.join(src, entry.name);
        const destPath = path.join(dest, entry.name);

        if (EXCLUDES.includes(entry.name)) continue;

        if (entry.isDirectory()) {
            copyDir(srcPath, destPath);
        } else {
            fs.copyFileSync(srcPath, destPath);
        }
    }
}

copyDir(path.join(SOURCE_DIR, 'backend'), BACKEND_DEST);
console.log('   ✅ Backend files copied');

// Step 2: Install production dependencies
console.log('\n📦 Step 2: Installing production dependencies...');
console.log('   This may take a moment...');

try {
    execSync('npm install --omit=dev --no-audit --no-fund', {
        cwd: BACKEND_DEST,
        stdio: 'inherit'
    });
    console.log('   ✅ Dependencies installed');
} catch (error) {
    console.error('   ❌ Failed to install dependencies:', error.message);
    process.exit(1);
}

// Step 3: Modify server.js for portable mode
console.log('\n🔧 Step 3: Configuring server.js for portable mode...');

const serverJsPath = path.join(BACKEND_DEST, 'server.js');
let serverJsContent = fs.readFileSync(serverJsPath, 'utf8');

// 1. Force loading .env from __dirname
serverJsContent = serverJsContent.replace(
    "require('dotenv').config();",
    "require('dotenv').config({ path: require('path').join(__dirname, '.env') });"
);

// 2. Add portable configuration check
const portableConfigCode = `
// PORTABLE MODE CONFIGURATION
const isPortable = process.env.PORTABLE_MODE === 'true';
if (isPortable) {
  const fs = require('fs');
  console.log('🎒 Running in PORTABLE MODE');
  // Ensure storage directories exist relative to executable
  const runtimeStorage = process.env.STORAGE_PATH || path.join(__dirname, '../../data');
  if (!fs.existsSync(runtimeStorage)) {
    try {
      fs.mkdirSync(runtimeStorage, { recursive: true });
      console.log('   Created storage directory:', runtimeStorage);
    } catch (e) {
      console.error('   Failed to create storage directory:', e);
    }
  }
}
`;

// Insert after imports
serverJsContent = serverJsContent.replace(
    "const path = require('path');",
    "const path = require('path');\n" + portableConfigCode
);

fs.writeFileSync(serverJsPath, serverJsContent);
console.log('   ✅ server.js modified');

// Step 4: Create .env template for portable mode
console.log('\n📝 Step 4: Creating .env.portable template...');

const envContent = `
NODE_ENV=production
PORT=5000
PORTABLE_MODE=true

# Database (Connects to local portable MongoDB)
MONGODB_URI=mongodb://127.0.0.1:27017/client-manager

# Security (These will be generated during install/first-run)
JWT_SECRET=change_this_secret_key_in_production
ADMIN_PASSWORD_HASH=

# Paths
STORAGE_PATH=../../data
UPLOADS_PATH=../../data/uploads

# Frontend
FRONTEND_URL=http://localhost:3000
`;

fs.writeFileSync(path.join(BACKEND_DEST, '.env.example'), envContent);
// Also create a default .env for testing
fs.writeFileSync(path.join(BACKEND_DEST, '.env'), envContent);

console.log('   ✅ .env templates created');

console.log('\n✅ Phase 3 Complete!\n');

// Step 5: Copy tray-app for installer
console.log('\n📦 Step 5: Copying tray-app for installer...');
const TRAY_APP_SRC = path.join(SOURCE_DIR, 'tray-app');
const TRAY_APP_DEST = path.join(BUILD_DIR, 'app', 'tray-app');

function copyTrayApp(src, dest) {
    if (!fs.existsSync(dest)) {
        fs.mkdirSync(dest, { recursive: true });
    }
    const entries = fs.readdirSync(src, { withFileTypes: true });
    for (const entry of entries) {
        const srcPath = path.join(src, entry.name);
        const destPath = path.join(dest, entry.name);
        if (entry.isDirectory()) {
            copyTrayApp(srcPath, destPath);
        } else {
            fs.copyFileSync(srcPath, destPath);
        }
    }
}

copyTrayApp(TRAY_APP_SRC, TRAY_APP_DEST);
// Overwrite main.js in build output with the latest version from source
fs.copyFileSync(path.join(TRAY_APP_SRC, 'main.js'), path.join(TRAY_APP_DEST, 'main.js'));
console.log('   ✅ tray-app copied to', TRAY_APP_DEST);

console.log('\n✅ Phase 3 Complete!\n');
console.log('Backend prepared at:', BACKEND_DEST);
