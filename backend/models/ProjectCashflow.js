// models/ProjectCashflow.js
const mongoose = require('mongoose');

const transactionSchema = new mongoose.Schema({
  type: {
    type: String,
    enum: ['income', 'expense'],
    required: true
  },
  amount: {
    type: Number,
    required: true
  },
  category: {
    type: String,
    required: true
  },
  description: {
    type: String,
    default: ''
  },
  date: {
    type: Date,
    default: Date.now
  },
  // Pour les dépenses (Cash OUT) - QUI a dépensé
  spentBy: {
    type: {
      type: String,
      enum: ['architect', 'subcontractor', 'supplier', 'other'],
      default: 'other'
    },
    name: String,
    id: mongoose.Schema.Types.ObjectId
  },
  // Documents attachés (factures, bons)
  attachments: [{
    fileName: String,
    fileUrl: String,
    fileSize: Number,
    uploadedAt: {
      type: Date,
      default: Date.now
    }
  }],
  balance: Number, // Solde après cette transaction
  createdBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  },
  createdAt: {
    type: Date,
    default: Date.now
  }
});

const projectCashflowSchema = new mongoose.Schema({
  // Références au projet
  projectId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Project',
    required: true,
    unique: true
  },
  projectName: String,
  
  // Références au client
  clientId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Client'
  },
  clientName: String,
  
  // Architecte assigné
  architectId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Architect'
  },
  architectName: String,
  
  // Transactions
  transactions: [transactionSchema],
  
  // Résumé financier
  summary: {
    totalIncome: {
      type: Number,
      default: 0
    },
    totalExpense: {
      type: Number,
      default: 0
    },
    currentBalance: {
      type: Number,
      default: 0
    }
  },
  
  // Statut
  status: {
    type: String,
    enum: ['active', 'completed', 'archived'],
    default: 'active'
  },
  
  // Métadonnées
  createdBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  },
  createdAt: {
    type: Date,
    default: Date.now
  },
  updatedAt: {
    type: Date,
    default: Date.now
  }
});

// Middleware pour mettre à jour le résumé avant chaque sauvegarde
projectCashflowSchema.pre('save', function(next) {
  if (this.isModified('transactions')) {
    let totalIncome = 0;
    let totalExpense = 0;
    let balance = 0; // Start from 0, not initialBudget
    
    // Calculer les totaux et le solde
    this.transactions.forEach(transaction => {
      if (transaction.type === 'income') {
        totalIncome += transaction.amount;
        balance += transaction.amount;
      } else if (transaction.type === 'expense') {
        totalExpense += transaction.amount;
        balance -= transaction.amount;
      }
      transaction.balance = balance;
    });
    
    this.summary.totalIncome = totalIncome;
    this.summary.totalExpense = totalExpense;
    this.summary.currentBalance = balance;
  }
  
  this.updatedAt = Date.now();
  next();
});

// Index pour améliorer les performances (projectId a déjà un index unique)
projectCashflowSchema.index({ status: 1 });
projectCashflowSchema.index({ createdAt: -1 });

module.exports = mongoose.models.ProjectCashflow || mongoose.model('ProjectCashflow', projectCashflowSchema);
