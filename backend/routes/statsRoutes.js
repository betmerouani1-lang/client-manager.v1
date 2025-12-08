// client-manager/routes/statsRoutes.js
const express = require('express');
const router = express.Router();
const path = require('path');
const { getAppPath, paths } = require('../utils/paths');
const Project = require(path.join(paths.models, 'Project'));

router.get('/director/summary', async (req, res) => {
  try {
    const projects = await Project.find();
    
    let totalProjects = 0;
    let completedProjects = 0;
    let totalRevenue = 0;
    let totalOutstanding = 0;

    projects.forEach(p => {
      const totalCost = parseFloat(p.totalCost) || 0;
      const paid = Array.isArray(p.payments)
        ? p.payments.reduce((sum, pay) => sum + (parseFloat(pay.amount) || 0), 0)
        : 0;
      
      totalProjects++;
      if (p.completed) completedProjects++;
      totalRevenue += totalCost;
      totalOutstanding += (totalCost - paid);
    });

    res.json({
      totalProjects,
      completedProjects,
      activeProjects: totalProjects - completedProjects,
      totalRevenue: Math.round(totalRevenue),
      totalOutstanding: Math.round(totalOutstanding)
    });
  } catch (err) {
    console.error('Summary error:', err);
    res.status(500).json({ error: 'Server error' });
  }
});

router.get('/director/architects', async (req, res) => {
  try {
    // ✅ Populate with firstName and lastName
    const projects = await Project.find().populate('architectId', 'firstName lastName');
    const statsMap = {};

    projects.forEach(p => {
      if (!p.architectId) return;

      const archId = p.architectId._id.toString();
      const totalCost = parseFloat(p.totalCost) || 0;
      const paid = Array.isArray(p.payments)
        ? p.payments.reduce((sum, pay) => sum + (parseFloat(pay.amount) || 0), 0)
        : 0;
      const remaining = totalCost - paid;

      if (!statsMap[archId]) {
        statsMap[archId] = {
          _id: archId,
          // ✅ Use firstName and lastName
          name: `${p.architectId.firstName || ''} ${p.architectId.lastName || ''}`.trim(),
          totalProjects: 0,
          ongoingProjects: 0,
          completedProjects: 0,
          totalIncome: 0,
          totalRemaining: 0
        };
      }

      statsMap[archId].totalProjects++;
      if (p.completed) {
        statsMap[archId].completedProjects++;
      } else {
        statsMap[archId].ongoingProjects++;
      }
      statsMap[archId].totalIncome += totalCost;
      statsMap[archId].totalRemaining += remaining;
    });

    const result = Object.values(statsMap).map(stat => ({
      ...stat,
      totalIncome: Math.round(stat.totalIncome),
      totalRemaining: Math.round(stat.totalRemaining)
    }));

    res.json(result);
  } catch (err) {
    console.error('Architect stats error:', err);
    res.status(500).json({ error: 'Server error' });
  }
});

router.get('/director/activeProjects', async (req, res) => {
  try {
    // ✅ Populate clients with firstName/lastName, architects with firstName/lastName
    const projects = await Project.find()
      .populate('clientId', 'firstName lastName')
      .populate('architectId', 'firstName lastName specialty');

    const active = projects
      .filter(p => !p.completed)
      .map(p => {
        const totalCost = parseFloat(p.totalCost) || 0;
        const paid = Array.isArray(p.payments)
          ? p.payments.reduce((sum, pay) => sum + (parseFloat(pay.amount) || 0), 0)
          : 0;
        
        return {
          _id: p._id,
          name: p.name,
          // ✅ Use firstName/lastName for client
          client: p.clientId ? `${p.clientId.firstName} ${p.clientId.lastName}`.trim() : '',
          // ✅ Use firstName/lastName for architect (removed specialty)
          architect: p.architectId ? `${p.architectId.firstName} ${p.architectId.lastName}`.trim() : '',
          totalCost: Math.round(totalCost),
          remainingBalance: Math.round(totalCost - paid)
        };
      });

    res.json(active);
  } catch (err) {
    console.error('Active projects error:', err);
    res.status(500).json({ error: 'Server error' });
  }
});

module.exports = router;