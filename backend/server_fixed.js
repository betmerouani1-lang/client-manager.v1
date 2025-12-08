require('dotenv').config();
const express = require('express');
const cors = require('cors');
const compression = require('compression');
const helmet = require('helmet');
const Sentry = require('@sentry/node');
const connectDB = require('./config/db');
const path = require('path');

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
const { initializeStorage } = require('./config/storageStructure');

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

// Serve cashflow attachments statically
const cashflowUploadsDir = path.join(__dirname, 'uploads/cashflows');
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
  connectDB();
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
