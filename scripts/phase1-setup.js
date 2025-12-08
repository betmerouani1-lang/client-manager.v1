#!/usr/bin/env node

/**
 * Phase 1: Setup Build Environment
 * Creates the separate build directory structure
 */

const fs = require('fs');
const path = require('path');

const BUILD_DIR = 'c:\\project-manager-build';

console.log('🚀 Starting Phase 1: Setup Build Environment\n');

// Step 1: Create build directory
console.log('📁 Step 1: Creating build directory...');
if (!fs.existsSync(BUILD_DIR)) {
    fs.mkdirSync(BUILD_DIR, { recursive: true });
    console.log(`✅ Created: ${BUILD_DIR}`);
} else {
    console.log(`ℹ️  Directory already exists: ${BUILD_DIR}`);
}

// Step 2: Create directory structure
console.log('\n📁 Step 2: Creating directory structure...');

const directories = [
    'runtime/nodejs',
    'runtime/mongodb/bin',
    'runtime/mongodb/data',
    'app/backend',
    'app/frontend',
    'app/frontend-server',
    'launchers',
    'installer/scripts',
    'installer/resources',
    'output/server-installer',
    'output/client-installer',
    'temp'
];

directories.forEach(dir => {
    const fullPath = path.join(BUILD_DIR, dir);
    if (!fs.existsSync(fullPath)) {
        fs.mkdirSync(fullPath, { recursive: true });
        console.log(`  ✓ ${dir}`);
    }
});

console.log('✅ Directory structure created');

// Step 3: Create README in build directory
console.log('\n📝 Step 3: Creating build directory README...');

const readme = `# BET.Merouani Manager - Build Directory

This directory contains the portable application build.

**DO NOT modify files in this directory manually.**

## Directory Structure

\`\`\`
c:\\project-manager-build/
├── runtime/              # Portable runtimes
│   ├── nodejs/          # Portable Node.js
│   └── mongodb/         # Portable MongoDB
│       ├── bin/         # MongoDB executables
│       └── data/        # Database files
├── app/                 # Application files
│   ├── backend/         # Backend Node.js app
│   ├── frontend/        # Built React app
│   └── frontend-server/ # Static file server
├── launchers/           # Launcher scripts (.bat files)
├── installer/           # Installer files
│   ├── scripts/         # NSIS scripts
│   └── resources/       # Icons, images
├── output/              # Final installers
│   ├── server-installer/
│   └── client-installer/
└── temp/                # Temporary build files

\`\`\`

## Build Progress

Check build progress:
\`\`\`bash
cd c:\\project-manager
node scripts/build-manager.js status
\`\`\`

Resume build after interruption:
\`\`\`bash
node scripts/build-manager.js resume
\`\`\`

## Source Code

Original source code: \`c:\\project-manager\`

This build directory is separate and does not modify the original source.
`;

fs.writeFileSync(path.join(BUILD_DIR, 'README.md'), readme);
console.log('✅ README.md created');

// Create build info file
const buildInfo = {
    buildDirectory: BUILD_DIR,
    sourceDirectory: 'c:\\project-manager',
    createdAt: new Date().toISOString(),
    version: '1.0.0',
    buildType: 'portable-installer'
};

fs.writeFileSync(
    path.join(BUILD_DIR, 'build-info.json'),
    JSON.stringify(buildInfo, null, 2)
);

console.log('\n✅ Phase 1 Setup Complete!\n');
console.log('Build directory ready at:', BUILD_DIR);
console.log('\nNext: Run download-runtimes.js to download Node.js and MongoDB');
