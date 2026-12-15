require('dotenv').config();
require('express-async-errors');

const express = require('express');
const helmet  = require('helmet');
const cors    = require('cors');
const rateLimit = require('express-rate-limit');
const morgan  = require('morgan');
const path    = require('path');
const swaggerUi = require('swagger-ui-express');
const YAML    = require('yamljs');

const connectDB     = require('./config/db');
const errorHandler  = require('./middleware/errorHandler');
const sanitise      = require('./middleware/sanitise');
const { startLinkedInJobsAgent } = require('./agents/linkedinJobsAgent');

// Routes
const authRoutes         = require('./routes/auth');
const resumeRoutes       = require('./routes/resumes');
const roadmapRoutes      = require('./routes/roadmap');
const jobRoutes          = require('./routes/jobs');
const matchRoutes        = require('./routes/matches');
const documentRoutes     = require('./routes/documents');
const interviewRoutes    = require('./routes/interviews');
const applicationRoutes  = require('./routes/applications');
const officerRoutes      = require('./routes/officer');
const notificationRoutes = require('./routes/notifications');

const app = express();

// ─── Security headers ─────────────────────────────────────────────────────────
app.use(
  helmet({
    contentSecurityPolicy: {
      directives: {
        defaultSrc:  ["'self'"],
        scriptSrc:   ["'self'"],
        styleSrc:    ["'self'", "'unsafe-inline'"], // Swagger UI needs this
        imgSrc:      ["'self'", 'data:', 'https:'],
        connectSrc:  ["'self'"],
        fontSrc:     ["'self'"],
        objectSrc:   ["'none'"],
        frameSrc:    ["'none'"],
        upgradeInsecureRequests: [],
      },
    },
    crossOriginEmbedderPolicy: false, // allow Swagger UI to load resources
  })
);

// ─── CORS ─────────────────────────────────────────────────────────────────────
const allowedOrigins = (process.env.CLIENT_URL || 'http://localhost:5173')
  .split(',')
  .map((o) => o.trim());

app.use(
  cors({
    origin: (origin, cb) => {
      // Allow requests with no Origin (curl, mobile, Swagger)
      if (!origin || allowedOrigins.includes(origin)) return cb(null, true);
      cb(new Error(`CORS: origin ${origin} not allowed`));
    },
    credentials: true,
    methods: ['GET', 'POST', 'PATCH', 'PUT', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization'],
  })
);

// ─── Request parsing ──────────────────────────────────────────────────────────
app.use(morgan(process.env.NODE_ENV === 'production' ? 'combined' : 'dev'));
app.use(express.json({ limit: '1mb' }));
app.use(express.urlencoded({ extended: true, limit: '1mb' }));

// Strip HTML from all JSON body fields (global XSS guard)
app.use(sanitise);

// Serve local uploads in dev (never in production — use S3)
if (process.env.USE_LOCAL_STORAGE === 'true') {
  app.use('/uploads', express.static(path.join(__dirname, '../uploads')));
}

// ─── Rate limiting ────────────────────────────────────────────────────────────
const limiter = rateLimit({
  windowMs: parseInt(process.env.RATE_LIMIT_WINDOW_MS || '900000'),
  max:      parseInt(process.env.RATE_LIMIT_MAX || '100'),
  standardHeaders: true,
  legacyHeaders:   false,
  message: { success: false, message: 'Too many requests, please try again later.' },
  skip: (req) => req.path === '/health',
});
app.use('/api/', limiter);

// Stricter limiter for AI-heavy endpoints
const aiLimiter = rateLimit({
  windowMs: 60_000,
  max: 10,
  message: { success: false, message: 'AI rate limit exceeded. Please wait a minute.' },
});
app.use('/api/resumes',    aiLimiter);
app.use('/api/interviews', aiLimiter);
app.use('/api/documents',  aiLimiter);

// ─── API Routes ───────────────────────────────────────────────────────────────
app.use('/api/auth',          authRoutes);
app.use('/api/resumes',       resumeRoutes);
app.use('/api/roadmap',       roadmapRoutes);
app.use('/api/jobs',          jobRoutes);
app.use('/api/matches',       matchRoutes);
app.use('/api/documents',     documentRoutes);
app.use('/api/interviews',    interviewRoutes);
app.use('/api/applications',  applicationRoutes);
app.use('/api/officer',       officerRoutes);
app.use('/api/notifications', notificationRoutes);

// ─── Swagger docs ─────────────────────────────────────────────────────────────
try {
  const swaggerDoc = YAML.load(path.join(__dirname, '../docs/openapi.yaml'));
  app.use('/api/docs', swaggerUi.serve, swaggerUi.setup(swaggerDoc));
} catch (e) {
  console.warn('[Swagger] Could not load openapi.yaml:', e.message);
}

// ─── Health check ─────────────────────────────────────────────────────────────
app.get('/health', (req, res) =>
  res.json({
    status: 'ok',
    timestamp: new Date().toISOString(),
    env: process.env.NODE_ENV,
  })
);

// ─── 404 ──────────────────────────────────────────────────────────────────────
app.use((req, res) =>
  res.status(404).json({ success: false, message: 'Route not found' })
);

// ─── Centralised error handler ────────────────────────────────────────────────
app.use(errorHandler);

// ─── Boot ─────────────────────────────────────────────────────────────────────
const PORT = process.env.PORT || 5000;

const startServer = async () => {
  await connectDB();
  startLinkedInJobsAgent();
  app.listen(PORT, () => {
    console.log(`\n🚀 CareerLaunch API  → http://localhost:${PORT}`);
    console.log(`📄 Swagger docs      → http://localhost:${PORT}/api/docs`);
    console.log(`🏥 Health check      → http://localhost:${PORT}/health\n`);
  });
};

if (require.main === module) {
  startServer();
}

module.exports = app;
