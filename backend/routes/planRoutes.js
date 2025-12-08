// routes/planRoutes.js
const express = require('express');
const router = express.Router();
const path = require('path');
const { getAppPath, paths } = require('../utils/paths');
const Plan = require(path.join(paths.models, 'Plan'));
const authenticate = require(getAppPath('middleware/auth'));
const activityLogger = require('../utils/activityLogger');

// Configuration data stored in memory (can be moved to DB if needed)
let planTypes = ['Architecture', 'GC', 'Electricity', 'Plumbing'];
let phases = [
  'ESQ - Esquisse',
  'APS - Avant-Projet Sommaire',
  'APD - Avant-Projet Définitif',
  'EXE - Exécution',
  'DET - Direction de l\'Exécution des Travaux',
  'DOE - Dossier des Ouvrages Exécutés'
];

// GET /api/plans/config
router.get('/config', authenticate, async (req, res) => {
  try {
    console.log('\n📋 ============ GET PLAN CONFIG ============');
    res.json({
      planTypes,
      phases
    });
    console.log('✅ Config sent');
    console.log('='.repeat(50) + '\n');
  } catch (err) {
    console.error('❌ Error:', err);
    console.log('='.repeat(50) + '\n');
    res.status(500).json({ error: err.message });
  }
});

// POST /api/plans/config/plan-types - Add new plan type
router.post('/config/plan-types', authenticate, async (req, res) => {
  try {
    const { planType } = req.body;
    if (!planType || !planType.trim()) {
      return res.status(400).json({ error: 'Plan type is required' });
    }
    if (planTypes.includes(planType)) {
      return res.status(400).json({ error: 'Plan type already exists' });
    }
    planTypes.push(planType);
    res.json({ planTypes });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// DELETE /api/plans/config/plan-types/:index - Remove plan type
router.delete('/config/plan-types/:index', authenticate, async (req, res) => {
  try {
    const index = parseInt(req.params.index);
    if (index < 0 || index >= planTypes.length) {
      return res.status(400).json({ error: 'Invalid index' });
    }
    planTypes.splice(index, 1);
    res.json({ planTypes });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST /api/plans/config/phases - Add new phase
router.post('/config/phases', authenticate, async (req, res) => {
  try {
    const { phase } = req.body;
    if (!phase || !phase.trim()) {
      return res.status(400).json({ error: 'Phase is required' });
    }
    if (phases.includes(phase)) {
      return res.status(400).json({ error: 'Phase already exists' });
    }
    phases.push(phase);
    res.json({ phases });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// DELETE /api/plans/config/phases/:index - Remove phase
router.delete('/config/phases/:index', authenticate, async (req, res) => {
  try {
    const index = parseInt(req.params.index);
    if (index < 0 || index >= phases.length) {
      return res.status(400).json({ error: 'Invalid index' });
    }
    phases.splice(index, 1);
    res.json({ phases });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST /api/plans/generate
router.post('/generate', authenticate, async (req, res) => {
  try {
    console.log('\n🎯 ============ GENERATE PLAN CODE ============');
    const { clientName, projectCode, planType, phase, architectName } = req.body;

    console.log('📋 Input:', { clientName, projectCode, planType, phase, architectName });

    if (!clientName || !projectCode || !planType || !phase || !architectName) {
      console.log('❌ Missing required fields');
      console.log('='.repeat(50) + '\n');
      return res.status(400).json({ error: 'All fields are required' });
    }

    // Retry loop to handle race conditions (duplicate key error)
    let attempts = 0;
    const maxAttempts = 3;
    let plan;
    let generatedCode;
    let planNumber;
    let version = 'A';

    while (attempts < maxAttempts) {
      try {
        // Count existing plans with same criteria to auto-increment plan number
        // Note: We count again inside the loop to get the latest count
        const count = await Plan.countDocuments({
          clientName: clientName.toUpperCase(),
          projectCode: projectCode.toUpperCase(),
          planType,
          phase
        });

        planNumber = String(count + 1 + attempts).padStart(2, '0'); // Increment if retrying

        // Generate abbreviations
        const clientInitials = clientName.split(' ').map(w => w[0]).join('').toUpperCase();
        const projectCodeAbbr = projectCode.substring(0, 4).toUpperCase();
        const planTypeAbbr = planType.substring(0, 4).toUpperCase();
        const phaseAbbr = phase.substring(0, 3).toUpperCase();
        const architectInitials = architectName.split(' ').map(w => w[0]).join('').toUpperCase();
        
        // Generate date code (MMYY format)
        const now = new Date();
        const dateCode = String(now.getMonth() + 1).padStart(2, '0') + String(now.getFullYear()).slice(-2);

        // Generate the code: Client-Project-Phase-Discipline-Number-Rev-Architect-Date
        generatedCode = `${clientInitials}-${projectCodeAbbr}-${phaseAbbr}-${planTypeAbbr}-${planNumber}-${version}-${architectInitials}-${dateCode}`;

        // Save to database
        plan = new Plan({
          clientName: clientName.toUpperCase(),
          projectCode: projectCode.toUpperCase(),
          planType,
          phase,
          planNumber,
          version,
          generatedCode,
          architectName: architectName.toUpperCase()
        });

        await plan.save();
        break; // Success, exit loop
      } catch (saveErr) {
        if (saveErr.code === 11000 && attempts < maxAttempts - 1) {
          console.warn(`⚠️ Duplicate plan code detected (${generatedCode}), retrying... (Attempt ${attempts + 1}/${maxAttempts})`);
          attempts++;
          // Small delay to reduce collision chance
          await new Promise(resolve => setTimeout(resolve, 100));
        } else {
          throw saveErr; // Re-throw if not a duplicate error or max attempts reached
        }
      }
    }

    console.log('✅ Plan code generated successfully');
    console.log('🔢 Code:', generatedCode);
    console.log('📊 Plan number:', planNumber);
    console.log('='.repeat(50) + '\n');

    // Log plan creation
    await activityLogger.planCreate(req, plan);

    res.status(201).json({
      plan,
      generatedCode,
      planNumber,
      version
    });
  } catch (err) {
    console.error('❌ Error generating code:', err);
    console.log('='.repeat(50) + '\n');
    res.status(500).json({ error: err.message });
  }
});

// GET /api/plans - Get all plans
router.get('/', authenticate, async (req, res) => {
  try {
    console.log('\n📋 ============ GET ALL PLANS ============');
    const plans = await Plan.find().sort({ timestamp: -1 });
    console.log('✅ Retrieved', plans.length, 'plans');
    console.log('='.repeat(50) + '\n');
    res.json({ plans });
  } catch (err) {
    console.error('❌ Error:', err);
    console.log('='.repeat(50) + '\n');
    res.status(500).json({ error: err.message });
  }
});

// GET /api/plans/search?q=term
router.get('/search', authenticate, async (req, res) => {
  try {
    console.log('\n🔍 ============ SEARCH PLANS ============');
    const query = req.query.q || '';
    console.log('🔎 Search term:', query);

    const searchRegex = new RegExp(query, 'i');
    const plans = await Plan.find({
      $or: [
        { clientName: searchRegex },
        { projectCode: searchRegex },
        { generatedCode: searchRegex },
        { architectName: searchRegex },
        { planType: searchRegex },
        { phase: searchRegex }
      ]
    }).sort({ timestamp: -1 });

    console.log('✅ Found', plans.length, 'matching plans');
    console.log('='.repeat(50) + '\n');
    res.json({ plans });
  } catch (err) {
    console.error('❌ Error:', err);
    console.log('='.repeat(50) + '\n');
    res.status(500).json({ error: err.message });
  }
});

// PUT /api/plans/:id - Update plan statuses
router.put('/:id', authenticate, async (req, res) => {
  try {
    console.log('\n✏️ ============ UPDATE PLAN STATUS ============');
    console.log('🆔 Plan ID:', req.params.id);
    console.log('📋 Updates:', req.body);

    const { paymentStatus, validationStatus, deliveryStatus, reserveStatus } = req.body;

    const updates = {};
    if (paymentStatus) updates.paymentStatus = paymentStatus;
    if (validationStatus) updates.validationStatus = validationStatus;
    if (deliveryStatus) updates.deliveryStatus = deliveryStatus;
    if (reserveStatus) updates.reserveStatus = reserveStatus;

    const plan = await Plan.findByIdAndUpdate(
      req.params.id,
      updates,
      { new: true }
    );

    if (!plan) {
      console.log('❌ Plan not found');
      console.log('='.repeat(50) + '\n');
      return res.status(404).json({ error: 'Plan not found' });
    }

    console.log('✅ Plan updated successfully');
    console.log('🔢 Code:', plan.generatedCode);
    console.log('='.repeat(50) + '\n');

    // Log plan status change
    await activityLogger.planStatusChange(req, plan, updates);

    res.json({ plan });
  } catch (err) {
    console.error('❌ Error:', err);
    console.log('='.repeat(50) + '\n');
    res.status(500).json({ error: err.message });
  }
});

// DELETE /api/plans/:id
router.delete('/:id', authenticate, async (req, res) => {
  try {
    console.log('\n🗑️ ============ DELETE PLAN ============');
    console.log('🆔 Plan ID:', req.params.id);

    const plan = await Plan.findById(req.params.id);

    if (!plan) {
      console.log('❌ Plan not found');
      console.log('='.repeat(50) + '\n');
      return res.status(404).json({ error: 'Plan not found' });
    }

    // Log plan deletion
    await activityLogger.planDelete(req, plan);

    await Plan.findByIdAndDelete(req.params.id);

    console.log('✅ Plan deleted successfully');
    console.log('🔢 Code:', plan.generatedCode);
    console.log('='.repeat(50) + '\n');

    res.json({ message: 'Plan deleted successfully' });
  } catch (err) {
    console.error('❌ Error:', err);
    console.log('='.repeat(50) + '\n');
    res.status(500).json({ error: err.message });
  }
});

// GET /api/plans/stats - Get statistics
router.get('/stats', authenticate, async (req, res) => {
  try {
    console.log('\n📊 ============ GET PLAN STATS ============');

    const [
      delivered,
      withReserves,
      paid,
      unpaid,
      validated,
      notValidated,
      total
    ] = await Promise.all([
      Plan.countDocuments({ deliveryStatus: 'Delivered' }),
      Plan.countDocuments({ reserveStatus: 'With Reserves' }),
      Plan.countDocuments({ paymentStatus: 'Paid' }),
      Plan.countDocuments({ paymentStatus: 'Not Paid' }),
      Plan.countDocuments({ validationStatus: 'Validated' }),
      Plan.countDocuments({ validationStatus: 'Not Validated' }),
      Plan.countDocuments()
    ]);

    const stats = {
      delivered,
      withReserves,
      paid,
      unpaid,
      validated,
      notValidated,
      total
    };

    console.log('✅ Stats:', stats);
    console.log('='.repeat(50) + '\n');

    res.json({ stats });
  } catch (err) {
    console.error('❌ Error:', err);
    console.log('='.repeat(50) + '\n');
    res.status(500).json({ error: err.message });
  }
});

// PUT /api/plans/link/:generatedCode - Link a plan to a project (by generated code)
router.put('/link/:generatedCode', authenticate, async (req, res) => {
  try {
    console.log('\n🔗 ============ LINK PLAN TO PROJECT ============');
    const { generatedCode } = req.params;
    const { projectId, projectName } = req.body;

    console.log('🔢 Generated Code:', generatedCode);
    console.log('🆔 Project ID:', projectId);
    console.log('📋 Project Name:', projectName);

    if (!projectId || !projectName) {
      console.log('❌ Missing project ID or name');
      console.log('='.repeat(50) + '\n');
      return res.status(400).json({ error: 'Project ID and name are required' });
    }

    const plan = await Plan.findOneAndUpdate(
      { generatedCode },
      { projectId, projectName },
      { new: true }
    );

    if (!plan) {
      console.log('❌ Plan not found');
      console.log('='.repeat(50) + '\n');
      return res.status(404).json({ error: 'Plan not found' });
    }

    console.log('✅ Plan linked to project successfully');
    console.log('='.repeat(50) + '\n');

    res.json({ plan });
  } catch (err) {
    console.error('❌ Error linking plan:', err);
    console.log('='.repeat(50) + '\n');
    res.status(500).json({ error: err.message });
  }
});

// GET /api/plans/by-project/:projectId - Get all plans for a project
router.get('/by-project/:projectId', authenticate, async (req, res) => {
  try {
    console.log('\n📋 ============ GET PLANS BY PROJECT ============');
    const { projectId } = req.params;
    console.log('🆔 Project ID:', projectId);

    const plans = await Plan.find({ projectId }).sort({ timestamp: -1 });

    console.log('✅ Found', plans.length, 'plans for project');
    console.log('='.repeat(50) + '\n');

    res.json({ plans });
  } catch (err) {
    console.error('❌ Error:', err);
    console.log('='.repeat(50) + '\n');
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
