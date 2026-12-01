const express = require('express');
const { query, withTransaction } = require('../db/pool');
const { requireAuth } = require('../middleware/auth');
const { asyncHandler } = require('../middleware/errorHandler');
const { sanitizeUser } = require('../utils/userHelpers');

const router = express.Router();

router.get('/profile', requireAuth, asyncHandler(async (req, res) => {
  return res.json({ user: req.user });
}));

router.put('/profile', requireAuth, asyncHandler(async (req, res) => {
  const { name, hostel, avatar } = req.body || {};

  const updates = [];
  const params = [];
  let idx = 1;

  if (typeof name === 'string' && name.trim()) {
    updates.push(`name = $${idx++}`);
    params.push(name.trim().slice(0, 80));
  }
  if (typeof hostel === 'string' && hostel.trim()) {
    updates.push(`hostel = $${idx++}`);
    params.push(hostel.trim().slice(0, 120));
  }
  if (typeof avatar === 'string' && avatar.trim()) {
    updates.push(`avatar = $${idx++}`);
    params.push(avatar.trim().slice(0, 32));
  }

  if (updates.length === 0) {
    return res.json({ message: 'No changes provided.', user: req.user });
  }

  params.push(req.user.id);
  const { rows } = await query(
    `UPDATE users SET ${updates.join(', ')} WHERE id = $${idx} RETURNING *`,
    params
  );

  return res.json({
    message: 'Profile updated.',
    user: sanitizeUser(rows[0]),
  });
}));

const MAX_DAILY_ACTION_POINTS = 150;

router.post('/points', requireAuth, asyncHandler(async (req, res) => {
  const rawAmount = Number(req.body?.amount);
  const reason = typeof req.body?.reason === 'string' && req.body.reason.trim()
    ? req.body.reason.trim().slice(0, 200)
    : 'Eco action completed';

  if (!Number.isFinite(rawAmount) || rawAmount <= 0 || rawAmount > 200) {
    return res.status(400).json({ error: 'Points amount must be between 1 and 200.' });
  }
  const requestedAmount = Math.round(rawAmount);

  const result = await withTransaction(async (client) => {
    const { rows: todayRows } = await client.query(
      `SELECT COALESCE(SUM(amount), 0)::int AS total
       FROM points_ledger
       WHERE user_id = $1
         AND source = 'action'
         AND created_at >= DATE_TRUNC('day', NOW() AT TIME ZONE 'UTC')`,
      [req.user.id]
    );
    const usedToday = Number(todayRows[0]?.total) || 0;
    const remaining = Math.max(0, MAX_DAILY_ACTION_POINTS - usedToday);

    if (remaining === 0) {
      const { rows: currentRows } = await client.query('SELECT * FROM users WHERE id = $1', [req.user.id]);
      return { userRow: currentRows[0], awarded: 0, capReached: true };
    }

    const amount = Math.min(requestedAmount, remaining);
    const { rows } = await client.query(
      'UPDATE users SET points = points + $1 WHERE id = $2 RETURNING *',
      [amount, req.user.id]
    );
    await client.query(
      `INSERT INTO points_ledger (id, user_id, amount, reason, source)
       VALUES ($1, $2, $3, $4, 'action')`,
      [`pts_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`, req.user.id, amount, reason]
    );
    return {
      userRow: rows[0],
      awarded: amount,
      capReached: amount < requestedAmount || usedToday + amount >= MAX_DAILY_ACTION_POINTS,
    };
  });

  const cleanUser = sanitizeUser(result.userRow);
  return res.json({
    message: result.awarded === 0
      ? `Daily quiz & game point limit (${MAX_DAILY_ACTION_POINTS} pts) reached. Try again tomorrow!`
      : `Awarded ${result.awarded} eco-points.`,
    awarded: result.awarded,
    capReached: result.capReached,
    points: cleanUser.points,
    user: cleanUser,
  });
}));

router.post('/badges', requireAuth, asyncHandler(async (req, res) => {
  const badgeId = typeof req.body?.badgeId === 'string' ? req.body.badgeId.trim() : '';
  if (!badgeId || badgeId.length > 64) {
    return res.status(400).json({ error: 'Valid badgeId is required.' });
  }

  const currentBadges = Array.isArray(req.userRow.badges) ? req.userRow.badges : [];
  if (currentBadges.includes(badgeId)) {
    return res.json({ message: 'Badge already unlocked.', user: req.user });
  }

  const nextBadges = [...currentBadges, badgeId];
  const { rows } = await query(
    'UPDATE users SET badges = $1::jsonb WHERE id = $2 RETURNING *',
    [JSON.stringify(nextBadges), req.user.id]
  );

  return res.status(201).json({
    message: 'Achievement unlocked!',
    user: sanitizeUser(rows[0]),
  });
}));

router.get('/points/history', requireAuth, asyncHandler(async (req, res) => {
  const { rows } = await query(
    `SELECT id, amount, reason, source, created_at AS "createdAt"
     FROM points_ledger
     WHERE user_id = $1
     ORDER BY created_at DESC
     LIMIT 50`,
    [req.user.id]
  );
  return res.json({ history: rows });
}));

module.exports = router;
