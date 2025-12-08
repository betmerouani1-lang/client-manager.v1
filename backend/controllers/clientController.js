// controllers/clientController.js
const fs = require("fs").promises;
const path = require("path");
const { getAppPath, paths } = require('../utils/paths');
const Client = require(path.join(paths.models, 'Client'));
const Project = require(path.join(paths.models, 'Project'));
const { STORAGE_DIR } = require(getAppPath('config/storage'));
const activityLogger = require('../utils/activityLogger');

// Helper to determine document category
const getFileCategory = (filename) => {
    const ext = path.extname(filename).toLowerCase();
    const categories = {
        '.pdf': 'PDF Document',
        '.doc': 'Word Document',
        '.docx': 'Word Document',
        '.xls': 'Spreadsheet',
        '.xlsx': 'Spreadsheet',
        '.jpg': 'Image',
        '.jpeg': 'Image',
        '.png': 'Image'
    };
    return categories[ext] || 'Other';
};

exports.getClients = async (req, res) => {
    try {
        const { page, limit, status, category, search } = req.query;

        // Build query filter
        const filter = { deleted: { $ne: true } };

        // Add status filter if provided
        if (status) {
            filter.status = status;
        }

        // Add category filter if provided
        if (category) {
            filter.category = category;
        }

        // Add search filter if provided
        if (search) {
            const regex = new RegExp(search.trim(), "i");
            filter.$or = [
                { firstName: regex },
                { lastName: regex },
                { phone: regex },
                { email: regex }
            ];
        }

        // If pagination params provided, return paginated response
        if (page || limit) {
            const pageNum = parseInt(page) || 1;
            const limitNum = parseInt(limit) || 20;

            const totalClients = await Client.countDocuments(filter);
            const clients = await Client.find(filter)
                .sort({ firstName: 1, lastName: 1 })
                .skip((pageNum - 1) * limitNum)
                .limit(limitNum);

            return res.json({
                clients,
                total: totalClients,
                page: pageNum,
                totalPages: Math.ceil(totalClients / limitNum),
            });
        }

        // Otherwise return array directly (for tests)
        const clients = await Client.find(filter)
            .sort({ firstName: 1, lastName: 1 });

        res.json(clients);
    } catch (err) {
        console.error("List clients error:", err);
        res.status(500).json({ error: err.message });
    }
};

exports.getClientById = async (req, res) => {
    try {
        // Validate ObjectId format
        const mongoose = require('mongoose');
        if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
            return res.status(400).json({ error: "Invalid client ID format" });
        }

        const client = await Client.findById(req.params.id);
        if (!client) return res.status(404).json({ error: "Client not found" });
        res.json(client);
    } catch (err) {
        console.error("Get client error:", err);
        res.status(500).json({ error: err.message });
    }
};

exports.createClient = async (req, res) => {
    try {
        console.log('\n➕ ============ CREATE CLIENT ============');
        let { firstName, lastName, phone, email, wilaya } = req.body;
        console.log('📋 Data:', { firstName, lastName, phone, email, wilaya });

        if (!firstName || !lastName || !phone) {
            return res.status(400).json({ error: "First name, last name, and phone are required" });
        }

        firstName = firstName.trim();
        lastName = lastName.trim();

        const exists = await Client.findOne({
            firstName: { $regex: new RegExp(`^${firstName}$`, 'i') },
            lastName: { $regex: new RegExp(`^${lastName}$`, 'i') }
        });
        if (exists) {
            return res.status(400).json({ error: "Client already exists" });
        }

        const client = new Client({
            firstName,
            lastName,
            phone,
            email,
            wilaya,
            category: req.body.category,
            status: req.body.status,
            tags: req.body.tags,
            notes: req.body.notes,
            source: req.body.source
        });
        await client.save();

        // Log client creation
        await activityLogger.clientCreate(req, client);

        console.log('✅ Client created successfully');
        res.status(201).json(client);
    } catch (err) {
        console.error("❌ Add client error:", err);
        res.status(400).json({ error: err.message });
    }
};

exports.updateClient = async (req, res) => {
    try {
        console.log('\n✏️ ============ UPDATE CLIENT ============');
        let { firstName, lastName, phone, email, wilaya, category, status, tags, notes, source } = req.body;

        if (firstName) firstName = firstName.trim();
        if (lastName) lastName = lastName.trim();

        if (firstName && lastName) {
            const exists = await Client.findOne({
                firstName,
                lastName,
                _id: { $ne: req.params.id },
            });
            if (exists) {
                return res.status(400).json({ error: "Another client with same first and last name exists" });
            }
        }

        // Build updates object with all possible fields
        const updates = {
            firstName,
            lastName,
            phone,
            email,
            wilaya,
            category,
            status,
            tags,
            notes,
            source
        };

        // Remove undefined fields
        Object.keys(updates).forEach(k => updates[k] === undefined && delete updates[k]);

        const client = await Client.findByIdAndUpdate(req.params.id, updates, { new: true, runValidators: true });
        if (!client) {
            return res.status(404).json({ error: "Client not found" });
        }

        // Log client update
        await activityLogger.clientUpdate(req, client, updates);

        console.log('✅ Client updated successfully');
        res.json(client);
    } catch (err) {
        console.error("❌ Update client error:", err);
        res.status(400).json({ error: err.message });
    }
};

exports.deleteClient = async (req, res) => {
    try {
        console.log('\n🗑️ [deleteClient] ============ HARD DELETE CLIENT ============');
        console.log('[deleteClient] Request params:', req.params);
        const client = await Client.findById(req.params.id);
        if (!client) {
            console.log('[deleteClient] Client not found:', req.params.id);
            return res.status(404).json({ error: "Client not found" });
        }

        // Delete all associated documents from storage
        if (client.documents?.length > 0) {
            for (const doc of client.documents) {
                if (doc.path) {
                    const fullPath = path.join(STORAGE_DIR, doc.path);
                    try {
                        await fs.unlink(fullPath);
                        console.log(`[deleteClient] Deleted file: ${fullPath}`);
                    } catch (err) {
                        if (err.code !== 'ENOENT') console.error(`[deleteClient] ❌ Failed to delete: ${fullPath}`, err);
                    }
                }
            }
        }

        // Set clientId to null in all related projects
        const updateResult = await Project.updateMany({ clientId: client._id }, { $set: { clientId: null } });
        console.log(`[deleteClient] Projects updated:`, updateResult.modifiedCount || updateResult.nModified);

        // Hard delete the client from the database
        const deleteResult = await Client.findByIdAndDelete(req.params.id);
        console.log('[deleteClient] Client delete result:', deleteResult);

        // Log client deletion
        await activityLogger.clientDelete(req, { _id: req.params.id, firstName: client.firstName, lastName: client.lastName });

        console.log('[deleteClient] ✅ Client permanently deleted');
        res.json({ message: "Client permanently deleted" });
    } catch (err) {
        console.error("[deleteClient] ❌ Client hard delete error:", err);
        res.status(500).json({ error: "Failed to hard delete client", details: err.message });
    }
};

exports.uploadDocument = async (req, res) => {
    try {
        console.log('\n📤 ============ FILE UPLOAD REQUEST ============');
        const client = await Client.findById(req.params.id);
        if (!client) return res.status(404).json({ error: "Client not found" });
        if (!req.file) return res.status(400).json({ error: "No file uploaded" });

        const relativePath = path.relative(STORAGE_DIR, req.file.path).replace(/\\/g, "/");
        const originalName = req.file.originalname;
        const existingVersions = client.documents
            ?.filter(doc => doc.originalName === originalName)
            ?.length || 0;

        const docInfo = {
            filename: req.file.originalname,
            originalName: originalName,
            path: relativePath,
            uploadedAt: new Date(),
            category: getFileCategory(req.file.originalname),
            size: req.file.size,
            mimeType: req.file.mimetype,
            lastModified: new Date(),
            version: existingVersions + 1,
            versionHistory: {
                uploadedAt: new Date(),
                size: req.file.size,
                path: relativePath
            }
        };

        client.documents = client.documents || [];
        client.documents.push(docInfo);
        await client.save();

        console.log('✅ Document uploaded successfully');

        const stats = await fs.stat(req.file.path);
        if (stats.size !== req.file.size) throw new Error('File integrity check failed');

        res.status(201).json({
            message: "Document uploaded",
            document: docInfo,
            integrity: { verified: true, size: stats.size }
        });
    } catch (err) {
        console.error('Upload error:', err);
        if (req.file?.path) {
            try { await fs.unlink(req.file.path); } catch (e) { }
        }
        res.status(500).json({ error: err.message || "Upload failed" });
    }
};

exports.deleteDocument = async (req, res) => {
    try {
        const { index } = req.body;
        const client = await Client.findById(req.params.id);
        if (!client) return res.status(404).json({ error: "Client not found" });
        if (!Array.isArray(client.documents) || index < 0 || index >= client.documents.length) {
            return res.status(400).json({ error: "Invalid document index" });
        }

        const [removed] = client.documents.splice(index, 1);
        await client.save();

        if (removed?.path) {
            const fullPath = path.join(STORAGE_DIR, removed.path);
            try { await fs.unlink(fullPath); } catch (err) { if (err.code !== 'ENOENT') console.error(err); }
        }

        res.json({ ok: true });
    } catch (err) {
        console.error("Delete doc error:", err);
        res.status(500).json({ error: err.message });
    }
};

exports.verifyDocuments = async (req, res) => {
    try {
        const client = await Client.findById(req.params.id);
        if (!client) return res.status(404).json({ error: "Client not found" });
        if (!client.documents?.length) return res.json({ removed: 0, remaining: 0 });

        const validDocs = [];
        let removed = 0;

        for (const doc of client.documents) {
            if (!doc?.path) {
                removed++;
                continue;
            }
            const fullPath = path.join(STORAGE_DIR, doc.path);
            try {
                await fs.access(fullPath, fs.constants.F_OK);
                validDocs.push(doc);
            } catch (err) {
                removed++;
            }
        }

        if (removed > 0) {
            client.documents = validDocs;
            await client.save();
        }

        res.json({
            removed,
            remaining: validDocs.length,
            message: removed > 0 ? `Removed ${removed} broken reference(s)` : "All files exist",
        });
    } catch (err) {
        console.error("Verification error:", err);
        res.status(500).json({ error: "Verification failed" });
    }
};

exports.getClientStats = async (req, res) => {
    try {
        const clients = await Client.find({ deleted: { $ne: true } });
        const projects = await Project.find({ deleted: { $ne: true } });

        const stats = clients.map(client => {
            const clientProjects = projects.filter(
                p => p.clientId && p.clientId.toString() === client._id.toString()
            );
            const numProjects = clientProjects.length;
            const totalPrice = clientProjects.reduce((sum, p) => sum + (p.totalCost || 0), 0);
            const remainingBalance = clientProjects.reduce((sum, p) => {
                const paid = Array.isArray(p.payments)
                    ? p.payments.reduce((s, pay) => s + (pay.amount || 0), 0)
                    : 0;
                return sum + ((p.totalCost || 0) - paid);
            }, 0);

            return {
                clientId: client._id,
                firstName: client.firstName,
                lastName: client.lastName,
                phone: client.phone,
                email: client.email,
                wilaya: client.wilaya,
                numProjects,
                totalPrice,
                remainingBalance,
            };
        });

        res.json(stats);
    } catch (err) {
        console.error("Stats error:", err);
        res.status(500).json({ error: err.message });
    }
};

exports.searchClients = async (req, res) => {
    try {
        const { query } = req.query;
        if (!query || query.trim().length < 2) {
            return res.json([]);
        }
        const regex = new RegExp(query.trim(), "i");
        const clients = await Client.find({
            deleted: { $ne: true },
            $or: [{ firstName: regex }, { lastName: regex }]
        }).limit(10);

        res.json(clients);
    } catch (err) {
        console.error("Search clients error:", err);
        res.status(500).json({ error: err.message });
    }
};

exports.getDeletedClients = async (req, res) => {
    try {
        const deletedClients = await Client.find({ deleted: true })
            .sort({ deletedAt: -1 });
        res.json(deletedClients);
    } catch (err) {
        console.error("Get deleted clients error:", err);
        res.status(500).json({ error: err.message });
    }
};

exports.restoreClient = async (req, res) => {
    try {
        const client = await Client.findByIdAndUpdate(
            req.params.id,
            { deleted: false, deletedAt: null },
            { new: true }
        );
        if (!client) {
            return res.status(404).json({ error: "Client not found" });
        }
        res.json({ message: "Client restored successfully", client });
    } catch (err) {
        console.error("Restore client error:", err);
        res.status(500).json({ error: "Failed to restore client" });
    }
};
