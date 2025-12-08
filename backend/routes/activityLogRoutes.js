// routes/activityLogRoutes.js
/**
 * Activity Log API Routes
 * Professional audit log access with filtering, pagination, and export
 */
const express = require('express');
const router = express.Router();
const ActivityLog = require('../models/ActivityLog');
const { authenticate, requireAdmin } = require('../middleware/auth');
const ExcelJS = require('exceljs');

// All routes require admin authentication
router.use(authenticate);
router.use(requireAdmin);

/**
 * GET /api/activity-logs
 * Get activity logs with filtering and pagination
 */
router.get('/', async (req, res) => {
  try {
    const {
      page = 1,
      limit = 50,
      category,
      actionType,
      username,
      status,
      startDate,
      endDate,
      search,
      important
    } = req.query;

    // Build filter
    const filter = {};

    if (category) {
      filter['action.category'] = category;
    }

    if (actionType) {
      filter['action.type'] = actionType;
    }

    if (username) {
      filter['user.username'] = new RegExp(username, 'i');
    }

    if (status) {
      filter.status = status;
    }

    if (important === 'true') {
      filter.isImportant = true;
    }

    if (startDate || endDate) {
      filter.timestamp = {};
      if (startDate) {
        filter.timestamp.$gte = new Date(startDate);
      }
      if (endDate) {
        const end = new Date(endDate);
        end.setHours(23, 59, 59, 999);
        filter.timestamp.$lte = end;
      }
    }

    if (search) {
      const searchRegex = new RegExp(search, 'i');
      filter.$or = [
        { 'user.username': searchRegex },
        { 'user.fullName': searchRegex },
        { 'action.description': searchRegex },
        { 'target.name': searchRegex }
      ];
    }

    // Execute query
    const skip = (parseInt(page) - 1) * parseInt(limit);
    
    const [logs, total] = await Promise.all([
      ActivityLog.find(filter)
        .sort({ timestamp: -1 })
        .skip(skip)
        .limit(parseInt(limit))
        .lean(),
      ActivityLog.countDocuments(filter)
    ]);

    res.json({
      logs,
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total,
        pages: Math.ceil(total / parseInt(limit))
      }
    });
  } catch (err) {
    console.error('Error fetching activity logs:', err);
    res.status(500).json({ error: 'Erreur lors de la récupération des journaux' });
  }
});

/**
 * GET /api/activity-logs/stats
 * Get activity statistics for dashboard
 */
router.get('/stats', async (req, res) => {
  try {
    const { days = 30 } = req.query;
    const startDate = new Date();
    startDate.setDate(startDate.getDate() - parseInt(days));

    // Get counts by category
    const categoryStats = await ActivityLog.aggregate([
      { $match: { timestamp: { $gte: startDate } } },
      {
        $group: {
          _id: '$action.category',
          count: { $sum: 1 }
        }
      },
      { $sort: { count: -1 } }
    ]);

    // Get counts by status
    const statusStats = await ActivityLog.aggregate([
      { $match: { timestamp: { $gte: startDate } } },
      {
        $group: {
          _id: '$status',
          count: { $sum: 1 }
        }
      }
    ]);

    // Get daily activity
    const dailyActivity = await ActivityLog.aggregate([
      { $match: { timestamp: { $gte: startDate } } },
      {
        $group: {
          _id: {
            $dateToString: { format: '%Y-%m-%d', date: '$timestamp' }
          },
          count: { $sum: 1 }
        }
      },
      { $sort: { _id: 1 } }
    ]);

    // Get top users
    const topUsers = await ActivityLog.aggregate([
      { $match: { timestamp: { $gte: startDate } } },
      {
        $group: {
          _id: '$user.username',
          count: { $sum: 1 },
          role: { $first: '$user.role' }
        }
      },
      { $sort: { count: -1 } },
      { $limit: 10 }
    ]);

    // Get recent important actions
    const importantActions = await ActivityLog.find({
      isImportant: true,
      timestamp: { $gte: startDate }
    })
      .sort({ timestamp: -1 })
      .limit(10)
      .lean();

    // Get failed actions count
    const failedCount = await ActivityLog.countDocuments({
      status: 'failed',
      timestamp: { $gte: startDate }
    });

    // Total counts
    const totalLogs = await ActivityLog.countDocuments({ timestamp: { $gte: startDate } });
    const totalAllTime = await ActivityLog.countDocuments();

    res.json({
      period: { days: parseInt(days), startDate },
      summary: {
        total: totalLogs,
        totalAllTime,
        failed: failedCount,
        successRate: totalLogs > 0 ? (((totalLogs - failedCount) / totalLogs) * 100).toFixed(1) : 100
      },
      byCategory: categoryStats,
      byStatus: statusStats,
      dailyActivity,
      topUsers,
      importantActions
    });
  } catch (err) {
    console.error('Error fetching stats:', err);
    res.status(500).json({ error: 'Erreur lors de la récupération des statistiques' });
  }
});

/**
 * GET /api/activity-logs/export
 * Export logs to Excel
 */
router.get('/export', async (req, res) => {
  try {
    const { startDate, endDate, category, format = 'xlsx' } = req.query;

    // Build filter
    const filter = {};
    if (startDate || endDate) {
      filter.timestamp = {};
      if (startDate) filter.timestamp.$gte = new Date(startDate);
      if (endDate) {
        const end = new Date(endDate);
        end.setHours(23, 59, 59, 999);
        filter.timestamp.$lte = end;
      }
    }
    if (category) {
      filter['action.category'] = category;
    }

    // Get logs (limit to 10000 for performance)
    const logs = await ActivityLog.find(filter)
      .sort({ timestamp: -1 })
      .limit(10000)
      .lean();

    if (format === 'json') {
      res.setHeader('Content-Disposition', 'attachment; filename=activity-logs.json');
      res.setHeader('Content-Type', 'application/json');
      return res.json(logs);
    }

    // Create Excel workbook
    const workbook = new ExcelJS.Workbook();
    workbook.creator = 'BET.Merouani Manager';
    workbook.created = new Date();

    const worksheet = workbook.addWorksheet('Journal d\'activité', {
      headerFooter: {
        firstHeader: 'Journal d\'activité - BET.Merouani Manager'
      }
    });

    // Define columns
    worksheet.columns = [
      { header: 'Date/Heure', key: 'timestamp', width: 20 },
      { header: 'Utilisateur', key: 'username', width: 15 },
      { header: 'Rôle', key: 'role', width: 12 },
      { header: 'Catégorie', key: 'category', width: 12 },
      { header: 'Action', key: 'action', width: 30 },
      { header: 'Cible', key: 'target', width: 25 },
      { header: 'Statut', key: 'status', width: 10 },
      { header: 'IP', key: 'ip', width: 15 },
      { header: 'Détails', key: 'details', width: 40 }
    ];

    // Style header row
    worksheet.getRow(1).font = { bold: true };
    worksheet.getRow(1).fill = {
      type: 'pattern',
      pattern: 'solid',
      fgColor: { argb: 'FF4F46E5' }
    };
    worksheet.getRow(1).font = { bold: true, color: { argb: 'FFFFFFFF' } };

    // Add data rows
    logs.forEach(log => {
      const row = worksheet.addRow({
        timestamp: new Date(log.timestamp).toLocaleString('fr-FR'),
        username: log.user?.username || '',
        role: log.user?.role || '',
        category: log.action?.category || '',
        action: log.action?.description || '',
        target: log.target?.name || '',
        status: log.status === 'success' ? 'Succès' : log.status === 'failed' ? 'Échec' : 'Avertissement',
        ip: log.request?.ip || '',
        details: log.errorMessage || JSON.stringify(log.details?.metadata || '').substring(0, 100)
      });

      // Color code status
      const statusCell = row.getCell('status');
      if (log.status === 'failed') {
        statusCell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFEF4444' } };
        statusCell.font = { color: { argb: 'FFFFFFFF' } };
      } else if (log.status === 'success') {
        statusCell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF22C55E' } };
        statusCell.font = { color: { argb: 'FFFFFFFF' } };
      }
    });

    // Set response headers
    const filename = `journal-activite-${new Date().toISOString().split('T')[0]}.xlsx`;
    res.setHeader('Content-Disposition', `attachment; filename=${filename}`);
    res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');

    // Send file
    await workbook.xlsx.write(res);
    res.end();

  } catch (err) {
    console.error('Error exporting logs:', err);
    res.status(500).json({ error: 'Erreur lors de l\'export' });
  }
});

/**
 * GET /api/activity-logs/:id
 * Get single log entry details
 */
router.get('/:id', async (req, res) => {
  try {
    const log = await ActivityLog.findById(req.params.id).lean();
    if (!log) {
      return res.status(404).json({ error: 'Entrée non trouvée' });
    }
    res.json(log);
  } catch (err) {
    console.error('Error fetching log:', err);
    res.status(500).json({ error: 'Erreur lors de la récupération' });
  }
});

/**
 * PUT /api/activity-logs/:id/review
 * Mark log as reviewed
 */
router.put('/:id/review', async (req, res) => {
  try {
    const log = await ActivityLog.findByIdAndUpdate(
      req.params.id,
      { isReviewed: true },
      { new: true }
    );
    if (!log) {
      return res.status(404).json({ error: 'Entrée non trouvée' });
    }
    res.json(log);
  } catch (err) {
    console.error('Error updating log:', err);
    res.status(500).json({ error: 'Erreur lors de la mise à jour' });
  }
});

/**
 * DELETE /api/activity-logs/cleanup
 * Delete old logs (older than specified days)
 */
router.delete('/cleanup', async (req, res) => {
  try {
    const { olderThanDays = 365 } = req.query;
    const cutoffDate = new Date();
    cutoffDate.setDate(cutoffDate.getDate() - parseInt(olderThanDays));

    const result = await ActivityLog.deleteMany({
      timestamp: { $lt: cutoffDate }
    });

    res.json({
      message: `${result.deletedCount} entrées supprimées`,
      deletedCount: result.deletedCount,
      cutoffDate
    });
  } catch (err) {
    console.error('Error cleaning up logs:', err);
    res.status(500).json({ error: 'Erreur lors du nettoyage' });
  }
});

module.exports = router;
