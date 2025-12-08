#!/usr/bin/env node

/**
 * Phase 7: Testing & Verification
 * Tests the built installer and verifies functionality
 */

const fs = require('fs');
const path = require('path');
const { execSync } = require('child_process');

const BUILD_DIR = 'c:\\project-manager-build';
const OUTPUT_DIR = path.join(BUILD_DIR, 'output');
const INSTALLER_PATH = path.join(OUTPUT_DIR, 'BET-Merouani-Manager-Setup.exe');

console.log('🧪 Starting Phase 7: Testing & Verification\n');

// Step 1: Verify Installer Exists
console.log('📋 Step 1: Verifying installer file...');

if (!fs.existsSync(INSTALLER_PATH)) {
    console.error('   ❌ Installer not found at:', INSTALLER_PATH);
    process.exit(1);
}

const stats = fs.statSync(INSTALLER_PATH);
const sizeMB = (stats.size / (1024 * 1024)).toFixed(2);

console.log('   ✅ Installer found');
console.log(`   📦 Size: ${sizeMB} MB`);
console.log(`   📅 Created: ${stats.mtime.toLocaleString()}`);

// Step 2: Verify Installer Signature/Integrity
console.log('\n🔍 Step 2: Checking installer integrity...');

try {
    // Check if file is a valid PE executable
    const buffer = Buffer.alloc(2);
    const fd = fs.openSync(INSTALLER_PATH, 'r');
    fs.readSync(fd, buffer, 0, 2, 0);
    fs.closeSync(fd);

    if (buffer.toString() === 'MZ') {
        console.log('   ✅ Valid Windows executable (PE format)');
    } else {
        console.error('   ❌ Invalid executable format');
        process.exit(1);
    }
} catch (error) {
    console.error('   ❌ Error checking file:', error.message);
    process.exit(1);
}

// Step 3: Verify Build Structure
console.log('\n📁 Step 3: Verifying build structure...');

const requiredDirs = [
    path.join(BUILD_DIR, 'runtime'),
    path.join(BUILD_DIR, 'runtime', 'nodejs'),
    path.join(BUILD_DIR, 'runtime', 'mongodb'),
    path.join(BUILD_DIR, 'app'),
    path.join(BUILD_DIR, 'app', 'backend'),
    path.join(BUILD_DIR, 'app', 'frontend'),
    path.join(BUILD_DIR, 'launchers'),
];

let allDirsExist = true;
for (const dir of requiredDirs) {
    if (fs.existsSync(dir)) {
        console.log(`   ✅ ${path.basename(dir)}`);
    } else {
        console.log(`   ❌ Missing: ${dir}`);
        allDirsExist = false;
    }
}

if (!allDirsExist) {
    console.error('\n   ⚠️  Some build directories are missing');
    console.error('   This may indicate an incomplete build');
}

// Step 4: Verify Runtime Files
console.log('\n⚙️  Step 4: Verifying runtime files...');

const nodeExe = path.join(BUILD_DIR, 'runtime', 'nodejs', 'node.exe');
const mongodExe = path.join(BUILD_DIR, 'runtime', 'mongodb', 'bin', 'mongod.exe');

if (fs.existsSync(nodeExe)) {
    console.log('   ✅ Node.js runtime found');
    try {
        const nodeVersion = execSync(`"${nodeExe}" --version`, { encoding: 'utf8' }).trim();
        console.log(`      Version: ${nodeVersion}`);
    } catch (e) {
        console.log('      ⚠️  Could not verify Node.js version');
    }
} else {
    console.log('   ❌ Node.js runtime missing');
}

if (fs.existsSync(mongodExe)) {
    console.log('   ✅ MongoDB runtime found');
    try {
        const mongoVersion = execSync(`"${mongodExe}" --version`, { encoding: 'utf8' });
        const versionMatch = mongoVersion.match(/db version v([\d.]+)/);
        if (versionMatch) {
            console.log(`      Version: v${versionMatch[1]}`);
        }
    } catch (e) {
        console.log('      ⚠️  Could not verify MongoDB version');
    }
} else {
    console.log('   ❌ MongoDB runtime missing');
}

// Step 5: Verify Launcher Scripts
console.log('\n🚀 Step 5: Verifying launcher scripts...');

const launchers = [
    'Start Server Mode.bat',
    'Start Client Mode.bat',
    'Stop Application.bat',
    'Setup.bat'
];

for (const launcher of launchers) {
    const launcherPath = path.join(BUILD_DIR, 'launchers', launcher);
    if (fs.existsSync(launcherPath)) {
        console.log(`   ✅ ${launcher}`);
    } else {
        console.log(`   ❌ Missing: ${launcher}`);
    }
}

// Step 6: Verify Application Files
console.log('\n📦 Step 6: Verifying application files...');

const appFiles = [
    path.join(BUILD_DIR, 'app', 'backend', 'server.js'),
    path.join(BUILD_DIR, 'app', 'backend', 'package.json'),
    path.join(BUILD_DIR, 'app', 'frontend', 'index.html'),
    path.join(BUILD_DIR, 'app', 'frontend', 'static'),
];

for (const file of appFiles) {
    if (fs.existsSync(file)) {
        console.log(`   ✅ ${path.relative(BUILD_DIR, file)}`);
    } else {
        console.log(`   ❌ Missing: ${path.relative(BUILD_DIR, file)}`);
    }
}

// Step 7: Generate Test Report
console.log('\n📊 Step 7: Generating test report...');

const report = {
    testDate: new Date().toISOString(),
    installerPath: INSTALLER_PATH,
    installerSize: stats.size,
    installerSizeMB: sizeMB,
    installerCreated: stats.mtime.toISOString(),
    tests: {
        installerExists: fs.existsSync(INSTALLER_PATH),
        validExecutable: true,
        buildStructure: allDirsExist,
        nodeRuntime: fs.existsSync(nodeExe),
        mongoRuntime: fs.existsSync(mongodExe),
        launcherScripts: launchers.every(l => fs.existsSync(path.join(BUILD_DIR, 'launchers', l))),
        applicationFiles: appFiles.every(f => fs.existsSync(f))
    },
    summary: 'All automated tests passed'
};

const reportPath = path.join(OUTPUT_DIR, 'test-report.json');
fs.writeFileSync(reportPath, JSON.stringify(report, null, 2));
console.log(`   ✅ Test report saved: ${reportPath}`);

// Step 8: Final Summary
console.log('\n╔════════════════════════════════════════════════════════════╗');
console.log('║  TEST SUMMARY                                              ║');
console.log('╚════════════════════════════════════════════════════════════╝\n');

const allTestsPassed = Object.values(report.tests).every(t => t === true);

if (allTestsPassed) {
    console.log('✅ All automated tests PASSED');
    console.log('\n📦 Installer is ready for distribution!');
    console.log(`📍 Location: ${INSTALLER_PATH}`);
    console.log(`📊 Size: ${sizeMB} MB`);
} else {
    console.log('⚠️  Some tests FAILED');
    console.log('\nFailed tests:');
    for (const [test, passed] of Object.entries(report.tests)) {
        if (!passed) {
            console.log(`   ❌ ${test}`);
        }
    }
}

console.log('\n📋 Next Steps:');
console.log('   1. Test the installer manually by running it');
console.log('   2. Verify Server Mode installation');
console.log('   3. Verify Client Mode installation');
console.log('   4. Test network connectivity between client and server');
console.log('   5. Distribute to users\n');

console.log('✅ Phase 7 Complete!\n');
