const express = require('express');
const bcrypt = require('bcryptjs');
const { query, withTransaction } = require('../db/pool');
const { signToken, requireAuth } = require('../middleware/auth');
const { asyncHandler } = require('../middleware/errorHandler');
const { sanitizeUser } = require('../utils/userHelpers');

const router = express.Router();

router.post('/register', asyncHandler(async (req, res) => {
  const { username, password, name, hostel } = req.body || {};

  if (!username || !password) {
    return res.status(400).json({ error: 'Username and password are required.' });
  }
  const cleanUsername = String(username).toLowerCase().trim();
  if (cleanUsername.length < 2 || cleanUsername.length > 40) {
    return res.status(400).json({ error: 'Username must be between 2 and 40 characters.' });
  }
  if (String(password).length < 4) {
    return res.status(400).json({ error: 'Password must be at least 4 characters.' });
  }

  const existing = await query(
    'SELECT id FROM users WHERE LOWER(username) = LOWER($1) LIMIT 1',
    [cleanUsername]
  );
  if (existing.rows.length > 0) {
    return res.status(409).json({ error: 'Username is already registered. Please sign in instead.' });
  }

  const passwordHash = await bcrypt.hash(String(password), 10);
  const newId = `usr_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
  const todayStr = new Date().toISOString().slice(0, 10);
  const displayName = (name && String(name).trim()) || cleanUsername;
  const hostelName = (hostel && String(hostel).trim()) || 'Hostel Block A';

  const userRow = await withTransaction(async (client) => {
    const { rows } = await client.query(
      `INSERT INTO users (
        id, name, username, password_hash, hostel, points, recycled, donated,
        quiz_score, streak, last_action_date, avatar, badges
      ) VALUES ($1,$2,$3,$4,$5,50,0,0,0,1,$6,'leaf','[]'::jsonb)
      RETURNING *`,
      [newId, displayName, cleanUsername, passwordHash, hostelName, todayStr]
    );
    await client.query(
      `INSERT INTO points_ledger (id, user_id, amount, reason, source)
       VALUES ($1, $2, 50, 'Welcome bonus on registration', 'auth')`,
      [`pts_${Date.now()}`, newId]
    );
    return rows[0];
  });

  const cleanUser = sanitizeUser(userRow);
  const token = signToken(cleanUser);

  return res.status(201).json({
    message: 'Account created successfully! Welcome to Green Hive.',
    token,
    user: cleanUser,
  });
}));

router.post('/login', asyncHandler(async (req, res) => {
  const { username, password } = req.body || {};

  if (!username || !password) {
    return res.status(400).json({ error: 'Username and password are required.' });
  }

  const cleanUsername = String(username).toLowerCase().trim();
  const { rows } = await query(
    'SELECT * FROM users WHERE LOWER(username) = LOWER($1) LIMIT 1',
    [cleanUsername]
  );

  if (rows.length === 0) {
    return res.status(401).json({ error: 'Invalid username or password.' });
  }

  const userRow = rows[0];
  const valid = await bcrypt.compare(String(password), userRow.password_hash);
  if (!valid) {
    return res.status(401).json({ error: 'Invalid username or password.' });
  }

  const cleanUser = sanitizeUser(userRow);
  const token = signToken(cleanUser);

  return res.json({
    message: 'Login successful.',
    token,
    user: cleanUser,
  });
}));

router.get('/me', requireAuth, asyncHandler(async (req, res) => {
  return res.json({ user: req.user });
}));

router.post('/logout', (_req, res) => {
  return res.json({ message: 'Logged out successfully.' });
});

module.exports = router;
