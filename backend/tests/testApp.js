/**
 * Simplified app instance for testing
 * This avoids initializing storage, Sentry, and other production dependencies
 */

const express = require('express');
const cors = require('cors');

const app = express();

// Basic middleware
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ limit: '10mb', extended: true }));
app.use(cors());

// Import routes
const clientRoutes = require('../routes/clientRoutes');
const projectRoutes = require('../routes/projectRoutes');
const architectRoutes = require('../routes/architectRoutes');
const authRoutes = require('../routes/authRoutes');
const planRoutes = require('../routes/planRoutes');
const cashflowRoutes = require('../routes/cashflowRoutes');
const categoryRoutes = require('../routes/categoryRoutes');

// Import middleware
const authenticate = require('../middleware/auth');

// Public routes
app.use('/auth', authRoutes);

// Protected routes
app.use('/clients', authenticate, clientRoutes);
app.use('/projects', authenticate, projectRoutes);
app.use('/architects', authenticate, architectRoutes);
app.use('/api/plans', authenticate, planRoutes);
app.use('/api/cashflows', authenticate, cashflowRoutes);
app.use('/api/categories', categoryRoutes);

// Test route
app.get('/api/ping', (req, res) => {
    res.send('Test API working');
});

// Error handler
app.use((err, req, res, next) => {
    res.status(500).json({ error: err.message || 'Internal Server Error' });
});

module.exports = app;
