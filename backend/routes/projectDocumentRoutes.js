// routes/projectDocumentRoutes.js
const express = require('express');
const router = express.Router();
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const ProjectDocument = require('../models/ProjectDocument');
const Project = require('../models/Project');
const authenticate = require('../middleware/auth');
const { getProjectStoragePath, ensureDirectoryExists } = require('../config/storageStructure');

// Configure multer for file uploads
const storage = multer.diskStorage({
  destination: async (req, file, cb) => {
    try {
      const projectId = req.params.projectId;
      
      if (!projectId) {
        return cb(new Error('Project ID is required'), null);
      }
      
      // Récupérer le nom du projet depuis la base de données
      const project = await Project.findById(projectId);
      const projectName = project ? project.name : '';
      
      console.log('Found project:', projectName || projectId);
      
      // Get project storage path using centralized function
      const uploadDir = getProjectStoragePath(projectId, projectName);
      
      // Ensure directory exists
      ensureDirectoryExists(uploadDir);
      
      console.log('Project upload destination:', uploadDir);
      cb(null, uploadDir);
    } catch (err) {
      console.error('Upload destination error:', err);
      cb(err, null);
    }
  },
  filename: (req, file, cb) => {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    cb(null, 'doc-' + uniqueSuffix + path.extname(file.originalname));
  }
});

const upload = multer({
  storage: storage,
  limits: {
    fileSize: 10 * 1024 * 1024 // 10MB limit
  },
  fileFilter: (req, file, cb) => {
    const allowedTypes = /jpeg|jpg|png|pdf|doc|docx|xls|xlsx/;
    const extname = allowedTypes.test(path.extname(file.originalname).toLowerCase());
    const mimetype = allowedTypes.test(file.mimetype);
    
    if (mimetype && extname) {
      return cb(null, true);
    } else {
      cb(new Error('Type de fichier non autorisé. Formats acceptés: PDF, images, Word, Excel'));
    }
  }
});

// GET /api/projects/:projectId/documents - Get all documents for a project (only existing files)
router.get('/:projectId/documents', authenticate, async (req, res) => {
  try {
    const { projectId } = req.params;
    const documents = await ProjectDocument.find({ 
      projectId, 
      deleted: false 
    }).sort({ receivedDate: -1 });
    
    const { STORAGE_PATHS } = require('../config/storageStructure');
    const existingDocuments = [];
    
    // Check each document and auto-update path if moved
    for (const doc of documents) {
      let filePath = doc.filePath;
      let exists = fs.existsSync(filePath);
      
      // If not found at stored path, try to find it in current storage structure
      if (!exists) {
        const fileName = path.basename(filePath);
        const relativePath = filePath.split('uploads\\documents\\')[1] || filePath.split('uploads/documents/')[1];
        
        if (relativePath) {
          // Try new storage base path
          const newPath = path.join(STORAGE_PATHS.BASE, relativePath);
          if (fs.existsSync(newPath)) {
            // Update document path in database
            doc.filePath = newPath;
            await doc.save();
            filePath = newPath;
            exists = true;
            console.log(`✅ Auto-updated path for: ${doc.originalFileName}`);
          }
        }
      }
      
      if (exists) {
        existingDocuments.push(doc);
      } else {
        console.log(`⚠️ Document file missing: ${doc.originalFileName}`);
      }
    }
    
    res.json(existingDocuments);
  } catch (err) {
    console.error('Error fetching documents:', err);
    res.status(500).json({ error: err.message });
  }
});

// POST /api/projects/:projectId/documents - Upload new document
router.post('/:projectId/documents', authenticate, upload.single('document'), async (req, res) => {
  try {
    const { projectId } = req.params;
    const { documentType, administrationSource, receivedDate, status, priority, notes } = req.body;
    
    if (!req.file) {
      return res.status(400).json({ error: 'Aucun fichier téléchargé' });
    }

    // Get user info from token
    const uploadedBy = req.user ? `${req.user.firstName || ''} ${req.user.lastName || ''}`.trim() : 'Unknown';

    const document = new ProjectDocument({
      projectId,
      fileName: req.file.filename,
      originalFileName: req.file.originalname,
      filePath: req.file.path,
      fileUrl: req.file.path.replace(/\\/g, '/').split('/uploads/')[1] ? `/uploads/${req.file.path.replace(/\\/g, '/').split('/uploads/')[1]}` : `/uploads/documents/${req.file.filename}`,
      fileSize: req.file.size,
      mimeType: req.file.mimetype,
      documentType: documentType || 'Lettre de réserve',
      administrationSource,
      receivedDate: receivedDate || Date.now(),
      status: status || 'En attente',
      priority: priority || 'Normale',
      notes,
      uploadedBy
    });

    await document.save();
    res.status(201).json(document);
  } catch (err) {
    console.error('Error uploading document:', err);
    res.status(500).json({ error: err.message });
  }
});

// GET /api/documents/:id/download - Download a document
// Supports token in header OR query parameter (for iframe preview)
router.get('/:id/download', async (req, res) => {
  try {
    console.log('📥 Download request for document:', req.params.id);
    
    // Check for token in header or query parameter
    const token = req.headers.authorization?.replace('Bearer ', '') || req.query.token;
    
    if (!token) {
      console.log('❌ No token provided');
      return res.status(401).json({ error: 'Token manquant' });
    }

    // Verify token (reuse authenticate middleware logic)
    const jwt = require('jsonwebtoken');
    try {
      jwt.verify(token, process.env.JWT_SECRET || 'your_secret_key');
      console.log('✅ Token verified');
    } catch (err) {
      console.log('❌ Invalid token');
      return res.status(401).json({ error: 'Token invalide' });
    }

    const document = await ProjectDocument.findById(req.params.id);
    if (!document || document.deleted) {
      console.log('❌ Document not found or deleted');
      return res.status(404).json({ error: 'Document non trouvé' });
    }

    console.log('📄 Document found:', document.originalFileName);
    console.log('📂 Stored path:', document.filePath);

    let filePath = document.filePath;
    
    // Check if file exists at stored path, auto-update if moved to new storage
    if (!fs.existsSync(filePath)) {
      console.log('⚠️ File not found at stored path, searching in new storage location...');
      
      // Try to find in current storage structure
      const { STORAGE_PATHS } = require('../config/storageStructure');
      const relativePath = filePath.split('uploads\\documents\\')[1] || filePath.split('uploads/documents/')[1];
      
      if (relativePath) {
        const newPath = path.join(STORAGE_PATHS.BASE, relativePath);
        if (fs.existsSync(newPath)) {
          console.log('✅ Found at new storage location, updating database:', newPath);
          document.filePath = newPath;
          await document.save();
          filePath = newPath;
        } else {
          console.log('❌ File not found at new storage location either');
          return res.status(404).json({ error: 'Fichier non trouvé sur le serveur' });
        }
      } else {
        console.log('❌ Could not extract relative path from:', filePath);
        return res.status(404).json({ error: 'Fichier non trouvé sur le serveur' });
      }
    }

    console.log('✅ File exists, streaming...');
    // Set appropriate content type and secure headers
    res.setHeader('Content-Type', document.mimeType || 'application/octet-stream');
    res.setHeader('Content-Disposition', `inline; filename="${document.originalFileName}"`);
    // Allow only from our frontend origin
    res.setHeader('Access-Control-Allow-Origin', process.env.FRONTEND_URL || 'http://localhost:3000');
    res.setHeader('Access-Control-Allow-Credentials', 'true');
    // Security headers for document viewing
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Content-Security-Policy', "default-src 'self'");
    
    // Stream the file
    const fileStream = fs.createReadStream(filePath);
    fileStream.pipe(res);
  } catch (err) {
    console.error('❌ Error downloading document:', err);
    res.status(500).json({ error: err.message });
  }
});

// PUT /api/documents/:id - Update document metadata
router.put('/:id', authenticate, async (req, res) => {
  try {
    const { documentType, administrationSource, receivedDate, status, priority, notes } = req.body;
    
    const document = await ProjectDocument.findByIdAndUpdate(
      req.params.id,
      {
        documentType,
        administrationSource,
        receivedDate,
        status,
        priority,
        notes
      },
      { new: true, runValidators: true }
    );

    if (!document || document.deleted) {
      return res.status(404).json({ error: 'Document non trouvé' });
    }

    res.json(document);
  } catch (err) {
    console.error('Error updating document:', err);
    res.status(500).json({ error: err.message });
  }
});

// DELETE /api/documents/:id - Soft delete a document
router.delete('/:id', authenticate, async (req, res) => {
  try {
    const document = await ProjectDocument.findByIdAndUpdate(
      req.params.id,
      { deleted: true },
      { new: true }
    );

    if (!document) {
      return res.status(404).json({ error: 'Document non trouvé' });
    }

    res.json({ message: 'Document supprimé avec succès' });
  } catch (err) {
    console.error('Error deleting document:', err);
    res.status(500).json({ error: err.message });
  }
});

// GET /api/projects/:projectId/documents/stats - Get document statistics for a project
router.get('/:projectId/documents/stats', authenticate, async (req, res) => {
  try {
    const { projectId } = req.params;
    
    const stats = await ProjectDocument.aggregate([
      { $match: { projectId: require('mongoose').Types.ObjectId(projectId), deleted: false } },
      {
        $group: {
          _id: '$status',
          count: { $sum: 1 }
        }
      }
    ]);

    const result = {
      total: 0,
      pending: 0,
      inProgress: 0,
      resolved: 0,
      archived: 0
    };

    stats.forEach(stat => {
      result.total += stat.count;
      switch (stat._id) {
        case 'En attente':
          result.pending = stat.count;
          break;
        case 'En cours':
          result.inProgress = stat.count;
          break;
        case 'Résolu':
          result.resolved = stat.count;
          break;
        case 'Archivé':
          result.archived = stat.count;
          break;
      }
    });

    res.json(result);
  } catch (err) {
    console.error('Error fetching document stats:', err);
    res.status(500).json({ error: err.message });
  }
});

// GET /api/projects/:projectId/documents/verify - Verify all documents exist physically
router.get('/:projectId/documents/verify', authenticate, async (req, res) => {
  try {
    const { projectId } = req.params;
    
    const documents = await ProjectDocument.find({ 
      projectId, 
      deleted: false 
    });

    const results = [];
    let missingCount = 0;

    for (const doc of documents) {
      const exists = fs.existsSync(doc.filePath);
      if (!exists) {
        missingCount++;
      }
      results.push({
        _id: doc._id,
        originalFileName: doc.originalFileName,
        filePath: doc.filePath,
        exists,
        uploadedAt: doc.uploadedAt
      });
    }

    res.json({
      total: documents.length,
      existing: documents.length - missingCount,
      missing: missingCount,
      documents: results
    });
  } catch (err) {
    console.error('Error verifying documents:', err);
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
