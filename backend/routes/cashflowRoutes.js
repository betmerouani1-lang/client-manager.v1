// routes/cashflowRoutes.js
const express = require('express');
const router = express.Router();
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const ProjectCashflow = require('../models/ProjectCashflow');
const Project = require('../models/Project');
const authenticate = require('../middleware/auth');
const managerAuth = require('../middleware/managerAuth');
const { STORAGE_PATHS, ensureDirectoryExists } = require('../config/storageStructure');
const activityLogger = require('../utils/activityLogger');

// Configuration du stockage pour les pièces jointes
const storage = multer.diskStorage({
  destination: async function (req, file, cb) {
    try {
      const cashflowId = req.params.id;

      // Get cashflow to find project
      const cashflow = await ProjectCashflow.findById(cashflowId).populate('projectId clientId');
      if (!cashflow || !cashflow.projectId) {
        return cb(new Error('Cashflow or project not found'), null);
      }

      const project = cashflow.projectId;
      const client = cashflow.clientId;
      
      // Create folder name based on client and project
      const clientName = client ? `${client.firstName}_${client.lastName}`.replace(/[^a-zA-Z0-9_]/g, '_') : 'unknown';
      const projectName = project.name ? project.name.replace(/[^a-zA-Z0-9_]/g, '_') : cashflowId;
      const folderName = `${clientName}_${projectName}`;
      
      // Build upload directory path using centralized storage
      const uploadDir = path.join(STORAGE_PATHS.CASHFLOWS, folderName);
      
      // Create directory if it doesn't exist
      ensureDirectoryExists(uploadDir);
      
      req.cashflowFolderName = folderName;

      console.log('📁 Cashflow upload destination:', uploadDir);
      cb(null, uploadDir);
    } catch (err) {
      console.error('❌ Error setting cashflow upload destination:', err);
      cb(err, null);
    }
  },
  filename: function (req, file, cb) {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    cb(null, uniqueSuffix + path.extname(file.originalname));
  }
});

const upload = multer({
  storage: storage,
  limits: { fileSize: 10 * 1024 * 1024 }, // 10MB max
  fileFilter: (req, file, cb) => {
    const allowedTypes = /jpeg|jpg|png|pdf|doc|docx|xls|xlsx/;
    const extname = allowedTypes.test(path.extname(file.originalname).toLowerCase());
    const mimetype = allowedTypes.test(file.mimetype);

    if (mimetype && extname) {
      return cb(null, true);
    } else {
      cb(new Error('Type de fichier non autorisé'));
    }
  }
});

// GET - Récupérer tous les cashflows (avec filtres optionnels)
router.get('/', authenticate, async (req, res) => {
  try {
    const { status, projectId, architectId, limit = 100 } = req.query;
    const user = req.user;
    const filter = {};

    // If user is architect, only show their cashflows
    if (user.role === 'architect') {
      filter.architectId = user.id;
    }

    if (status) filter.status = status;
    if (projectId) filter.projectId = projectId;
    if (architectId && user.role === 'admin') filter.architectId = architectId;

    const cashflows = await ProjectCashflow.find(filter)
      .sort({ createdAt: -1 })
      .limit(parseInt(limit))
      .populate('projectId', 'name')
      .populate('clientId', 'firstName lastName')
      .populate('architectId', 'firstName lastName');

    res.json(cashflows);
  } catch (error) {
    console.error('Erreur lors de la récupération des cashflows:', error);
    res.status(500).json({ error: error.message });
  }
});

// GET - Récupérer un cashflow par ID
router.get('/:id', authenticate, async (req, res) => {
  try {
    const user = req.user;
    const cashflow = await ProjectCashflow.findById(req.params.id)
      .populate('projectId', 'name totalCost')
      .populate('clientId', 'firstName lastName')
      .populate('architectId', 'firstName lastName');

    if (!cashflow) {
      return res.status(404).json({ error: 'Cashflow introuvable' });
    }

    // If user is architect, only allow access to their own cashflows
    if (user.role === 'architect' && cashflow.architectId?._id?.toString() !== user.id) {
      return res.status(403).json({ error: 'Accès non autorisé' });
    }

    res.json(cashflow);
  } catch (error) {
    console.error('Erreur lors de la récupération du cashflow:', error);
    res.status(500).json({ error: error.message });
  }
});

// POST - Créer un nouveau cashflow pour un projet
router.post('/', authenticate, managerAuth, async (req, res) => {
  try {
    const { projectId, initialBudget } = req.body;

    if (!projectId) {
      return res.status(400).json({ error: 'projectId est requis' });
    }

    // Vérifier si un cashflow existe déjà pour ce projet
    const existingCashflow = await ProjectCashflow.findOne({ projectId });
    if (existingCashflow) {
      return res.status(400).json({ error: 'Un suivi existe déjà pour ce projet' });
    }

    // Récupérer les informations du projet
    const project = await Project.findById(projectId)
      .populate('clientId')
      .populate('architectId');

    if (!project) {
      return res.status(404).json({ error: 'Projet introuvable' });
    }

    const cashflow = new ProjectCashflow({
      projectId: project._id,
      projectName: project.name,
      clientId: project.clientId?._id,
      clientName: project.clientId?.name,
      architectId: project.architectId?._id,
      architectName: project.architectId?.name,
      initialBudget: initialBudget || project.totalCost || 0,
      createdBy: req.user.id
    });

    await cashflow.save();

    // Log cashflow creation
    await activityLogger.cashflowCreate(req, cashflow, project.name);

    res.status(201).json(cashflow);
  } catch (error) {
    console.error('Erreur lors de la création du cashflow:', error);
    res.status(500).json({ error: error.message });
  }
});

// PUT - Mettre à jour le cashflow (initialBudget)
router.put('/:id', authenticate, async (req, res) => {
  try {
    const { initialBudget } = req.body;
    const user = req.user;

    const cashflow = await ProjectCashflow.findById(req.params.id);
    if (!cashflow) {
      return res.status(404).json({ error: 'Cashflow introuvable' });
    }

    // If user is architect, only allow updating their own cashflows
    if (user.role === 'architect' && cashflow.architectId?.toString() !== user.id) {
      return res.status(403).json({ error: 'Accès non autorisé' });
    }

    const oldBudget = cashflow.initialBudget;
    if (initialBudget !== undefined) {
      cashflow.initialBudget = parseFloat(initialBudget);
    }

    await cashflow.save();

    // Log cashflow update
    await activityLogger.cashflowUpdate(req, cashflow, cashflow.projectName || 'Unknown', { oldBudget, newBudget: initialBudget });

    res.json(cashflow);
  } catch (error) {
    console.error('Erreur lors de la mise à jour du cashflow:', error);
    res.status(500).json({ error: error.message });
  }
});

// POST - Ajouter une transaction (avec pièce jointe optionnelle)
router.post('/:id/transactions', authenticate, (req, res, next) => {
  // Wrap multer upload to handle errors properly
  upload.single('attachment')(req, res, (err) => {
    if (err) {
      console.error('❌ Multer upload error:', err.message);
      return res.status(400).json({ error: err.message || 'Erreur lors du téléchargement du fichier' });
    }
    next();
  });
}, async (req, res) => {
  try {
    const { type, amount, category, description, spentByType, spentByName, spentById } = req.body;
    const user = req.user;

    if (!type || !amount || !category) {
      return res.status(400).json({ error: 'type, amount et category sont requis' });
    }

    const cashflow = await ProjectCashflow.findById(req.params.id);
    if (!cashflow) {
      return res.status(404).json({ error: 'Cashflow introuvable' });
    }

    // If user is architect, only allow adding transactions to their own cashflows
    if (user.role === 'architect' && cashflow.architectId?.toString() !== user.id) {
      return res.status(403).json({ error: 'Accès non autorisé' });
    }

    const transaction = {
      type,
      amount: parseFloat(amount),
      category,
      description: description || '',
      createdBy: req.user.id
    };

    // Ajouter les informations "qui a dépensé" pour les dépenses
    if (type === 'expense' && spentByType) {
      transaction.spentBy = {
        type: spentByType,
        name: spentByName || '',
        id: spentById || null
      };
    }

    // Ajouter la pièce jointe si présente
    if (req.file) {
      const folderPath = req.cashflowFolderName ? `/${req.cashflowFolderName}` : '';
      transaction.attachments = [{
        fileName: req.file.originalname,
        fileUrl: `/uploads/cashflows${folderPath}/${req.file.filename}`,
        fileSize: req.file.size
      }];
    }

    cashflow.transactions.push(transaction);
    await cashflow.save();

    res.status(201).json(cashflow);
  } catch (error) {
    console.error('Erreur lors de l\'ajout de la transaction:', error);
    res.status(500).json({ error: error.message });
  }
});

// PUT - Modifier une transaction
router.put('/:id/transactions/:transactionId', authenticate, async (req, res) => {
  try {
    const { type, amount, category, description, date, spentBy } = req.body;

    const cashflow = await ProjectCashflow.findById(req.params.id);
    if (!cashflow) {
      return res.status(404).json({ error: 'Cashflow introuvable' });
    }

    const transactionIndex = cashflow.transactions.findIndex(
      t => t._id.toString() === req.params.transactionId
    );

    if (transactionIndex === -1) {
      return res.status(404).json({ error: 'Transaction introuvable' });
    }

    // Update transaction
    cashflow.transactions[transactionIndex] = {
      ...cashflow.transactions[transactionIndex],
      type,
      amount,
      category,
      description,
      date: date || cashflow.transactions[transactionIndex].date,
      spentBy,
    };

    // Recalculate balances
    cashflow.recalculateBalances();
    await cashflow.save();

    res.json(cashflow);
  } catch (error) {
    console.error('Update transaction error:', error);
    res.status(500).json({ error: error.message });
  }
});

// DELETE - Supprimer une transaction
router.delete('/:id/transactions/:transactionId', authenticate, managerAuth, async (req, res) => {
  try {
    const cashflow = await ProjectCashflow.findById(req.params.id);
    if (!cashflow) {
      return res.status(404).json({ error: 'Cashflow introuvable' });
    }

    const transaction = cashflow.transactions.id(req.params.transactionId);
    if (!transaction) {
      return res.status(404).json({ error: 'Transaction introuvable' });
    }

    // Supprimer les fichiers attachés
    if (transaction.attachments && transaction.attachments.length > 0) {
      transaction.attachments.forEach(attachment => {
        const filePath = path.join(__dirname, '..', attachment.fileUrl);
        if (fs.existsSync(filePath)) {
          fs.unlinkSync(filePath);
        }
      });
    }

    transaction.deleteOne();
    await cashflow.save();

    res.json({ message: 'Transaction supprimée avec succès', cashflow });
  } catch (error) {
    console.error('Erreur lors de la suppression de la transaction:', error);
    res.status(500).json({ error: error.message });
  }
});

// PUT - Mettre à jour le statut du cashflow
router.put('/:id/status', authenticate, managerAuth, async (req, res) => {
  try {
    const { status } = req.body;

    if (!['active', 'completed', 'archived'].includes(status)) {
      return res.status(400).json({ error: 'Statut invalide' });
    }

    const cashflow = await ProjectCashflow.findByIdAndUpdate(
      req.params.id,
      { status, updatedAt: Date.now() },
      { new: true }
    );

    if (!cashflow) {
      return res.status(404).json({ error: 'Cashflow introuvable' });
    }

    res.json(cashflow);
  } catch (error) {
    console.error('Erreur lors de la mise à jour du statut:', error);
    res.status(500).json({ error: error.message });
  }
});

// DELETE - Supprimer un cashflow complet
router.delete('/:id', authenticate, managerAuth, async (req, res) => {
  try {
    const cashflow = await ProjectCashflow.findById(req.params.id);
    if (!cashflow) {
      return res.status(404).json({ error: 'Cashflow introuvable' });
    }

    // Supprimer tous les fichiers attachés
    cashflow.transactions.forEach(transaction => {
      if (transaction.attachments && transaction.attachments.length > 0) {
        transaction.attachments.forEach(attachment => {
          const filePath = path.join(__dirname, '..', attachment.fileUrl);
          if (fs.existsSync(filePath)) {
            fs.unlinkSync(filePath);
          }
        });
      }
    });

    await cashflow.deleteOne();

    res.json({ message: 'Cashflow supprimé avec succès' });
  } catch (error) {
    console.error('Erreur lors de la suppression du cashflow:', error);
    res.status(500).json({ error: error.message });
  }
});

// GET - Statistiques générales
router.get('/stats/summary', authenticate, async (req, res) => {
  try {
    const user = req.user;
    const filter = { status: 'active' };

    // If user is architect, only show their cashflows stats
    if (user.role === 'architect') {
      filter.architectId = user.id;
    }

    const cashflows = await ProjectCashflow.find(filter);

    const stats = {
      totalCashflows: cashflows.length,
      totalIncome: 0,
      totalExpense: 0,
      totalBalance: 0
    };

    cashflows.forEach(cf => {
      stats.totalIncome += cf.summary.totalIncome || 0;
      stats.totalExpense += cf.summary.totalExpense || 0;
      stats.totalBalance += cf.summary.currentBalance || 0;
    });

    res.json(stats);
  } catch (error) {
    console.error('Erreur lors du calcul des statistiques:', error);
    res.status(500).json({ error: error.message });
  }
});

module.exports = router;
