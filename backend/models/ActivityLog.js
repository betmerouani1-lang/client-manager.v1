// models/ActivityLog.js
/**
 * Activity Log Model - Professional audit logging system
 * Tracks all user actions for security and compliance
 */
const mongoose = require('mongoose');

const activityLogSchema = new mongoose.Schema({
  // Timestamp
  timestamp: { 
    type: Date, 
    default: Date.now,
    index: true 
  },

  // User information
  user: {
    id: { type: mongoose.Schema.Types.ObjectId, default: null },
    username: { type: String, required: true },
    role: { type: String, enum: ['admin', 'architect', 'system'], required: true },
    fullName: { type: String, default: '' }
  },

  // Action details
  action: {
    type: { 
      type: String, 
      required: true,
      enum: [
        // Authentication
        'LOGIN_SUCCESS', 'LOGIN_FAILED', 'LOGOUT', 'PASSWORD_CHANGE',
        // Projects
        'PROJECT_CREATE', 'PROJECT_UPDATE', 'PROJECT_DELETE', 'PROJECT_COMPLETE',
        'PROJECT_TRANSFER', 'PROJECT_PAYMENT_ADD', 'PROJECT_PAYMENT_DELETE',
        // Clients
        'CLIENT_CREATE', 'CLIENT_UPDATE', 'CLIENT_DELETE',
        'CLIENT_DOCUMENT_UPLOAD', 'CLIENT_DOCUMENT_DELETE',
        // Architects
        'ARCHITECT_CREATE', 'ARCHITECT_UPDATE', 'ARCHITECT_DELETE',
        'ARCHITECT_PASSWORD_RESET',
        // Suivis Chantier
        'CASHFLOW_CREATE', 'CASHFLOW_UPDATE', 'CASHFLOW_DELETE', 'CASHFLOW_STATUS_CHANGE',
        'CASHFLOW_TRANSACTION_ADD', 'CASHFLOW_TRANSACTION_DELETE',
        'CASHFLOW_DOCUMENT_UPLOAD', 'CASHFLOW_DOCUMENT_DELETE',
        // Plans/Codification
        'PLAN_CREATE', 'PLAN_UPDATE', 'PLAN_DELETE', 'PLAN_STATUS_CHANGE',
        // Settings
        'SETTINGS_UPDATE', 'STORAGE_PATH_CHANGE',
        // Data operations
        'DATA_EXPORT', 'DATA_IMPORT', 'DATA_BACKUP',
        // System
        'SYSTEM_ERROR', 'SYSTEM_START', 'SYSTEM_STOP'
      ]
    },
    category: {
      type: String,
      enum: ['auth', 'project', 'client', 'architect', 'cashflow', 'plan', 'settings', 'data', 'system'],
      required: true
    },
    description: { type: String, required: true }
  },

  // Target entity
  target: {
    type: { type: String }, // 'project', 'client', 'architect', etc.
    id: { type: mongoose.Schema.Types.ObjectId, default: null },
    name: { type: String, default: '' }
  },

  // Additional details
  details: {
    oldValue: { type: mongoose.Schema.Types.Mixed },
    newValue: { type: mongoose.Schema.Types.Mixed },
    changes: [{ field: String, from: mongoose.Schema.Types.Mixed, to: mongoose.Schema.Types.Mixed }],
    metadata: { type: mongoose.Schema.Types.Mixed }
  },

  // Request information
  request: {
    ip: { type: String },
    userAgent: { type: String },
    method: { type: String },
    path: { type: String }
  },

  // Result
  status: {
    type: String,
    enum: ['success', 'failed', 'warning'],
    default: 'success'
  },
  errorMessage: { type: String, default: null },

  // Flags
  isImportant: { type: Boolean, default: false }, // Flag critical actions
  isReviewed: { type: Boolean, default: false }   // Admin reviewed flag
}, {
  collection: 'activityLogs',
  timestamps: false
});

// Indexes for performance
activityLogSchema.index({ 'user.username': 1 });
activityLogSchema.index({ 'user.role': 1 });
activityLogSchema.index({ 'action.type': 1 });
activityLogSchema.index({ 'action.category': 1 });
activityLogSchema.index({ status: 1 });
activityLogSchema.index({ timestamp: -1, 'action.category': 1 });

// TTL index - automatically delete logs older than 1 year (365 days)
// Remove or adjust this if you need to keep logs longer
// activityLogSchema.index({ timestamp: 1 }, { expireAfterSeconds: 31536000 });

// Static methods
activityLogSchema.statics.getRecentActivity = function(limit = 50) {
  return this.find()
    .sort({ timestamp: -1 })
    .limit(limit)
    .lean();
};

activityLogSchema.statics.getByUser = function(username, limit = 100) {
  return this.find({ 'user.username': username })
    .sort({ timestamp: -1 })
    .limit(limit)
    .lean();
};

activityLogSchema.statics.getByCategory = function(category, limit = 100) {
  return this.find({ 'action.category': category })
    .sort({ timestamp: -1 })
    .limit(limit)
    .lean();
};

activityLogSchema.statics.getByDateRange = function(startDate, endDate) {
  return this.find({
    timestamp: { $gte: startDate, $lte: endDate }
  })
    .sort({ timestamp: -1 })
    .lean();
};

activityLogSchema.statics.getFailedActions = function(limit = 100) {
  return this.find({ status: 'failed' })
    .sort({ timestamp: -1 })
    .limit(limit)
    .lean();
};

activityLogSchema.statics.getStats = async function(days = 30) {
  const startDate = new Date();
  startDate.setDate(startDate.getDate() - days);

  const stats = await this.aggregate([
    { $match: { timestamp: { $gte: startDate } } },
    {
      $group: {
        _id: {
          category: '$action.category',
          status: '$status'
        },
        count: { $sum: 1 }
      }
    }
  ]);

  return stats;
};

module.exports = mongoose.models.ActivityLog || mongoose.model('ActivityLog', activityLogSchema);
