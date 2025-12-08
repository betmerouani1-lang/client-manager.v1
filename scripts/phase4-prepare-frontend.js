#!/usr/bin/env node

/**
 * Phase 4: Prepare Frontend
 * Builds the React application and prepares the static server
 */

const fs = require('fs');
const path = require('path');
const { execSync } = require('child_process');

const BUILD_DIR = 'c:\\project-manager-build';
const SOURCE_DIR = 'c:\\project-manager';
const FRONTEND_DEST = path.join(BUILD_DIR, 'app', 'frontend');
const FRONTEND_SERVER_DEST = path.join(BUILD_DIR, 'app', 'frontend-server');

console.log('🚀 Starting Phase 4: Prepare Frontend\n');

// Step 1: Build React Application
console.log('🔨 Step 1: Building React application...');
console.log('   This may take a few minutes...');

try {
    // We need to set the homepage in package.json to ./ for relative paths
    // or use PUBLIC_URL environment variable during build
    execSync('npm run build', {
        cwd: path.join(SOURCE_DIR, 'frontend'),
        stdio: 'inherit',
        env: {
            ...process.env,
            PUBLIC_URL: '.',
            GENERATE_SOURCEMAP: 'false'
        }
    });
    console.log('   ✅ Build complete');
} catch (error) {
    console.error('   ❌ Build failed:', error.message);
    process.exit(1);
}

// Step 2: Copy build files
console.log('\n📁 Step 2: Copying build files...');

if (fs.existsSync(FRONTEND_DEST)) {
    fs.rmSync(FRONTEND_DEST, { recursive: true, force: true });
}
fs.mkdirSync(FRONTEND_DEST, { recursive: true });

function copyDir(src, dest) {
    if (!fs.existsSync(dest)) {
        fs.mkdirSync(dest, { recursive: true });
    }
    const entries = fs.readdirSync(src, { withFileTypes: true });
    for (const entry of entries) {
        const srcPath = path.join(src, entry.name);
        const destPath = path.join(dest, entry.name);
        if (entry.isDirectory()) {
            copyDir(srcPath, destPath);
        } else {
            fs.copyFileSync(srcPath, destPath);
        }
    }
}

copyDir(path.join(SOURCE_DIR, 'frontend', 'build'), FRONTEND_DEST);
console.log('   ✅ Build files copied to:', FRONTEND_DEST);

// Step 3: Create Static Server
console.log('\n🌐 Step 3: Creating static frontend server...');

if (!fs.existsSync(FRONTEND_SERVER_DEST)) {
    fs.mkdirSync(FRONTEND_SERVER_DEST, { recursive: true });
}

// Create package.json for frontend server
const serverPackageJson = {
    "name": "bet-merouani-frontend-server",
    "version": "1.0.0",
    "description": "Static file server for BET.Merouani Manager",
    "main": "server.js",
    "scripts": {
        "start": "node server.js"
    },
    "dependencies": {
        "express": "^4.18.2",
        "compression": "^1.7.4"
    }
};

fs.writeFileSync(
    path.join(FRONTEND_SERVER_DEST, 'package.json'),
    JSON.stringify(serverPackageJson, null, 2)
);

// Create server.js
const serverJsContent = `
const express = require('express');
const path = require('path');
const compression = require('compression');
const fs = require('fs');

const app = express();
const PORT = process.env.PORT || 3000;
const BUILD_PATH = path.join(__dirname, '../frontend');

// Enable gzip compression
app.use(compression());

// Serve static files
app.use(express.static(BUILD_PATH));

// Runtime Configuration Endpoint
// This allows the frontend to know where the backend is
app.get('/config.js', (req, res) => {
  const backendUrl = process.env.BACKEND_URL || 'http://localhost:5000';
  const configContent = \`window.APP_CONFIG = { API_URL: "\${backendUrl}" };\`;
  res.setHeader('Content-Type', 'application/javascript');
  res.send(configContent);
});

// Handle SPA routing - return index.html for all other routes
app.get('*', (req, res) => {
  res.sendFile(path.join(BUILD_PATH, 'index.html'));
});

app.listen(PORT, () => {
  console.log(\`🎨 Frontend server running on port \${PORT}\`);
  console.log(\`📂 Serving files from: \${BUILD_PATH}\`);
});
`;

fs.writeFileSync(path.join(FRONTEND_SERVER_DEST, 'server.js'), serverJsContent);
console.log('   ✅ Server files created');

// Install dependencies for frontend server
console.log('   Installing server dependencies...');
try {
    execSync('npm install --no-audit --no-fund', {
        cwd: FRONTEND_SERVER_DEST,
        stdio: 'inherit'
    });
    console.log('   ✅ Dependencies installed');
} catch (error) {
    console.error('   ❌ Failed to install server dependencies:', error.message);
    process.exit(1);
}

// Step 4: Create Runtime Config Loader
console.log('\n🔌 Step 4: Creating runtime config loader...');

// We need to inject a script tag into index.html to load config.js
const indexHtmlPath = path.join(FRONTEND_DEST, 'index.html');
let indexHtml = fs.readFileSync(indexHtmlPath, 'utf8');

// Add config.js script before the first script tag
if (!indexHtml.includes('config.js')) {
    indexHtml = indexHtml.replace(
        '<head>',
        '<head><script src="/config.js"></script>'
    );
    fs.writeFileSync(indexHtmlPath, indexHtml);
    console.log('   ✅ Injected config.js loader into index.html');
} else {
    console.log('   ℹ️  config.js loader already present');
}

console.log('\n✅ Phase 4 Complete!\n');
console.log('Frontend prepared at:', FRONTEND_DEST);
console.log('Frontend server at:', FRONTEND_SERVER_DEST);
