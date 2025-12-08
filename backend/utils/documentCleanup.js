const fs = require('fs').promises;
const path = require('path');
const { STORAGE_DIR } = require('../config/storage');

/**
 * Cleanup client's document folder when client is deleted
 * @param {string} clientId - The ID of the client
 * @param {string} firstName - Client's first name
 * @param {string} lastName - Client's last name
 */
async function cleanupClientDocuments(clientId, firstName, lastName) {
  try {
    const safeFirstName = String(firstName).replace(/[^a-zA-Z0-9_-]/g, '_');
    const safeLastName = String(lastName).replace(/[^a-zA-Z0-9_-]/g, '_');
    const safeId = String(clientId).replace(/[^a-zA-Z0-9_-]/g, '');
    
    const clientFolder = path.join(STORAGE_DIR, `${safeFirstName}_${safeLastName}_${safeId}`);
    
    // Check if folder exists
    try {
      await fs.access(clientFolder);
    } catch (err) {
      // Folder doesn't exist, nothing to clean
      return;
    }

    // Remove the folder and all its contents
    await fs.rm(clientFolder, { recursive: true, force: true });
    console.log(`Cleaned up documents folder for client: ${firstName} ${lastName}`);
  } catch (err) {
    console.error(`Error cleaning up documents for client ${clientId}:`, err);
  }
}

module.exports = { cleanupClientDocuments };