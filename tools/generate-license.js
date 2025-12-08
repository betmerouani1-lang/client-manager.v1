#!/usr/bin/env node
/**
 * License Key Generator Tool
 * 
 * Usage:
 *   node generate-license.js --machine-id "BM-XXXX-XXXX-XXXX"
 *   node generate-license.js --dongle
 * 
 * This tool is for YOU (the developer) to generate license keys for customers.
 */

const crypto = require('crypto');

// IMPORTANT: This must match the secret in backend/utils/license.js
const LICENSE_SECRET = 'BETMerouani2024SecretKey!@#';

function generateLicenseKey(machineId, isDongle = false) {
    const prefix = isDongle ? 'DGLE' : 'MACH';
    const data = isDongle ? 'DONGLE-LICENSE' : machineId;

    const hash = crypto.createHash('sha256')
        .update(data + LICENSE_SECRET + 'LICENSE-KEY')
        .digest('hex')
        .substring(0, 12)
        .toUpperCase();

    return `${prefix}-${hash.substring(0, 4)}-${hash.substring(4, 8)}-${hash.substring(8, 12)}`;
}

// Parse command line arguments
const args = process.argv.slice(2);

if (args.length === 0) {
    console.log(`
╔══════════════════════════════════════════════════════════════╗
║           BET.Merouani License Key Generator                  ║
╚══════════════════════════════════════════════════════════════╝

Usage:
  node generate-license.js --machine-id "BM-XXXX-XXXX-XXXX"
  node generate-license.js --dongle

Examples:
  node generate-license.js --machine-id "BM-7K4P-X9QR-2NVL"
  node generate-license.js --dongle

The --dongle option creates a key that works on ANY computer
when the USB drive with license.key file is plugged in.
`);
    process.exit(0);
}

if (args[0] === '--dongle') {
    const key = generateLicenseKey(null, true);
    console.log(`
╔══════════════════════════════════════════════════════════════╗
║                    USB DONGLE LICENSE                         ║
╚══════════════════════════════════════════════════════════════╝

License Key: ${key}

Instructions:
1. Create a folder on USB drive: BETLicense/
2. Create a file inside: license.key
3. Put this key inside the file: ${key}

USB Structure:
  USB Drive (any letter)
  └── BETLicense/
       └── license.key  ← Contains: ${key}

This key will work on ANY computer when USB is plugged in!
`);
} else if (args[0] === '--machine-id' && args[1]) {
    const machineId = args[1].toUpperCase();

    if (!machineId.startsWith('BM-')) {
        console.error('Error: Machine ID must start with "BM-"');
        process.exit(1);
    }

    const key = generateLicenseKey(machineId, false);
    console.log(`
╔══════════════════════════════════════════════════════════════╗
║                  MACHINE-LOCKED LICENSE                       ║
╚══════════════════════════════════════════════════════════════╝

Machine ID:  ${machineId}
License Key: ${key}

This key ONLY works on the computer with Machine ID: ${machineId}
`);
} else {
    console.error('Invalid arguments. Use --help for usage information.');
    process.exit(1);
}
