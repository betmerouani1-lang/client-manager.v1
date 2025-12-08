#!/usr/bin/env node

/**
 * Phase 6: Build NSIS Installer
 * Compiles the installer using NSIS
 */

const fs = require('fs');
const path = require('path');
const { execSync } = require('child_process');
const https = require('https');

const BUILD_DIR = 'c:\\project-manager-build';
const SOURCE_DIR = 'c:\\project-manager';
const INSTALLER_DIR = path.join(BUILD_DIR, 'installer');
const RESOURCES_DIR = path.join(INSTALLER_DIR, 'resources');
const OUTPUT_DIR = path.join(BUILD_DIR, 'output');
const TEMP_DIR = path.join(BUILD_DIR, 'temp');

// NSIS Portable Download URL
const NSIS_URL = 'https://sourceforge.net/projects/nsis/files/NSIS%203/3.09/nsis-3.09.zip/download';

console.log('🚀 Starting Phase 6: Build NSIS Installer\n');

// Step 1: Prepare Installer Files
console.log('📁 Step 1: Preparing installer files...');

if (!fs.existsSync(RESOURCES_DIR)) {
    fs.mkdirSync(RESOURCES_DIR, { recursive: true });
}
if (!fs.existsSync(OUTPUT_DIR)) {
    fs.mkdirSync(OUTPUT_DIR, { recursive: true });
}

// Copy NSIS script
fs.copyFileSync(
    path.join(SOURCE_DIR, 'installer', 'install.nsi'),
    path.join(INSTALLER_DIR, 'install.nsi')
);

// Copy Icon
const iconSource = path.join(SOURCE_DIR, 'frontend', 'public', 'icon.ico');
if (fs.existsSync(iconSource)) {
    fs.copyFileSync(iconSource, path.join(RESOURCES_DIR, 'icon.ico'));
} else {
    console.warn('⚠️  Warning: Icon not found at', iconSource);
    // Create dummy icon if needed? No, NSIS needs a valid ICO.
}

// Create License
const licenseContent = `
BET.Merouani Manager
Copyright (c) 2025 BET.Merouani

End User License Agreement

1. Grant of License
This application is licensed, not sold.

2. Installation
You may install this application on multiple computers within your organization.

3. Disclaimer
THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND.
`;
fs.writeFileSync(path.join(RESOURCES_DIR, 'license.txt'), licenseContent);

console.log('   ✅ Installer files ready');

// Step 2: Check/Download NSIS
console.log('\n🔍 Step 2: Checking for NSIS compiler...');

let makensisPath = 'makensis'; // Default system path

try {
    execSync('makensis /VERSION', { stdio: 'ignore' });
    console.log('   ✅ Found system NSIS');
} catch (e) {
    console.log('   ⚠️  System NSIS not found. Checking for portable version...');

    const portableNsisPath = path.join(BUILD_DIR, 'runtime', 'nsis', 'nsis-3.09', 'makensis.exe');

    if (fs.existsSync(portableNsisPath)) {
        console.log('   ✅ Found portable NSIS');
        makensisPath = `"${portableNsisPath}"`;
    } else {
        console.log('   ⬇️  Downloading Portable NSIS (~10MB)...');

        // Download NSIS
        const nsisZip = path.join(TEMP_DIR, 'nsis.zip');

        // Helper to download (reused from phase 2 logic)
        // We'll use a simple synchronous-like download for simplicity in this script
        // or just fail and ask user to install it? 
        // Let's try to download it.

        try {
            execSync(`curl -L -o "${nsisZip}" "${NSIS_URL}"`, { stdio: 'inherit' });

            console.log('   📦 Extracting NSIS...');
            const nsisDest = path.join(BUILD_DIR, 'runtime', 'nsis');
            execSync(`powershell -command "Expand-Archive -Path '${nsisZip}' -DestinationPath '${nsisDest}' -Force"`, { stdio: 'inherit' });

            makensisPath = `"${path.join(nsisDest, 'nsis-3.09', 'makensis.exe')}"`;
            console.log('   ✅ NSIS installed to runtime');

        } catch (downloadError) {
            console.error('   ❌ Failed to download NSIS:', downloadError.message);
            console.error('   Please install NSIS manually or check internet connection.');
            process.exit(1);
        }
    }
}

// Step 3: Compile Installer
console.log('\n🔨 Step 3: Compiling Installer...');
console.log('   This may take a minute...');

try {

    const nsiScript = path.join(INSTALLER_DIR, 'install.nsi');
    const logFile = path.join(OUTPUT_DIR, `nsis-build-${Date.now()}.log`);
    try {
        execSync(`${makensisPath} "${nsiScript}" > "${logFile}" 2>&1`, {
            stdio: 'inherit',
            cwd: INSTALLER_DIR,
            shell: true
        });
        console.log('\n✅ Installer built successfully!');
        console.log('📍 Location:', path.join(OUTPUT_DIR, 'BET-Merouani-Manager-Setup.exe'));
    } catch (error) {
        console.error('\n❌ Compilation failed. See nsis-build.log for details.');
        process.exit(1);
    }

} catch (error) {
    console.error('\n❌ Build failed:', error.message);
    process.exit(1);
}

console.log('\n✅ Phase 6 Complete!\n');
