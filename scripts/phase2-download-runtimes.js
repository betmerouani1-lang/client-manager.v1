#!/usr/bin/env node

/**
 * Phase 2: Download Portable Runtimes
 * Downloads Node.js and MongoDB portable versions
 */

const https = require('https');
const fs = require('fs');
const path = require('path');
const { execSync } = require('child_process');

const BUILD_DIR = 'c:\\project-manager-build';
const TEMP_DIR = path.join(BUILD_DIR, 'temp');

// Download URLs (latest LTS versions)
const NODEJS_URL = 'https://nodejs.org/dist/v20.11.0/node-v20.11.0-win-x64.zip';
const MONGODB_URL = 'https://fastdl.mongodb.org/windows/mongodb-windows-x86_64-7.0.5.zip';

console.log('🚀 Starting Phase 2: Download Portable Runtimes\n');

/**
 * Download file with progress
 */
function downloadFile(url, dest) {
    return new Promise((resolve, reject) => {
        const file = fs.createWriteStream(dest);
        let downloadedBytes = 0;

        console.log(`📥 Downloading: ${path.basename(dest)}`);
        console.log(`   URL: ${url}`);

        https.get(url, (response) => {
            // Handle redirects
            if (response.statusCode === 302 || response.statusCode === 301) {
                console.log('   Following redirect...');
                return downloadFile(response.headers.location, dest).then(resolve).catch(reject);
            }

            const totalBytes = parseInt(response.headers['content-length'], 10);
            const totalMB = (totalBytes / 1024 / 1024).toFixed(2);

            response.on('data', (chunk) => {
                downloadedBytes += chunk.length;
                const downloadedMB = (downloadedBytes / 1024 / 1024).toFixed(2);
                const percent = ((downloadedBytes / totalBytes) * 100).toFixed(1);
                process.stdout.write(`\r   Progress: ${downloadedMB}MB / ${totalMB}MB (${percent}%)`);
            });

            response.pipe(file);

            file.on('finish', () => {
                file.close();
                console.log('\n   ✅ Download complete\n');
                resolve();
            });
        }).on('error', (err) => {
            fs.unlink(dest, () => { });
            reject(err);
        });
    });
}

/**
 * Extract ZIP file using PowerShell
 */
function extractZip(zipPath, destPath) {
    console.log(`📦 Extracting: ${path.basename(zipPath)}`);
    console.log(`   To: ${destPath}`);

    try {
        // Use PowerShell to extract (built into Windows)
        const command = `powershell -command "Expand-Archive -Path '${zipPath}' -DestinationPath '${destPath}' -Force"`;
        execSync(command, { stdio: 'inherit' });
        console.log('   ✅ Extraction complete\n');
    } catch (error) {
        console.error('   ❌ Extraction failed:', error.message);
        throw error;
    }
}

/**
 * Main download and extract process
 */
async function main() {
    try {
        // Step 1: Download Node.js
        if (fs.existsSync(path.join(BUILD_DIR, 'runtime', 'nodejs', 'node.exe'))) {
            console.log('Step 1: Node.js already installed, skipping.\n');
        } else {
            console.log('Step 1: Downloading Node.js Portable\n');
            const nodejsZip = path.join(TEMP_DIR, 'nodejs.zip');
            if (!fs.existsSync(nodejsZip)) {
                await downloadFile(NODEJS_URL, nodejsZip);
            }

            console.log('Step 3: Extracting Node.js\n');
            const nodejsExtractPath = path.join(TEMP_DIR, 'nodejs-extracted');
            extractZip(nodejsZip, nodejsExtractPath);

            const nodejsSource = path.join(nodejsExtractPath, 'node-v20.11.0-win-x64');
            const nodejsDest = path.join(BUILD_DIR, 'runtime', 'nodejs');

            console.log('   Moving to runtime directory...');
            if (fs.existsSync(nodejsDest)) {
                fs.rmSync(nodejsDest, { recursive: true, force: true });
            }
            fs.renameSync(nodejsSource, nodejsDest);
            console.log('   ✅ Node.js ready\n');
        }

        // Step 2: Download MongoDB
        console.log('Step 2: Downloading MongoDB Portable\n');
        const mongodbZip = path.join(TEMP_DIR, 'mongodb.zip');
        if (!fs.existsSync(mongodbZip)) {
            await downloadFile(MONGODB_URL, mongodbZip);
        } else {
            console.log('   MongoDB zip already exists, skipping download.\n');
        }

        // Step 4: Extract MongoDB
        console.log('Step 4: Extracting MongoDB\n');
        const mongodbExtractPath = path.join(TEMP_DIR, 'mongodb-extracted');
        // Clean previous extraction
        if (fs.existsSync(mongodbExtractPath)) {
            fs.rmSync(mongodbExtractPath, { recursive: true, force: true });
        }
        extractZip(mongodbZip, mongodbExtractPath);

        // DEBUG: List extracted files to find the correct folder name
        console.log('   Listing extracted files:');
        const extractedFiles = fs.readdirSync(mongodbExtractPath);
        console.log('   Found:', extractedFiles);

        // Find the folder that starts with 'mongodb-'
        const mongoDirName = extractedFiles.find(f => f.startsWith('mongodb-'));
        if (!mongoDirName) {
            throw new Error('Could not find mongodb folder in extracted files');
        }

        // Move to final location
        const mongodbSource = path.join(mongodbExtractPath, mongoDirName, 'bin');
        const mongodbDest = path.join(BUILD_DIR, 'runtime', 'mongodb', 'bin');

        console.log(`   Moving from ${mongodbSource} to ${mongodbDest}...`);

        if (fs.existsSync(mongodbDest)) {
            fs.rmSync(mongodbDest, { recursive: true, force: true });
        }
        fs.mkdirSync(path.dirname(mongodbDest), { recursive: true });

        // Ensure parent dir exists
        if (!fs.existsSync(path.dirname(mongodbDest))) {
            fs.mkdirSync(path.dirname(mongodbDest), { recursive: true });
        }

        fs.renameSync(mongodbSource, mongodbDest);
        console.log('   ✅ MongoDB ready\n');

        // Step 5: Verify installations
        console.log('Step 5: Verifying Runtimes\n');

        const nodeExe = path.join(BUILD_DIR, 'runtime', 'nodejs', 'node.exe');
        const mongodExe = path.join(BUILD_DIR, 'runtime', 'mongodb', 'bin', 'mongod.exe');

        if (!fs.existsSync(nodeExe)) {
            throw new Error('Node.js executable not found!');
        }
        console.log('   ✅ Node.js verified:', nodeExe);

        // Test Node.js version
        const nodeVersion = execSync(`"${nodeExe}" --version`, { encoding: 'utf8' }).trim();
        console.log('      Version:', nodeVersion);

        if (!fs.existsSync(mongodExe)) {
            throw new Error('MongoDB executable not found!');
        }
        console.log('   ✅ Cleanup complete');

        console.log('\n✅ Phase 2 Complete!\n');
        console.log('Runtimes installed:');
        console.log('  - Node.js:', nodeVersion);
        console.log('  - MongoDB: 7.0.5');
        console.log('\nNext: Run phase3-prepare-backend.js');

    } catch (error) {
        console.error('\n❌ Error:', error.message);
        console.error('\nYou can resume by running this script again.');
        process.exit(1);
    }
}

main();
