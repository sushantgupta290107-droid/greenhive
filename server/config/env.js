const path = require('path');
require('dotenv').config({ path: path.resolve(process.cwd(), '.env') });

const NODE_ENV = process.env.NODE_ENV || 'development';
const PORT = Number(process.env.PORT) || 5000;
const DATABASE_URL = process.env.DATABASE_URL || '';
const JWT_SECRET = process.env.JWT_SECRET || (NODE_ENV === 'production' ? '' : 'green-hive-dev-secret-change-in-prod');
const JWT_EXPIRES_IN = process.env.JWT_EXPIRES_IN || '7d';

const rawOrigins = process.env.CORS_ORIGIN || '';
const CORS_ORIGINS = rawOrigins
  .split(',')
  .map(s => s.trim())
  .filter(Boolean);

module.exports = {
  NODE_ENV,
  PORT,
  DATABASE_URL,
  JWT_SECRET,
  JWT_EXPIRES_IN,
  CORS_ORIGINS,
  isProduction: NODE_ENV === 'production',
};
