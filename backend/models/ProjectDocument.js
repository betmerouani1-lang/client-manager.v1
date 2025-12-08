// models/ProjectDocument.js
const mongoose = global.__mongoose || require('mongoose');

const projectDocumentSchema = new mongoose.Schema({
  projectId: { 
    type: mongoose.Schema.Types.ObjectId, 
    ref: 'Project', 
    required: true 
  },
  fileName: { 
    type: String, 
    required: true 
  },
  originalFileName: { 
    type: String, 
    required: true 
  },
  filePath: { 
    type: String, 
    required: true 
  },
  fileUrl: { 
    type: String 
  },
  fileSize: { 
    type: Number 
  },
  mimeType: { 
    type: String 
  },
  documentType: { 
    type: String, 
    enum: [
      'Lettre de réserve',
      'Notification',
      'Demande d\'autorisation',
      'Réponse administration',
      'Certificat',
      'Rapport',
      'Autre'
    ],
    default: 'Lettre de réserve'
  },
  administrationSource: { 
    type: String,
    enum: [
      'APC',
      'DUC',
      'Wilaya',
      'Direction de l\'Urbanisme',
      'Protection Civile',
      'Sonelgaz',
      'ADE',
      'Autre'
    ]
  },
  receivedDate: { 
    type: Date, 
    default: Date.now 
  },
  status: { 
    type: String,
    enum: ['En attente', 'En cours', 'Résolu', 'Archivé'],
    default: 'En attente'
  },
  priority: {
    type: String,
    enum: ['Normale', 'Urgente', 'Très urgente'],
    default: 'Normale'
  },
  notes: { 
    type: String 
  },
  uploadedBy: { 
    type: String 
  },
  uploadedAt: { 
    type: Date, 
    default: Date.now 
  },
  deleted: { 
    type: Boolean, 
    default: false 
  }
}, {
  timestamps: true,
  collection: 'projectdocuments'
});

// Indexes for better query performance
projectDocumentSchema.index({ projectId: 1, deleted: 0 });
projectDocumentSchema.index({ status: 1 });
projectDocumentSchema.index({ receivedDate: -1 });
projectDocumentSchema.index({ uploadedAt: -1 });

// Safe model export
module.exports = mongoose.models.ProjectDocument || mongoose.model('ProjectDocument', projectDocumentSchema);
