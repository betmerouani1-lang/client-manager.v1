// controllers/projectController.js
const path = require('path');
const validator = require('validator');
const { paths } = require('../utils/paths');
const Project = require(path.join(paths.models, 'Project'));
const Client = require(path.join(paths.models, 'Client'));
const Architect = require(path.join(paths.models, 'Architect'));
const bcrypt = require('bcrypt');
const activityLogger = require('../utils/activityLogger');

// Helper functions
const formatClientName = (client) => {
    if (!client) return "";
    const first = client.firstName || "";
    const last = client.lastName || "";
    return `${first} ${last}`.trim();
};

const formatArchitectName = (architect) => {
    if (!architect) return "";
    const first = architect.firstName || "";
    const last = architect.lastName || "";
    return `${first} ${last}`.trim();
};

exports.getProjectById = async (req, res) => {
    try {
        const project = await Project.findById(req.params.id)
            .populate("clientId", "firstName lastName")
            .populate("architectId", "firstName lastName")
            .lean();

        if (!project) {
            return res.status(404).json({ error: "Project not found" });
        }

        const user = req.user;
        if (user.role === 'architect' && project.architectId?._id?.toString() !== user.id) {
            return res.status(403).json({ error: "Access denied. You can only access your own projects." });
        }

        const formatted = {
            ...project,
            client: formatClientName(project.clientId),
            architect: formatArchitectName(project.architectId),
        };

        res.json(formatted);
    } catch (err) {
        console.error("Error fetching project:", err);
        res.status(500).json({ error: "Failed to fetch project" });
    }
};

exports.getProjects = async (req, res) => {
    try {
        const { search = "", status = "all", page = 1, limit = 10, dateFrom, dateTo } = req.query;
        const user = req.user;

        const query = { deleted: { $ne: true } };
        if (user.role === 'architect') {
            query.architectId = user.id;
        }

        if (status === "completed") query.completed = true;
        if (status === "ongoing") query.completed = false;
        if (dateFrom || dateTo) {
            query.createdAt = {};
            if (dateFrom) query.createdAt.$gte = new Date(dateFrom);
            if (dateTo) query.createdAt.$lte = new Date(dateTo);
        }

        let data = await Project.find(query)
            .populate("clientId", "firstName lastName")
            .populate("architectId", "firstName lastName")
            .lean();

        if (search) {
            const s = search.toLowerCase();
            data = data.filter(p => {
                if (p.name?.toLowerCase().includes(s)) return true;
                if (formatClientName(p.clientId).toLowerCase().includes(s)) return true;
                if (formatArchitectName(p.architectId).toLowerCase().includes(s)) return true;
                return false;
            });
        }

        data.sort((a, b) => {
            if (a.completed !== b.completed) return a.completed ? 1 : -1;
            return new Date(b.createdAt) - new Date(a.createdAt);
        });

        const total = data.length;
        const skip = (parseInt(page) - 1) * parseInt(limit);
        const paged = data.slice(skip, skip + parseInt(limit));

        const formatted = paged.map(p => {
            const totalPaid = (p.payments || []).reduce((sum, payment) => sum + (payment.amount || 0), 0);
            const remainingBalance = Math.max(0, (p.totalCost || 0) - totalPaid);
            return {
                ...p,
                client: formatClientName(p.clientId),
                architect: formatArchitectName(p.architectId),
                remainingBalance
            };
        });

        res.json({ data: formatted, total });
    } catch (err) {
        console.error("Error fetching projects:", err);
        res.status(500).json({ error: "Failed to fetch projects" });
    }
};

exports.createProject = async (req, res) => {
    try {
        console.log('\n➕ ============ CREATE PROJECT ============');
        let { clientId, clientName, client, architectId, name, description, totalCost, projectCode, planType, phase, planNumber, generatedPlanCode } = req.body;
        const user = req.user;
        console.log('📋 User:', user.role, user.id);
        console.log('📝 Project:', name);

        const clientNameToUse = client || clientName;

        if (user.role === 'architect') {
            architectId = user.id;
            console.log('👷 Architect (auto):', architectId);
        }

        if (!clientId && clientNameToUse?.trim()) {
            console.log('👤 Creating/finding client:', clientNameToUse);
            const parts = clientNameToUse.trim().split(/\s+/);
            const firstName = parts[0] || "";
            const lastName = parts.slice(1).join(" ") || "";

            const existingClient = await Client.findOne({
                firstName: new RegExp(`^${firstName}$`, 'i'),
                lastName: new RegExp(`^${lastName}$`, 'i')
            });

            if (existingClient) {
                clientId = existingClient._id;
                console.log('  ✅ Found existing client:', clientId);
            } else {
                const newClient = new Client({
                    firstName,
                    lastName,
                    email: "",
                    phone: ""
                });
                await newClient.save();
                clientId = newClient._id;
                console.log('  ✅ Created new client:', clientId);
            }
        }

        if (!architectId || !name?.trim() || !totalCost) {
            return res.status(400).json({ error: "Project Name, Architect, and Price are required" });
        }

        const sanitizedName = validator.escape(name.trim()).toUpperCase();
        const sanitizedDescription = description ? validator.escape(description.trim()) : "";
        const sanitizedClientName = clientNameToUse ? clientNameToUse.trim() : "";

        const project = new Project({
            client: sanitizedClientName || undefined,
            clientId: clientId || null,
            architectId,
            name: sanitizedName,
            description: sanitizedDescription,
            totalCost: Number(totalCost),
            projectCode: projectCode ? projectCode.trim().toUpperCase() : undefined,
            planType: planType ? planType.trim().toUpperCase() : undefined,
            phase: phase ? phase.trim().toUpperCase() : undefined,
            planNumber: planNumber || undefined,
            generatedPlanCode: generatedPlanCode || undefined,
            createdAt: new Date()
        });

        await project.save();

        // Log project creation
        await activityLogger.projectCreate(req, project);

        console.log('✅ Project created successfully');
        res.status(201).json(project);
    } catch (err) {
        console.error("❌ Project creation failed:", err);
        res.status(500).json({ error: "Failed to create project" });
    }
};

exports.updateProject = async (req, res) => {
    try {
        const user = req.user;
        if (user.role === 'architect') {
            const project = await Project.findById(req.params.id);
            if (!project) {
                return res.status(404).json({ error: "Project not found" });
            }
            if (project.architectId?.toString() !== user.id) {
                return res.status(403).json({ error: "Access denied. You can only modify your own projects." });
            }
        }

        const { name, completed, ...rest } = req.body;
        const updateData = { ...rest };
        if (name) updateData.name = name.trim().toUpperCase();
        if (typeof completed === 'boolean') {
            updateData.completed = completed;
            updateData.completedAt = completed ? new Date() : undefined;
        }

        const updated = await Project.findByIdAndUpdate(req.params.id, updateData, { new: true });
        if (!updated) return res.status(404).json({ error: "Project not found" });

        // Log project update
        await activityLogger.projectUpdate(req, updated, updateData);

        res.json(updated);
    } catch (err) {
        console.error("Error updating project:", err);
        res.status(500).json({ error: "Failed to update project" });
    }
};

exports.deleteProject = async (req, res) => {
    try {
        const { password } = req.body;
        if (!password) {
            return res.status(400).json({ error: "Le mot de passe est requis" });
        }

        const user = req.user;

        // Admin verification
        if (user.role === 'admin') {
            if (!process.env.ADMIN_PASSWORD_HASH) {
                return res.status(500).json({ error: "Configuration admin manquante" });
            }
            const isMatch = await bcrypt.compare(password, process.env.ADMIN_PASSWORD_HASH);
            if (!isMatch) {
                return res.status(401).json({ error: "Mot de passe incorrect" });
            }
        }
        // Architect verification
        else if (user.role === 'architect') {
            const userModel = await Architect.findById(user.id);
            if (!userModel) {
                return res.status(404).json({ error: "Architecte non trouvé" });
            }
            const isPasswordValid = await bcrypt.compare(password, userModel.password);
            if (!isPasswordValid) {
                return res.status(401).json({ error: "Mot de passe incorrect" });
            }
        } else {
            return res.status(403).json({ error: "Rôle non autorisé" });
        }

        const project = await Project.findById(req.params.id);
        if (!project) {
            return res.status(404).json({ error: "Projet non trouvé" });
        }

        if (user.role === 'architect' && project.architectId?.toString() !== user.id) {
            return res.status(403).json({ error: "Accès refusé. Vous ne pouvez supprimer que vos propres projets." });
        }

        project.deleted = true;
        project.deletedAt = new Date();
        await project.save();

        // Log project deletion
        await activityLogger.projectDelete(req, project);

        res.json({ message: "Projet supprimé avec succès" });
    } catch (err) {
        console.error("Error deleting project:", err);
        res.status(500).json({ error: "Échec de la suppression du projet" });
    }
};

exports.getPayments = async (req, res) => {
    try {
        const project = await Project.findById(req.params.id);
        if (!project) {
            return res.status(404).json({ error: "Project not found" });
        }

        const user = req.user;
        if (user.role === 'architect' && project.architectId?.toString() !== user.id) {
            return res.status(403).json({ error: "Access denied." });
        }

        res.json(project.payments || []);
    } catch (err) {
        console.error("Error fetching payments:", err);
        res.status(500).json({ error: "Failed to fetch payments" });
    }
};

exports.addPayment = async (req, res) => {
    try {
        console.log('\n💰 ============ ADD PAYMENT ============');
        const { amount, note } = req.body;
        const project = await Project.findById(req.params.id);
        if (!project) {
            return res.status(404).json({ error: "Project not found" });
        }

        const user = req.user;
        if (user.role === 'architect' && project.architectId?.toString() !== user.id) {
            return res.status(403).json({ error: "Access denied." });
        }

        const paymentAmount = Number(amount);
        if (!paymentAmount || paymentAmount <= 0) {
            return res.status(400).json({ error: "Payment amount must be a positive number" });
        }

        const totalPaid = (project.payments || []).reduce((sum, p) => sum + (p.amount || 0), 0);

        if (totalPaid + paymentAmount > project.totalCost) {
            return res.status(400).json({
                error: "Payment exceeds remaining balance",
                totalCost: project.totalCost,
                totalPaid,
                remaining: project.totalCost - totalPaid
            });
        }

        project.payments.push({
            amount: paymentAmount,
            note: note || "",
            date: new Date()
        });

        await project.save();

        // Log payment added
        await activityLogger.projectPaymentAdd(req, project, { amount: paymentAmount, note: note || "" });

        console.log('✅ Payment added successfully');
        res.status(201).json(project.payments);
    } catch (err) {
        console.error("❌ Error adding payment:", err);
        res.status(500).json({ error: "Failed to add payment" });
    }
};

exports.deletePayment = async (req, res) => {
    try {
        const { projectId, paymentIndex } = req.params;
        const index = parseInt(paymentIndex);

        const project = await Project.findById(projectId);
        if (!project) {
            return res.status(404).json({ error: "Project not found" });
        }

        const user = req.user;
        if (user.role === 'architect' && project.architectId?.toString() !== user.id) {
            return res.status(403).json({ error: "Access denied." });
        }

        if (isNaN(index) || index < 0 || index >= project.payments.length) {
            return res.status(400).json({ error: "Invalid payment index" });
        }

        project.payments.splice(index, 1);
        await project.save();
        res.json(project.payments);
    } catch (err) {
        console.error("Error deleting payment:", err);
        res.status(500).json({ error: "Failed to delete payment" });
    }
};

exports.getProjectStats = async (req, res) => {
    try {
        const user = req.user;
        let query = {};
        if (user.role === 'architect') {
            query.architectId = user.id;
        }

        const total = await Project.countDocuments(query);
        const ongoing = await Project.countDocuments({ ...query, completed: false });
        const completed = await Project.countDocuments({ ...query, completed: true });

        res.json({ total, ongoing, completed });
    } catch (err) {
        console.error("Dashboard stats error:", err);
        res.status(500).json({ error: "Failed to load dashboard stats" });
    }
};

exports.getDeletedProjects = async (req, res) => {
    try {
        const deletedProjects = await Project.find({ deleted: true })
            .populate("clientId", "firstName lastName")
            .populate("architectId", "firstName lastName")
            .sort({ deletedAt: -1 });
        res.json(deletedProjects);
    } catch (err) {
        console.error("Get deleted projects error:", err);
        res.status(500).json({ error: err.message });
    }
};

exports.restoreProject = async (req, res) => {
    try {
        const project = await Project.findByIdAndUpdate(
            req.params.id,
            { deleted: false, deletedAt: null },
            { new: true }
        )
            .populate("clientId", "firstName lastName")
            .populate("architectId", "firstName lastName");

        if (!project) {
            return res.status(404).json({ error: "Project not found" });
        }
        res.json({ message: "Project restored successfully", project });
    } catch (err) {
        console.error("Restore project error:", err);
        res.status(500).json({ error: "Failed to restore project" });
    }
};

exports.transferArchitect = async (req, res) => {
    try {
        console.log("🔄 Transfer architect request received");
        const { id } = req.params;
        const { newArchitectId, reason } = req.body;

        if (!newArchitectId) {
            return res.status(400).json({ error: "L'ID du nouvel architecte est requis" });
        }

        const project = await Project.findById(id)
            .populate("architectId", "firstName lastName");

        if (!project) {
            return res.status(404).json({ error: "Projet non trouvé" });
        }

        const newArchitect = await Architect.findById(newArchitectId);
        if (!newArchitect) {
            return res.status(404).json({ error: "Nouvel architecte non trouvé" });
        }

        if (project.architectId && project.architectId._id.toString() === newArchitectId) {
            return res.status(400).json({ error: "Le projet est déjà assigné à cet architecte" });
        }

        const historyEntry = {
            previousArchitectId: project.architectId?._id || null,
            previousArchitectName: project.architectId
                ? formatArchitectName(project.architectId)
                : "Non assigné",
            newArchitectId: newArchitect._id,
            newArchitectName: formatArchitectName(newArchitect),
            transferDate: new Date(),
            transferredBy: req.user.name || "Admin",
            reason: reason || "Non spécifié"
        };

        project.architectId = newArchitectId;
        project.architectHistory = project.architectHistory || [];
        project.architectHistory.push(historyEntry);

        await project.save();

        const updatedProject = await Project.findById(id)
            .populate("clientId", "firstName lastName")
            .populate("architectId", "firstName lastName");

        // Log architect transfer
        await activityLogger.projectTransfer(req, updatedProject, historyEntry.previousArchitectName, historyEntry.newArchitectName);

        res.json({
            message: "Architecte transféré avec succès",
            project: updatedProject
        });
    } catch (err) {
        console.error("❌ Transfer architect error:", err);
        res.status(500).json({ error: "Échec du transfert de l'architecte" });
    }
};

exports.getArchitectHistory = async (req, res) => {
    try {
        const { id } = req.params;

        const project = await Project.findById(id)
            .populate("architectHistory.previousArchitectId", "firstName lastName")
            .populate("architectHistory.newArchitectId", "firstName lastName");

        if (!project) {
            return res.status(404).json({ error: "Project not found" });
        }

        res.json({
            architectHistory: project.architectHistory || [],
            currentArchitect: project.architectId
        });
    } catch (err) {
        console.error("Get architect history error:", err);
        res.status(500).json({ error: "Failed to retrieve architect history" });
    }
};
