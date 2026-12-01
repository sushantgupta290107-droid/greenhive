const http = require('http');
const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');

const env = require('./config/env');
const { query } = require('./db/pool');
const { initSchema } = require('./db/schema');
const { seedDatabase } = require('./db/seed');
const { initSocket } = require('./socket');
const { asyncHandler, notFoundHandler, errorHandler } = require('./middleware/errorHandler');
const { sanitizeUser } = require('./utils/userHelpers');

const authRoutes = require('./routes/auth');
const userRoutes = require('./routes/user');
const itemsRoutes = require('./routes/items');
const messagesRoutes = require('./routes/messages');
const recyclingRoutes = require('./routes/recycling');
const learnRoutes = require('./routes/learn');
const mapRoutes = require('./routes/map');
const contactRoutes = require('./routes/contact');

const app = express();
app.set('trust proxy', 1);

app.use(helmet({
  crossOriginResourcePolicy: { policy: 'cross-origin' },
}));

app.use(cors({
  origin: (origin, callback) => {
    if (!origin) return callback(null, true);
    if (env.CORS_ORIGINS.length === 0 || env.CORS_ORIGINS.includes('*')) {
      return callback(null, true);
    }
    if (env.CORS_ORIGINS.includes(origin)) {
      return callback(null, true);
    }
    return callback(new Error(`CORS blocked for origin: ${origin}`));
  },
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization'],
}));

app.use(express.json({ limit: '3mb' }));

const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 60,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Too many authentication attempts. Please try again shortly.' },
});

const contactLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 20,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Too many contact submissions. Please try again later.' },
});

app.get(['/', '/api/ping', '/ping'], (_req, res) => {
  return res.status(200).json({
    ok: true,
    service: 'green-hive-api',
    time: new Date().toISOString(),
  });
});

app.get(['/api/health', '/health'], asyncHandler(async (_req, res) => {
  await query('SELECT 1');
  return res.json({
    status: 'healthy',
    database: 'neon-postgresql',
    version: '2.0.0',
    time: new Date().toISOString(),
  });
}));

app.get('/api/leaderboard', asyncHandler(async (_req, res) => {
  const { rows } = await query(
    `SELECT * FROM users ORDER BY points DESC, recycled DESC, name ASC`
  );
  return res.json({ leaderboard: rows.map(sanitizeUser) });
}));

app.use('/api/auth', authLimiter, authRoutes);
app.use('/api/user', userRoutes);
app.use('/api/items', itemsRoutes);
app.use('/api/messages', messagesRoutes);
app.use('/api/recycling', recyclingRoutes);
app.use('/api/learn', learnRoutes);
app.use('/api/map', mapRoutes);
app.use('/api/contact', contactLimiter, contactRoutes);

app.use(notFoundHandler);
app.use(errorHandler);

const httpServer = http.createServer(app);
initSocket(httpServer);

async function start() {
  if (!env.DATABASE_URL) {
    console.error('[server] Missing DATABASE_URL environment variable.');
    process.exit(1);
  }
  if (env.isProduction && !env.JWT_SECRET) {
    console.error('[server] Missing JWT_SECRET environment variable in production.');
    process.exit(1);
  }

  await initSchema();
  await seedDatabase();

  httpServer.listen(env.PORT, () => {
    console.log(`Green Hive API + Socket.io server listening on port ${env.PORT} (${env.NODE_ENV})`);
  });
}

if (require.main === module) {
  start().catch((err) => {
    console.error('[server] Failed to start:', err);
    process.exit(1);
  });
}

module.exports = { app, httpServer, start };
