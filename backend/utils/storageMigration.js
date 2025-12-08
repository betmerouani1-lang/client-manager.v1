const fs = require('fs').promises;
const path = require('path');
const { STORAGE_DIR } = require('../config/storage');

/**
 * Migrate files from one storage location to another
 */
const verifyFileIntegrity = async (sourcePath, targetPath) => {
    const sourceStats = await fs.stat(sourcePath);
    const targetStats = await fs.stat(targetPath);
    const sourceHash = await calculateFileHash(sourcePath);
    const targetHash = await calculateFileHash(targetPath);
    
    return {
        sizeMatch: sourceStats.size === targetStats.size,
        hashMatch: sourceHash === targetHash
    };
};

const calculateFileHash = async (filePath) => {
    const crypto = require('crypto');
    const fs = require('fs');
    return new Promise((resolve, reject) => {
        const hash = crypto.createHash('sha256');
        const stream = fs.createReadStream(filePath);
        stream.on('error', err => reject(err));
        stream.on('data', chunk => hash.update(chunk));
        stream.on('end', () => resolve(hash.digest('hex')));
    });
};

async function migrateFiles(sourcePath, targetPath) {
    const results = {
        total: 0,
        success: 0,
        failed: 0,
        errors: [],
        verificationResults: []
    };

    try {
        // Create target directory if it doesn't exist
        await fs.mkdir(targetPath, { recursive: true });

        // Check if source directory exists
        try {
            await fs.access(sourcePath);
        } catch (err) {
            // Source directory doesn't exist, nothing to migrate
            console.log('Source directory does not exist, nothing to migrate');
            return results;
        }

        // Get all client folders
        let clientFolders;
        try {
            clientFolders = await fs.readdir(sourcePath);
        } catch (err) {
            // Can't read source directory, nothing to migrate
            console.log('Cannot read source directory:', err.message);
            return results;
        }
        
        for (const clientFolder of clientFolders) {
            const sourceClientPath = path.join(sourcePath, clientFolder);
            const targetClientPath = path.join(targetPath, clientFolder);

            // Skip if not a directory
            let stats;
            try {
                stats = await fs.stat(sourceClientPath);
            } catch (err) {
                continue; // Skip if can't stat
            }
            if (!stats.isDirectory()) continue;

            try {
                // Create client folder in target
                await fs.mkdir(targetClientPath, { recursive: true });

                // Get all files in client folder
                const files = await fs.readdir(sourceClientPath);
                
                for (const file of files) {
                    results.total++;
                    const sourceFilePath = path.join(sourceClientPath, file);
                    const targetFilePath = path.join(targetClientPath, file);

                    try {
                        // Copy file
                        await fs.copyFile(sourceFilePath, targetFilePath);
                        
                        // Verify copy was successful
                        const sourceStats = await fs.stat(sourceFilePath);
                        const targetStats = await fs.stat(targetFilePath);
                        
                        if (sourceStats.size === targetStats.size) {
                            results.success++;
                        } else {
                            throw new Error('File size mismatch after copy');
                        }
                    } catch (err) {
                        results.failed++;
                        results.errors.push({
                            file: sourceFilePath,
                            error: err.message
                        });
                    }
                }
            } catch (err) {
                results.errors.push({
                    folder: sourceClientPath,
                    error: err.message
                });
            }
        }
    } catch (err) {
        throw new Error(`Migration failed: ${err.message}`);
    }

    return results;
}

/**
 * Clean up source directory after successful migration
 */
async function cleanupSourceDirectory(sourcePath) {
    const results = {
        foldersRemoved: 0,
        filesRemoved: 0,
        errors: []
    };

    try {
        const clientFolders = await fs.readdir(sourcePath);
        
        for (const clientFolder of clientFolders) {
            const clientPath = path.join(sourcePath, clientFolder);
            
            try {
                const stats = await fs.stat(clientPath);
                if (!stats.isDirectory()) continue;

                // Remove all files in the folder
                const files = await fs.readdir(clientPath);
                for (const file of files) {
                    try {
                        await fs.unlink(path.join(clientPath, file));
                        results.filesRemoved++;
                    } catch (err) {
                        results.errors.push({
                            file: path.join(clientPath, file),
                            error: err.message
                        });
                    }
                }

                // Remove the empty folder
                await fs.rmdir(clientPath);
                results.foldersRemoved++;
            } catch (err) {
                results.errors.push({
                    folder: clientPath,
                    error: err.message
                });
            }
        }
    } catch (err) {
        throw new Error(`Cleanup failed: ${err.message}`);
    }

    return results;
}

module.exports = {
    migrateFiles,
    cleanupSourceDirectory
};