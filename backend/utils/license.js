// backend/utils/license.js
/**
 * Licensing System Utilities
 * Supports: 30-day trial, Machine ID activation, USB dongle
 */

const crypto = require('crypto');
const os = require('os');
const fs = require('fs');
const path = require('path');
const { execSync } = require('child_process');

// Secret key for encryption (change this for your builds!)
const LICENSE_SECRET = 'BETMerouani2024SecretKey!@#';

// License data storage location
const LICENSE_DIR = process.env.APPDATA
    ? path.join(process.env.APPDATA, 'BETMerouani')
    : path.join(os.homedir(), '.betmerouani');

const LICENSE_FILE = path.join(LICENSE_DIR, '.license');
const TRIAL_FILE = path.join(LICENSE_DIR, '.trial');

// Ensure license directory exists
function ensureLicenseDir() {
    if (!fs.existsSync(LICENSE_DIR)) {
        fs.mkdirSync(LICENSE_DIR, { recursive: true });
    }
}

/**
 * Generate unique Machine ID from hardware
 */
/**
 * Generate unique Machine ID from hardware
 * Strategy:
 * 1. Check for saved ID in %APPDATA% (Persistence)
 * 2. Try Disk Serial (Best hardware bind)
 * 3. Try MAC Address (Good hardware bind)
 * 4. Fallback to Hostname + Random (Software bind)
 */
function getMachineId() {
    try {
        // 1. Check for saved ID first (Persistence)
        const savedIdFile = path.join(LICENSE_DIR, '.machine-id');
        if (fs.existsSync(savedIdFile)) {
            try {
                const savedId = fs.readFileSync(savedIdFile, 'utf8').trim();
                // Validate format BM-XXXX-XXXX-XXXX
                if (/^BM-[A-Z0-9]{4}-[A-Z0-9]{4}-[A-Z0-9]{4}$/.test(savedId)) {
                    return savedId;
                }
            } catch (e) {
                // Ignore read error, generate new
            }
        }

        const parts = [];
        let hardwareFound = false;

        // 2. CPU info (usually available)
        const cpus = os.cpus();
        if (cpus.length > 0) {
            parts.push(cpus[0].model.replace(/\s+/g, ''));
        }

        // 3. Try to get disk serial (Windows)
        try {
            const diskInfo = execSync('wmic diskdrive get serialnumber', { encoding: 'utf8' });
            const serial = diskInfo.split('\n').find(line => line.trim() && !line.includes('SerialNumber'));
            if (serial) {
                parts.push(serial.trim());
                hardwareFound = true;
            }
        } catch (e) {
            // wmic failed, continue to MAC
        }

        // 4. MAC Address (Reliable fallback)
        if (!hardwareFound) {
            try {
                const interfaces = os.networkInterfaces();
                for (const name of Object.keys(interfaces)) {
                    for (const iface of interfaces[name]) {
                        if (!iface.internal && iface.mac !== '00:00:00:00:00:00') {
                            parts.push(iface.mac.replace(/:/g, ''));
                            hardwareFound = true;
                            break; // Use first valid MAC
                        }
                    }
                    if (hardwareFound) break;
                }
            } catch (e) {
                // MAC failed
            }
        }

        // 5. Hostname (Software fallback)
        parts.push(os.hostname());

        // 6. If absolutely no hardware info found, add random salt
        if (!hardwareFound) {
            parts.push(crypto.randomBytes(8).toString('hex'));
        }

        // Create hash
        const hash = crypto.createHash('sha256')
            .update(parts.join('-') + LICENSE_SECRET)
            .digest('hex')
            .substring(0, 16)
            .toUpperCase();

        const machineId = `BM-${hash.substring(0, 4)}-${hash.substring(4, 8)}-${hash.substring(8, 12)}`;

        // Save for persistence
        try {
            ensureLicenseDir();
            fs.writeFileSync(savedIdFile, machineId);
        } catch (e) {
            console.error('Failed to save Machine ID:', e);
        }

        return machineId;

    } catch (error) {
        console.error('Critical Error generating Machine ID:', error);
        // Absolute fail-safe: Random UUID
        const fallbackHash = crypto.randomBytes(8).toString('hex').toUpperCase();
        return `BM-${fallbackHash.substring(0, 4)}-${fallbackHash.substring(4, 8)}-${fallbackHash.substring(8, 12)}`;
    }
}

/**
 * Generate license key for a machine ID (for admin use only)
 */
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

/**
 * Validate a license key against machine ID
 */
function validateLicenseKey(key, machineId) {
    if (!key || typeof key !== 'string') return { valid: false, reason: 'No key provided' };

    key = key.toUpperCase().trim();

    // Check if it's a dongle key
    if (key.startsWith('DGLE-')) {
        const expectedDongleKey = generateLicenseKey(null, true);
        if (key === expectedDongleKey) {
            return { valid: true, type: 'dongle' };
        }
        return { valid: false, reason: 'Invalid dongle key' };
    }

    // Check if it's a machine key
    if (key.startsWith('MACH-')) {
        const expectedMachineKey = generateLicenseKey(machineId, false);
        if (key === expectedMachineKey) {
            return { valid: true, type: 'machine' };
        }
        return { valid: false, reason: 'Key does not match this machine' };
    }

    return { valid: false, reason: 'Invalid key format' };
}

/**
 * Check for USB dongle license
 */
function checkUsbDongle() {
    try {
        // Windows drive letters
        const driveLetters = 'DEFGHIJKLMNOPQRSTUVWXYZ'.split('');

        for (const letter of driveLetters) {
            const donglePath = path.join(`${letter}:`, 'BETLicense', 'license.key');

            try {
                if (fs.existsSync(donglePath)) {
                    const key = fs.readFileSync(donglePath, 'utf8').trim();
                    const validation = validateLicenseKey(key, null);

                    if (validation.valid && validation.type === 'dongle') {
                        return { found: true, driveLetter: letter, valid: true };
                    }
                }
            } catch (e) {
                // Drive not accessible, continue
            }
        }

        return { found: false };
    } catch (error) {
        console.error('Error checking USB dongle:', error);
        return { found: false, error: error.message };
    }
}

/**
 * Encrypt data for storage
 */
function encryptData(data) {
    const iv = crypto.randomBytes(16);
    const key = crypto.scryptSync(LICENSE_SECRET, 'salt', 32);
    const cipher = crypto.createCipheriv('aes-256-cbc', key, iv);
    let encrypted = cipher.update(JSON.stringify(data), 'utf8', 'hex');
    encrypted += cipher.final('hex');
    return iv.toString('hex') + ':' + encrypted;
}

/**
 * Decrypt stored data
 */
function decryptData(encrypted) {
    try {
        const [ivHex, data] = encrypted.split(':');
        const iv = Buffer.from(ivHex, 'hex');
        const key = crypto.scryptSync(LICENSE_SECRET, 'salt', 32);
        const decipher = crypto.createDecipheriv('aes-256-cbc', key, iv);
        let decrypted = decipher.update(data, 'hex', 'utf8');
        decrypted += decipher.final('utf8');
        return JSON.parse(decrypted);
    } catch (error) {
        return null;
    }
}

/**
 * Initialize or get trial status
 */
function getTrialStatus() {
    ensureLicenseDir();

    try {
        if (fs.existsSync(TRIAL_FILE)) {
            const encrypted = fs.readFileSync(TRIAL_FILE, 'utf8');
            const data = decryptData(encrypted);

            if (!data) {
                return { valid: false, expired: true, reason: 'Corrupted trial data' };
            }

            const now = new Date();
            const lastSeen = new Date(data.lastSeen);
            const installDate = new Date(data.installDate);

            // Anti-cheat: Check if clock was set backward
            if (now < lastSeen) {
                // Update to mark as tampered
                data.tampered = true;
                fs.writeFileSync(TRIAL_FILE, encryptData(data));
                return { valid: false, expired: true, reason: 'Trial invalidated - time manipulation detected' };
            }

            // Check if already marked as tampered
            if (data.tampered) {
                return { valid: false, expired: true, reason: 'Trial invalidated' };
            }

            // Calculate days remaining
            const trialDays = 30;
            const daysPassed = Math.floor((now - installDate) / (1000 * 60 * 60 * 24));
            const daysRemaining = trialDays - daysPassed;

            // Update last seen
            data.lastSeen = now.toISOString();
            fs.writeFileSync(TRIAL_FILE, encryptData(data));

            if (daysRemaining <= 0) {
                return { valid: false, expired: true, daysRemaining: 0 };
            }

            return { valid: true, expired: false, daysRemaining, installDate: installDate.toISOString() };
        } else {
            // First launch - start trial
            const now = new Date();
            const data = {
                installDate: now.toISOString(),
                lastSeen: now.toISOString(),
                tampered: false
            };
            fs.writeFileSync(TRIAL_FILE, encryptData(data));
            return { valid: true, expired: false, daysRemaining: 30, installDate: now.toISOString(), isNew: true };
        }
    } catch (error) {
        console.error('Error checking trial:', error);
        return { valid: false, expired: true, reason: 'Error reading trial data' };
    }
}

/**
 * Save activated license
 */
function saveLicense(key, type) {
    ensureLicenseDir();

    const data = {
        key,
        type,
        activatedAt: new Date().toISOString(),
        machineId: getMachineId()
    };

    fs.writeFileSync(LICENSE_FILE, encryptData(data));
    return true;
}

/**
 * Get saved license
 */
function getSavedLicense() {
    try {
        if (fs.existsSync(LICENSE_FILE)) {
            const encrypted = fs.readFileSync(LICENSE_FILE, 'utf8');
            return decryptData(encrypted);
        }
    } catch (error) {
        console.error('Error reading license:', error);
    }
    return null;
}

/**
 * Get complete license status
 */
function getLicenseStatus() {
    const machineId = getMachineId();

    // 1. Check saved license
    const savedLicense = getSavedLicense();
    if (savedLicense) {
        const validation = validateLicenseKey(savedLicense.key, machineId);
        if (validation.valid) {
            return {
                status: 'activated',
                type: savedLicense.type,
                machineId,
                activatedAt: savedLicense.activatedAt
            };
        }
    }

    // 2. Check USB dongle
    const dongle = checkUsbDongle();
    if (dongle.found && dongle.valid) {
        return {
            status: 'activated',
            type: 'dongle',
            machineId,
            dongleDrive: dongle.driveLetter
        };
    }

    // 3. Check trial
    const trial = getTrialStatus();
    if (trial.valid) {
        return {
            status: 'trial',
            machineId,
            daysRemaining: trial.daysRemaining,
            installDate: trial.installDate
        };
    }

    // Trial expired
    return {
        status: 'expired',
        machineId,
        reason: trial.reason || 'Trial period ended'
    };
}

/**
 * Activate license with key
 */
function activateLicense(key) {
    const machineId = getMachineId();
    const validation = validateLicenseKey(key, machineId);

    if (validation.valid) {
        saveLicense(key, validation.type);
        return { success: true, type: validation.type };
    }

    return { success: false, reason: validation.reason };
}

module.exports = {
    getMachineId,
    generateLicenseKey,
    validateLicenseKey,
    checkUsbDongle,
    getTrialStatus,
    getLicenseStatus,
    activateLicense,
    saveLicense,
    getSavedLicense
};
