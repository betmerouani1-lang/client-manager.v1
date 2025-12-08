// utils/activityLogger.js
/**
 * Professional Activity Logger Service
 * Centralized logging for all application actions
 */
const ActivityLog = require('../models/ActivityLog');

/**
 * Action type definitions with categories
 */
const ACTION_TYPES = {
  // Authentication
  LOGIN_SUCCESS: { category: 'auth', description: 'Connexion réussie' },
  LOGIN_FAILED: { category: 'auth', description: 'Échec de connexion', important: true },
  LOGOUT: { category: 'auth', description: 'Déconnexion' },
  PASSWORD_CHANGE: { category: 'auth', description: 'Mot de passe modifié', important: true },

  // Projects
  PROJECT_CREATE: { category: 'project', description: 'Projet créé' },
  PROJECT_UPDATE: { category: 'project', description: 'Projet modifié' },
  PROJECT_DELETE: { category: 'project', description: 'Projet supprimé', important: true },
  PROJECT_COMPLETE: { category: 'project', description: 'Projet terminé' },
  PROJECT_TRANSFER: { category: 'project', description: 'Projet transféré', important: true },
  PROJECT_PAYMENT_ADD: { category: 'project', description: 'Paiement ajouté' },
  PROJECT_PAYMENT_DELETE: { category: 'project', description: 'Paiement supprimé', important: true },

  // Clients
  CLIENT_CREATE: { category: 'client', description: 'Client créé' },
  CLIENT_UPDATE: { category: 'client', description: 'Client modifié' },
  CLIENT_DELETE: { category: 'client', description: 'Client supprimé', important: true },
  CLIENT_DOCUMENT_UPLOAD: { category: 'client', description: 'Document client uploadé' },
  CLIENT_DOCUMENT_DELETE: { category: 'client', description: 'Document client supprimé' },

  // Architects
  ARCHITECT_CREATE: { category: 'architect', description: 'Architecte créé' },
  ARCHITECT_UPDATE: { category: 'architect', description: 'Architecte modifié' },
  ARCHITECT_DELETE: { category: 'architect', description: 'Architecte supprimé', important: true },
  ARCHITECT_PASSWORD_RESET: { category: 'architect', description: 'Mot de passe architecte réinitialisé', important: true },

  // Suivis Chantier
  CASHFLOW_CREATE: { category: 'cashflow', description: 'Suivi chantier créé' },
  CASHFLOW_UPDATE: { category: 'cashflow', description: 'Suivi chantier modifié' },
  CASHFLOW_DELETE: { category: 'cashflow', description: 'Suivi chantier supprimé', important: true },
  CASHFLOW_STATUS_CHANGE: { category: 'cashflow', description: 'Statut suivi chantier modifié' },
  CASHFLOW_TRANSACTION_ADD: { category: 'cashflow', description: 'Transaction ajoutée' },
  CASHFLOW_TRANSACTION_DELETE: { category: 'cashflow', description: 'Transaction supprimée' },
  CASHFLOW_DOCUMENT_UPLOAD: { category: 'cashflow', description: 'Justificatif uploadé' },
  CASHFLOW_DOCUMENT_DELETE: { category: 'cashflow', description: 'Justificatif supprimé' },

  // Plans/Codification
  PLAN_CREATE: { category: 'plan', description: 'Code de plan généré' },
  PLAN_UPDATE: { category: 'plan', description: 'Plan modifié' },
  PLAN_DELETE: { category: 'plan', description: 'Plan supprimé', important: true },
  PLAN_STATUS_CHANGE: { category: 'plan', description: 'Statut du plan modifié' },

  // Settings
  SETTINGS_UPDATE: { category: 'settings', description: 'Paramètres modifiés', important: true },
  STORAGE_PATH_CHANGE: { category: 'settings', description: 'Chemin de stockage modifié', important: true },

  // Data operations
  DATA_EXPORT: { category: 'data', description: 'Données exportées' },
  DATA_IMPORT: { category: 'data', description: 'Données importées', important: true },
  DATA_BACKUP: { category: 'data', description: 'Sauvegarde créée' },

  // System
  SYSTEM_ERROR: { category: 'system', description: 'Erreur système', important: true },
  SYSTEM_START: { category: 'system', description: 'Système démarré' },
  SYSTEM_STOP: { category: 'system', description: 'Système arrêté' }
};

/**
 * Extract user info from request
 */
function extractUserInfo(req) {
  if (!req || !req.user) {
    return {
      id: null,
      username: 'system',
      role: 'system',
      fullName: 'Système'
    };
  }

  return {
    id: req.user.id || req.user._id || null,
    username: req.user.username || req.user.email || 'unknown',
    role: req.user.role || 'unknown',
    fullName: req.user.fullName || req.user.name || req.user.firstName || ''
  };
}

/**
 * Extract request info
 */
function extractRequestInfo(req) {
  if (!req) return {};

  // Get real IP (handle proxies)
  const ip = req.headers['x-forwarded-for']?.split(',')[0]?.trim() ||
             req.headers['x-real-ip'] ||
             req.connection?.remoteAddress ||
             req.socket?.remoteAddress ||
             'unknown';

  return {
    ip,
    userAgent: req.headers['user-agent'] || 'unknown',
    method: req.method,
    path: req.originalUrl || req.path
  };
}

/**
 * Main logging function
 * @param {Object} options - Logging options
 * @param {string} options.actionType - Action type from ACTION_TYPES
 * @param {Object} options.req - Express request object (optional)
 * @param {Object} options.user - User info override (optional)
 * @param {Object} options.target - Target entity { type, id, name }
 * @param {Object} options.details - Additional details { oldValue, newValue, changes, metadata }
 * @param {string} options.status - 'success', 'failed', 'warning'
 * @param {string} options.errorMessage - Error message if failed
 * @param {string} options.customDescription - Override default description
 */
async function log(options) {
  try {
    const {
      actionType,
      req = null,
      user = null,
      target = {},
      details = {},
      status = 'success',
      errorMessage = null,
      customDescription = null
    } = options;

    // Get action definition
    const actionDef = ACTION_TYPES[actionType];
    if (!actionDef) {
      console.warn(`[ActivityLogger] Unknown action type: ${actionType}`);
      return null;
    }

    // Build log entry
    const logEntry = new ActivityLog({
      user: user || extractUserInfo(req),
      action: {
        type: actionType,
        category: actionDef.category,
        description: customDescription || actionDef.description
      },
      target: {
        type: target.type || null,
        id: target.id || null,
        name: target.name || ''
      },
      details: {
        oldValue: details.oldValue || null,
        newValue: details.newValue || null,
        changes: details.changes || [],
        metadata: details.metadata || null
      },
      request: extractRequestInfo(req),
      status,
      errorMessage,
      isImportant: actionDef.important || status === 'failed'
    });

    await logEntry.save();

    // Console log for debugging (can be removed in production)
    const icon = status === 'success' ? '✅' : status === 'failed' ? '❌' : '⚠️';
    console.log(`[ActivityLog] ${icon} ${actionType} by ${logEntry.user.username} - ${logEntry.action.description}`);

    return logEntry;
  } catch (err) {
    // Don't throw - logging should never break the app
    console.error('[ActivityLogger] Failed to save log:', err.message);
    return null;
  }
}

/**
 * Convenience methods for common actions
 */
const logger = {
  log,

  // Authentication
  loginSuccess: (req, user) => log({
    actionType: 'LOGIN_SUCCESS',
    req,
    user: { id: user._id, username: user.username || user.email, role: user.role, fullName: user.fullName || user.firstName || '' }
  }),

  loginFailed: (req, username, reason) => log({
    actionType: 'LOGIN_FAILED',
    req,
    user: { id: null, username, role: 'unknown', fullName: '' },
    status: 'failed',
    errorMessage: reason,
    details: { metadata: { attemptedUsername: username } }
  }),

  logout: (req) => log({ actionType: 'LOGOUT', req }),

  passwordChange: (req, targetUser) => log({
    actionType: 'PASSWORD_CHANGE',
    req,
    target: { type: 'user', id: targetUser._id, name: targetUser.username || targetUser.firstName }
  }),

  // Projects
  projectCreate: (req, project) => log({
    actionType: 'PROJECT_CREATE',
    req,
    target: { type: 'project', id: project._id, name: project.name },
    details: { newValue: { name: project.name, totalCost: project.totalCost, client: project.client } }
  }),

  projectUpdate: (req, project, changes) => log({
    actionType: 'PROJECT_UPDATE',
    req,
    target: { type: 'project', id: project._id, name: project.name },
    details: { changes }
  }),

  projectDelete: (req, project) => log({
    actionType: 'PROJECT_DELETE',
    req,
    target: { type: 'project', id: project._id, name: project.name }
  }),

  projectComplete: (req, project) => log({
    actionType: 'PROJECT_COMPLETE',
    req,
    target: { type: 'project', id: project._id, name: project.name }
  }),

  projectTransfer: (req, project, fromArchitect, toArchitect) => log({
    actionType: 'PROJECT_TRANSFER',
    req,
    target: { type: 'project', id: project._id, name: project.name },
    details: { 
      oldValue: { architect: fromArchitect },
      newValue: { architect: toArchitect }
    }
  }),

  projectPaymentAdd: (req, project, payment) => log({
    actionType: 'PROJECT_PAYMENT_ADD',
    req,
    target: { type: 'project', id: project._id, name: project.name },
    details: { newValue: { amount: payment.amount, note: payment.note } }
  }),

  projectPaymentDelete: (req, project, payment) => log({
    actionType: 'PROJECT_PAYMENT_DELETE',
    req,
    target: { type: 'project', id: project._id, name: project.name },
    details: { oldValue: { amount: payment.amount } }
  }),

  // Clients
  clientCreate: (req, client) => log({
    actionType: 'CLIENT_CREATE',
    req,
    target: { type: 'client', id: client._id, name: `${client.firstName} ${client.lastName}` }
  }),

  clientUpdate: (req, client, changes) => log({
    actionType: 'CLIENT_UPDATE',
    req,
    target: { type: 'client', id: client._id, name: `${client.firstName} ${client.lastName}` },
    details: { changes }
  }),

  clientDelete: (req, client) => log({
    actionType: 'CLIENT_DELETE',
    req,
    target: { type: 'client', id: client._id, name: `${client.firstName} ${client.lastName}` }
  }),

  clientDocumentUpload: (req, client, docType) => log({
    actionType: 'CLIENT_DOCUMENT_UPLOAD',
    req,
    target: { type: 'client', id: client._id, name: `${client.firstName} ${client.lastName}` },
    details: { metadata: { documentType: docType } }
  }),

  clientDocumentDelete: (req, client, docType) => log({
    actionType: 'CLIENT_DOCUMENT_DELETE',
    req,
    target: { type: 'client', id: client._id, name: `${client.firstName} ${client.lastName}` },
    details: { metadata: { documentType: docType } }
  }),

  // Architects
  architectCreate: (req, architect) => log({
    actionType: 'ARCHITECT_CREATE',
    req,
    target: { type: 'architect', id: architect._id, name: architect.firstName }
  }),

  architectUpdate: (req, architect, changes) => log({
    actionType: 'ARCHITECT_UPDATE',
    req,
    target: { type: 'architect', id: architect._id, name: architect.firstName },
    details: { changes }
  }),

  architectDelete: (req, architect) => log({
    actionType: 'ARCHITECT_DELETE',
    req,
    target: { type: 'architect', id: architect._id, name: architect.firstName }
  }),

  architectPasswordReset: (req, architect) => log({
    actionType: 'ARCHITECT_PASSWORD_RESET',
    req,
    target: { type: 'architect', id: architect._id, name: architect.firstName }
  }),

  // Cashflows
  cashflowCreate: (req, cashflow, projectName) => log({
    actionType: 'CASHFLOW_CREATE',
    req,
    target: { type: 'cashflow', id: cashflow._id, name: projectName }
  }),

  cashflowUpdate: (req, cashflow, projectName, changes) => log({
    actionType: 'CASHFLOW_UPDATE',
    req,
    target: { type: 'cashflow', id: cashflow._id, name: projectName },
    details: { changes }
  }),

  cashflowDelete: (req, cashflow, projectName) => log({
    actionType: 'CASHFLOW_DELETE',
    req,
    target: { type: 'cashflow', id: cashflow._id, name: projectName }
  }),

  cashflowStatusChange: (req, cashflow, projectName, oldStatus, newStatus) => log({
    actionType: 'CASHFLOW_STATUS_CHANGE',
    req,
    target: { type: 'cashflow', id: cashflow._id, name: projectName },
    details: { oldValue: { status: oldStatus }, newValue: { status: newStatus } }
  }),

  cashflowTransactionAdd: (req, cashflow, projectName, transaction) => log({
    actionType: 'CASHFLOW_TRANSACTION_ADD',
    req,
    target: { type: 'cashflow', id: cashflow._id, name: projectName },
    details: { newValue: { type: transaction.type, amount: transaction.amount } }
  }),

  // Plans
  planCreate: (req, plan) => log({
    actionType: 'PLAN_CREATE',
    req,
    target: { type: 'plan', id: plan._id, name: plan.generatedCode },
    details: { newValue: { code: plan.generatedCode, projectCode: plan.projectCode } }
  }),

  planStatusChange: (req, plan, changes) => log({
    actionType: 'PLAN_STATUS_CHANGE',
    req,
    target: { type: 'plan', id: plan._id, name: plan.generatedCode },
    details: { changes }
  }),

  planDelete: (req, plan) => log({
    actionType: 'PLAN_DELETE',
    req,
    target: { type: 'plan', id: plan._id, name: plan.generatedCode }
  }),

  // Settings
  settingsUpdate: (req, setting, oldValue, newValue) => log({
    actionType: 'SETTINGS_UPDATE',
    req,
    target: { type: 'settings', name: setting },
    details: { oldValue, newValue }
  }),

  storagePathChange: (req, oldPath, newPath) => log({
    actionType: 'STORAGE_PATH_CHANGE',
    req,
    details: { oldValue: { path: oldPath }, newValue: { path: newPath } }
  }),

  // Data
  dataExport: (req, exportType) => log({
    actionType: 'DATA_EXPORT',
    req,
    details: { metadata: { exportType } }
  }),

  // System
  systemError: (error, context) => log({
    actionType: 'SYSTEM_ERROR',
    status: 'failed',
    errorMessage: error.message,
    details: { metadata: { context, stack: error.stack } }
  }),

  systemStart: () => log({
    actionType: 'SYSTEM_START',
    user: { id: null, username: 'system', role: 'system', fullName: 'Système' }
  }),

  systemStop: () => log({
    actionType: 'SYSTEM_STOP',
    user: { id: null, username: 'system', role: 'system', fullName: 'Système' }
  })
};

module.exports = logger;
