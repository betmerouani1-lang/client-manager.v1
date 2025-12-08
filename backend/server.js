const path = require('path');
// Load .env from the same directory as server.js
require('dotenv').config({ path: path.join(__dirname, '.env') });
const express = require('express');
const cors = require('cors');
const compression = require('compression');
const helmet = require('helmet');
const Sentry = require('@sentry/node');
const connectDB = require('./config/db');

// Normalize MongoDB URI (accept both MONGO_URI and MONGODB_URI)
if (process.env.MONGODB_URI && !process.env.MONGO_URI) {
  process.env.MONGO_URI = process.env.MONGODB_URI;
}

// Validate required environment variables
const requiredEnvVars = ['MONGO_URI', 'JWT_SECRET', 'ADMIN_PASSWORD_HASH'];
const missingVars = requiredEnvVars.filter(varName => !process.env[varName]);
if (missingVars.length > 0 && process.env.NODE_ENV !== 'test') {
  console.error('❌ Missing required environment variables:', missingVars.join(', '));
  console.error('Please check your .env file');
  process.exit(1);
}

// Set up base directory for path resolution
const BASE_DIR = __dirname;

// Import storage config
const { STORAGE_DIR } = require('./config/storage');
const { initializeStorage, STORAGE_PATHS } = require('./config/storageStructure');

// Initialize storage structure
initializeStorage();

const app = express();

// Initialize Sentry (optional - only if DSN is provided)
if (process.env.SENTRY_DSN) {
  Sentry.init({
    dsn: process.env.SENTRY_DSN,
    environment: process.env.NODE_ENV || 'development',
    tracesSampleRate: 1.0,
  });
  app.use(Sentry.Handlers.requestHandler());
  app.use(Sentry.Handlers.tracingHandler());
  console.log('✅ Sentry error tracking initialized');
}
// Add security headers with helmet
app.use(helmet({
  contentSecurityPolicy: false, // Disable CSP for now (can be configured later)
  crossOriginEmbedderPolicy: false
}));

// Add compression middleware (gzip)
app.use(compression());

// Configure body parser for large files
app.use(express.json({ limit: '100mb' }));
app.use(express.urlencoded({ limit: '100mb', extended: true }));

// Configure CORS with whitelist
const allowedOrigins = [
  'http://localhost:3000',
  process.env.FRONTEND_URL
].filter(Boolean);

const corsOptions = {
  origin: (origin, callback) => {
    // Allow requests with no origin (like mobile apps, curl, Postman)
    if (!origin) return callback(null, true);

    if (allowedOrigins.includes(origin)) {
      callback(null, true);
    } else {
      callback(new Error('Not allowed by CORS'));
    }
  },
  credentials: true
};
app.use(cors(corsOptions));

// API Documentation with Swagger
const swaggerUi = require('swagger-ui-express');
const swaggerSpec = require('./config/swagger');
app.use('/api-docs', swaggerUi.serve, swaggerUi.setup(swaggerSpec));
console.log('📚 API documentation available at /api-docs');

// Serve client documents statically
app.use('/client-docs', express.static(STORAGE_DIR));

// Serve cashflow attachments statically (using centralized storage path)
const cashflowUploadsDir = STORAGE_PATHS.CASHFLOWS;
app.use('/uploads/cashflows', express.static(cashflowUploadsDir));
console.log('📎 Cashflow attachments served from:', cashflowUploadsDir);

// Serve static files from the React app in production
const buildPath = path.join(BASE_DIR, 'build');
if (process.env.NODE_ENV === 'production') {
  app.use(express.static(buildPath));
  console.log('✅ Serving static files from:', buildPath);
}

// Configure for large file uploads
app.use(express.raw({ limit: '100mb' }));

// Connect to MongoDB if not in test environment
if (process.env.NODE_ENV !== 'test') {
  console.log('🔄 Attempting to connect to MongoDB...');
  connectDB().then(() => {
    console.log('✅ MongoDB connection attempt finished.');
  }).catch((err) => {
    console.error('❌ MongoDB connection failed:', err);
  });
}

// Import route files
const clientRoutes = require('./routes/clientRoutes');
const projectRoutes = require('./routes/projectRoutes');
const statsRoutes = require('./routes/statsRoutes');
const architectRoutes = require('./routes/architectRoutes');
const logoRoutes = require('./routes/logoRoutes');
const configRoutes = require('./routes/configRoutes');
const authRoutes = require('./routes/authRoutes');
const backupRoutes = require('./routes/backupRoutes');
const databaseRoutes = require('./routes/databaseRoutes');
const storageRoutes = require('./routes/storageRoutes');
const documentConfigRoutes = require('./routes/documentConfigRoutes');
const planRoutes = require('./routes/planRoutes');
const projectDocumentRoutes = require('./routes/projectDocumentRoutes');
const cashflowRoutes = require('./routes/cashflowRoutes');
const categoryRoutes = require('./routes/categoryRoutes');
const licenseRoutes = require('./routes/licenseRoutes');
const activityLogRoutes = require('./routes/activityLogRoutes');

// Import middleware
const authenticate = require('./middleware/auth');

// Public routes (no auth needed)
app.use('/auth', authRoutes);
app.use('/api/director/logo', logoRoutes);
app.use('/api/stats', statsRoutes);
app.use('/', backupRoutes);
app.use('/api/config', configRoutes); // Config routes handle auth internally per endpoint
app.use('/api/license', licenseRoutes); // License routes - public for license checking

// Protected routes (require auth)
app.use('/projects', authenticate, projectRoutes);
app.use('/clients', authenticate, clientRoutes);
app.use('/architects', authenticate, architectRoutes);
app.use('/api/plans', authenticate, planRoutes);
app.use('/api/database', authenticate, databaseRoutes);
app.use('/api/storage', authenticate, storageRoutes);
app.use('/api/projects', authenticate, projectRoutes);
app.use('/api/project-documents', authenticate, projectDocumentRoutes);
app.use('/api/documents', projectDocumentRoutes); // For document routes (auth handled in route)
app.use('/api/document-config', authenticate, documentConfigRoutes);
app.use('/api/cashflows', authenticate, cashflowRoutes);
app.use('/api/categories', categoryRoutes);
app.use('/api/activity-logs', activityLogRoutes); // Activity logs (auth + admin check in routes)

// Test route (API ping)
app.get('/api/ping', (req, res) => {
  res.send('Backend is working');
});

// Sentry error handler (must be before other error handlers)
if (process.env.SENTRY_DSN) {
  app.use(Sentry.Handlers.errorHandler());
}

// Global error handler
app.use((err, req, res, next) => {
  console.error('Unhandled error:', err);
  res.status(500).json({ message: 'Internal Server Error' });
});

// Health endpoint
app.get('/api/health', (req, res) => {
  try {
    const readyStateMap = {
      0: 'disconnected',
      1: 'connected',
      2: 'connecting',
      3: 'disconnecting'
    };

    const mongooseState = (typeof mongoose !== 'undefined' && mongoose.connection)
      ? readyStateMap[mongoose.connection.readyState] || 'unknown'
      : 'not-available';

    const info = {
      pid: process.pid,
      uptime: process.uptime(),
      port: process.env.PORT || null,
      mongoose: mongooseState,
      frontendUrl: process.env.FRONTEND_URL || null,
      storageDir: STORAGE_DIR || null,
      nodeEnv: process.env.NODE_ENV || null
    };
    res.json(info);
  } catch (err) {
    res.status(500).json({ error: 'health check failed' });
  }
});

// Start server with robust error handling and port fallback
const http = require('http');
const DEFAULT_PORT = parseInt(process.env.PORT, 10) || 5000;
const MAX_PORT_TRIES = 20;

async function listenWithFallback(app, startPort = DEFAULT_PORT, maxTries = MAX_PORT_TRIES) {
  let port = startPort;
  for (let attempt = 0; attempt < maxTries; attempt++, port++) {
    const server = http.createServer(app);
    const listenPromise = new Promise((resolve, reject) => {
      server.once('error', (err) => reject(err));
      server.once('listening', () => resolve(server));
      server.listen(port);
    });

    try {
      const srv = await listenPromise;
      process.env.PORT = String(port);
      console.log(`🚀 Server running at http://localhost:${port}`);
      console.log(`📂 Documents served from: ${STORAGE_DIR}`);
      console.log(`🌐 Allowed frontend origin: ${process.env.FRONTEND_URL}`);

      srv.on('error', (err) => {
        console.error('Server error:', err);
      });

      // Serve React app for non-API routes in production
      if (process.env.NODE_ENV === 'production') {
        app.get('*', (req, res) => {
          if (req.path.startsWith('/api/')) {
            return res.status(404).json({ error: 'API endpoint not found' });
          }
          return res.sendFile(path.join(buildPath, 'index.html'));
        });
      }

      return srv;
    } catch (err) {
      if (err && err.code === 'EADDRINUSE') {
        console.warn(`Port ${port} in use, trying next port...`);
        continue;
      }
      console.error('Failed to listen on port', port, err && err.message);
      throw err;
    }
  }
  throw new Error(`Could not bind to a port in range ${startPort}-${startPort + maxTries - 1}`);
}

// Start server if this module is run directly
if (require.main === module) {
  listenWithFallback(app).catch(err => {
    console.error('Failed to start server:', err);
    process.exit(1);
  });
}

// Export the app for external use
module.exports = app;
