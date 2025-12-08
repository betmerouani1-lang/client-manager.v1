// routes/architectRoutes.js
const express = require('express');
const router = express.Router();
const path = require('path');
const { getAppPath, paths } = require('../utils/paths');
const Architect = require(path.join(paths.models, 'Architect'));
const managerAuth = require(getAppPath('middleware/managerAuth'));
const authenticate = require(getAppPath('middleware/auth'));
const activityLogger = require('../utils/activityLogger');

// Public: list all architects
router.get('/', async (req, res) => {
  try {
    const architects = await Architect.find();
    res.json(architects);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Manager-only: add new architect
router.post('/add', managerAuth, async (req, res) => {
  try {
    console.log('\n➕ ============ CREATE ARCHITECT ============');
    console.log('📋 Data:', req.body);
    
    const architect = new Architect(req.body);
    await architect.save();
    
    // Log architect creation
    await activityLogger.architectCreate(req, architect);
    
    console.log('✅ Architect created successfully');
    console.log('👤 Name:', `${architect.firstName} ${architect.lastName}`);
    console.log('🆔 ID:', architect._id);
    console.log('='.repeat(50) + '\n');
    
    res.status(201).json(architect);
  } catch (err) {
    console.error('❌ Add architect error:', err.message);
    console.log('='.repeat(50) + '\n');
    res.status(400).json({ error: err.message });
  }
});

// Public: get single architect by id
router.get('/:id', async (req, res) => {
  try {
    const architect = await Architect.findById(req.params.id);
    if (!architect) return res.status(404).json({ error: 'Architect not found' });
    res.json(architect);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Authenticated: record a payment (salary or advance)
router.post('/:id/payments', authenticate, async (req, res) => {
  try {
    console.log('\n💰 ============ ARCHITECT PAYMENT ============');
    const { amount, date, type, notes } = req.body;
    console.log('🆔 Architect ID:', req.params.id);
    console.log('💵 Amount:', amount, 'DA');
    console.log('📅 Date:', date);
    console.log('🏷️ Type:', type);
    
    if (typeof amount !== 'number' || !date || !['salary', 'advance'].includes(type)) {
      console.log('❌ Invalid payment data');
      console.log('='.repeat(50) + '\n');
      return res.status(400).json({ error: 'Invalid payment data' });
    }

    const architect = await Architect.findById(req.params.id);
    if (!architect) {
      console.log('❌ Architect not found');
      console.log('='.repeat(50) + '\n');
      return res.status(404).json({ error: 'Architect not found' });
    }

    console.log('👤 Architect:', `${architect.firstName} ${architect.lastName}`);

    architect.payments = architect.payments || [];
    architect.payments.push({ amount, date, type, notes });
    await architect.save();

    console.log('✅ Payment recorded successfully');
    console.log('📊 Total payments:', architect.payments.length);
    console.log('='.repeat(50) + '\n');

    res.status(201).json({ ok: true });
  } catch (err) {
    console.error('❌ Payment error:', err.message);
    console.log('='.repeat(50) + '\n');
    res.status(400).json({ error: err.message });
  }
});

// Authenticated: delete a payment by index
router.delete('/:id/payments/:index', authenticate, async (req, res) => {
  try {
    const idx = Number(req.params.index);
    const architect = await Architect.findById(req.params.id);
    if (!architect) return res.status(404).json({ error: 'Architect not found' });
    if (!Array.isArray(architect.payments) || idx < 0 || idx >= architect.payments.length) {
      return res.status(400).json({ error: 'Invalid payment index' });
    }
    architect.payments.splice(idx, 1);
    await architect.save();
    res.json({ ok: true });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// Authenticated: record an absence
router.post('/:id/absences', authenticate, async (req, res) => {
  try {
    const { date, reason } = req.body;
    if (!date) return res.status(400).json({ error: 'Date is required' });

    const architect = await Architect.findById(req.params.id);
    if (!architect) return res.status(404).json({ error: 'Architect not found' });

    architect.absences = architect.absences || [];
    architect.absences.push({ date, reason });
    await architect.save();
    res.status(201).json({ ok: true });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// Authenticated: delete an absence by index
router.delete('/:id/absences/:index', authenticate, async (req, res) => {
  try {
    const idx = Number(req.params.index);
    const architect = await Architect.findById(req.params.id);
    if (!architect) return res.status(404).json({ error: 'Architect not found' });
    if (!Array.isArray(architect.absences) || idx < 0 || idx >= architect.absences.length) {
      return res.status(400).json({ error: 'Invalid absence index' });
    }
    architect.absences.splice(idx, 1);
    await architect.save();
    res.json({ ok: true });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// Manager-only: update architect by id
router.put('/:id', managerAuth, async (req, res) => {
  try {
    const updated = await Architect.findByIdAndUpdate(
      req.params.id,
      req.body,
      { new: true }
    );
    if (!updated) return res.status(404).json({ error: 'Architect not found' });
    
    // Log architect update
    await activityLogger.architectUpdate(req, updated, req.body);
    
    res.json(updated);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// Manager-only: set architect password
router.put('/:id/password', managerAuth, async (req, res) => {
  try {
    const { password } = req.body;
    if (!password || password.length < 4) {
      return res.status(400).json({ error: 'Le mot de passe doit contenir au moins 4 caractères' });
    }

    const bcrypt = require('bcrypt');
    const hashedPassword = await bcrypt.hash(password, 10);

    const updated = await Architect.findByIdAndUpdate(
      req.params.id,
      { password: hashedPassword },
      { new: true }
    );

    if (!updated) {
      return res.status(404).json({ error: 'Architecte non trouvé' });
    }

    // Log password reset
    await activityLogger.architectPasswordReset(req, updated);

    console.log('🔐 Password set for architect:', updated.firstName, updated.lastName);
    res.json({ ok: true, message: 'Mot de passe défini avec succès' });
  } catch (err) {
    console.error('❌ Set password error:', err.message);
    res.status(400).json({ error: err.message });
  }
});

// Manager-only: delete architect by id
router.delete('/:id', managerAuth, async (req, res) => {
  try {
    const toDelete = await Architect.findById(req.params.id);
    if (!toDelete) return res.status(404).json({ error: 'Architect not found' });
    
    // Log architect deletion
    await activityLogger.architectDelete(req, toDelete);
    
    await Architect.findByIdAndDelete(req.params.id);
    res.json({ ok: true });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

module.exports = router;