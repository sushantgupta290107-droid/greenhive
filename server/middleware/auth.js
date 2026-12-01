const jwt = require('jsonwebtoken');
const env = require('../config/env');
const { query } = require('../db/pool');
const { sanitizeUser } = require('../utils/userHelpers');

function signToken(user) {
  if (!env.JWT_SECRET) {
    throw new Error('JWT_SECRET environment variable is required.');
  }
  return jwt.sign(
    { sub: user.id, username: user.username },
    env.JWT_SECRET,
    { expiresIn: env.JWT_EXPIRES_IN }
  );
}

function verifyToken(token) {
  if (!env.JWT_SECRET) {
    throw new Error('JWT_SECRET environment variable is required.');
  }
  return jwt.verify(token, env.JWT_SECRET);
}

function extractBearerToken(req) {
  const authHeader = req.headers['authorization'];
  if (!authHeader || !authHeader.startsWith('Bearer ')) return null;
  return authHeader.slice(7).trim() || null;
}

async function requireAuth(req, res, next) {
  try {
    const token = extractBearerToken(req);
    if (!token) {
      return res.status(401).json({ error: 'Authentication required. Please sign in.' });
    }

    let payload;
    try {
      payload = verifyToken(token);
    } catch (err) {
      return res.status(401).json({ error: 'Session expired or invalid. Please sign in again.' });
    }

    const { rows } = await query('SELECT * FROM users WHERE id = $1 LIMIT 1', [payload.sub]);
    if (rows.length === 0) {
      return res.status(401).json({ error: 'User account not found. Please sign in again.' });
    }

    req.userRow = rows[0];
    req.user = sanitizeUser(rows[0]);
    next();
  } catch (err) {
    next(err);
  }
}

async function optionalAuth(req, _res, next) {
  try {
    const token = extractBearerToken(req);
    if (!token) return next();
    const payload = verifyToken(token);
    const { rows } = await query('SELECT * FROM users WHERE id = $1 LIMIT 1', [payload.sub]);
    if (rows.length > 0) {
      req.userRow = rows[0];
      req.user = sanitizeUser(rows[0]);
    }
  } catch (_) {
    // Ignore invalid optional token
  }
  next();
}

module.exports = {
  signToken,
  verifyToken,
  requireAuth,
  optionalAuth,
};
