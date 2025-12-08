// backend/routes/licenseRoutes.js
/**
 * License API Routes
 */

const express = require('express');
const router = express.Router();
const {
    getMachineId,
    getLicenseStatus,
    activateLicense,
    checkUsbDongle
} = require('../utils/license');

/**
 * GET /api/license/status
 * Get current license status
 */
router.get('/status', (req, res) => {
    try {
        const status = getLicenseStatus();
        res.json(status);
    } catch (error) {
        console.error('License status error:', error);
        res.status(500).json({ error: 'Failed to check license status' });
    }
});

/**
 * GET /api/license/machine-id
 * Get this PC's Machine ID
 */
router.get('/machine-id', (req, res) => {
    try {
        const machineId = getMachineId();
        res.json({ machineId });
    } catch (error) {
        console.error('Machine ID error:', error);
        res.status(500).json({ error: 'Failed to get Machine ID' });
    }
});

/**
 * POST /api/license/activate
 * Activate with license key
 */
router.post('/activate', (req, res) => {
    try {
        const { key } = req.body;

        if (!key) {
            return res.status(400).json({ error: 'License key required' });
        }

        const result = activateLicense(key);

        if (result.success) {
            res.json({
                success: true,
                message: 'License activated successfully!',
                type: result.type
            });
        } else {
            res.status(400).json({
                success: false,
                error: result.reason || 'Invalid license key'
            });
        }
    } catch (error) {
        console.error('Activation error:', error);
        res.status(500).json({ error: 'Activation failed' });
    }
});

/**
 * GET /api/license/check-dongle
 * Check for USB dongle
 */
router.get('/check-dongle', (req, res) => {
    try {
        const dongle = checkUsbDongle();
        res.json(dongle);
    } catch (error) {
        console.error('Dongle check error:', error);
        res.status(500).json({ error: 'Failed to check dongle' });
    }
});

module.exports = router;
