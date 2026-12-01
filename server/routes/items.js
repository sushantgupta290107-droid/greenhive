const express = require('express');
const { query, withTransaction } = require('../db/pool');
const { requireAuth } = require('../middleware/auth');
const { asyncHandler } = require('../middleware/errorHandler');
const {
  sanitizeUser,
  computeUpdatedStreak,
  validateImageDataUrl,
} = require('../utils/userHelpers');

const router = express.Router();

function formatItemRow(row) {
  return {
    id: row.id,
    title: row.title,
    category: row.category,
    condition: row.condition,
    description: row.description,
    pickup: row.pickup,
    distance: row.distance,
    postedBy: row.posted_by,
    userId: row.user_id,
    avatar: row.avatar,
    postedAt: row.posted_at,
    photo: row.photo || null,
    emoji: row.emoji,
    status: row.status || 'available',
    claimedBy: row.claimed_by || null,
  };
}

router.get('/', asyncHandler(async (req, res) => {
  const { category, condition, search, status } = req.query;
  const clauses = [];
  const params = [];
  let idx = 1;

  if (category && category !== 'All') {
    clauses.push(`LOWER(category) = LOWER($${idx++})`);
    params.push(String(category));
  }
  if (condition && condition !== 'All') {
    clauses.push(`LOWER(condition) = LOWER($${idx++})`);
    params.push(String(condition));
  }
  if (status && status !== 'All') {
    clauses.push(`LOWER(status) = LOWER($${idx++})`);
    params.push(String(status));
  }
  if (search && String(search).trim()) {
    clauses.push(`(LOWER(title) LIKE LOWER($${idx}) OR LOWER(description) LIKE LOWER($${idx}))`);
    params.push(`%${String(search).trim()}%`);
    idx++;
  }

  const whereSql = clauses.length > 0 ? `WHERE ${clauses.join(' AND ')}` : '';
  const { rows } = await query(
    `SELECT * FROM items ${whereSql} ORDER BY posted_at DESC`,
    params
  );

  return res.json({ items: rows.map(formatItemRow) });
}));

router.post('/', requireAuth, asyncHandler(async (req, res) => {
  const body = req.body || {};
  if (!body.title || !String(body.title).trim() || !body.pickup || !String(body.pickup).trim()) {
    return res.status(400).json({ error: 'Item title and pickup location are required.' });
  }

  const photo = validateImageDataUrl(body.photo);
  const category = body.category || 'Other';
  const condition = body.condition || 'Good';
  const emoji =
    body.emoji ||
    (category === 'Clothes' ? 'shirt' : category === 'Shoes' ? 'footprints' : 'package');
  const avatar = req.user.name
    .split(' ')
    .filter(Boolean)
    .map(w => w[0])
    .join('')
    .slice(0, 2)
    .toUpperCase() || 'GH';

  const newId = `item_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
  const streakInfo = computeUpdatedStreak(req.userRow);

  const { itemRow, userRow } = await withTransaction(async (client) => {
    const { rows: itemRows } = await client.query(
      `INSERT INTO items (
        id, title, category, condition, description, pickup, distance,
        posted_by, user_id, avatar, photo, emoji, status
      ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,'available')
      RETURNING *`,
      [
        newId,
        String(body.title).trim().slice(0, 120),
        category,
        condition,
        String(body.description || '').trim().slice(0, 1000),
        String(body.pickup).trim().slice(0, 160),
        body.distance || '0 km',
        req.user.name,
        req.user.id,
        avatar,
        photo,
        emoji,
      ]
    );

    const { rows: userRows } = await client.query(
      `UPDATE users
       SET points = points + 20,
           donated = donated + 1,
           streak = $1,
           last_action_date = $2
       WHERE id = $3
       RETURNING *`,
      [streakInfo.streak, streakInfo.lastActionDate, req.user.id]
    );

    await client.query(
      `INSERT INTO points_ledger (id, user_id, amount, reason, source)
       VALUES ($1, $2, 20, $3, 'marketplace')`,
      [`pts_${Date.now()}`, req.user.id, `Shared item: ${String(body.title).trim().slice(0, 80)}`]
    );

    return { itemRow: itemRows[0], userRow: userRows[0] };
  });

  const cleanUser = sanitizeUser(userRow);
  return res.status(201).json({
    message: 'Item posted successfully! You earned +20 eco-points.',
    item: formatItemRow(itemRow),
    user: cleanUser,
    userPoints: cleanUser.points,
  });
}));

router.get('/:id', asyncHandler(async (req, res) => {
  const { rows } = await query('SELECT * FROM items WHERE id = $1 LIMIT 1', [req.params.id]);
  if (rows.length === 0) {
    return res.status(404).json({ error: 'Item not found.' });
  }
  return res.json({ item: formatItemRow(rows[0]) });
}));

router.put('/:id', requireAuth, asyncHandler(async (req, res) => {
  const { rows: existingRows } = await query('SELECT * FROM items WHERE id = $1 LIMIT 1', [req.params.id]);
  if (existingRows.length === 0) {
    return res.status(404).json({ error: 'Item not found.' });
  }
  const existing = existingRows[0];
  const body = req.body || {};

  // Allow non-owner only to claim an available item
  const isOwner = existing.user_id === req.user.id;
  if (!isOwner && body.status !== 'claimed') {
    return res.status(403).json({ error: 'You can only edit your own item listings.' });
  }

  const updates = [];
  const params = [];
  let idx = 1;

  if (isOwner) {
    if (typeof body.title === 'string' && body.title.trim()) {
      updates.push(`title = $${idx++}`);
      params.push(body.title.trim().slice(0, 120));
    }
    if (typeof body.category === 'string') {
      updates.push(`category = $${idx++}`);
      params.push(body.category);
    }
    if (typeof body.condition === 'string') {
      updates.push(`condition = $${idx++}`);
      params.push(body.condition);
    }
    if (typeof body.description === 'string') {
      updates.push(`description = $${idx++}`);
      params.push(body.description.trim().slice(0, 1000));
    }
    if (typeof body.pickup === 'string' && body.pickup.trim()) {
      updates.push(`pickup = $${idx++}`);
      params.push(body.pickup.trim().slice(0, 160));
    }
    if (body.photo !== undefined) {
      const photo = validateImageDataUrl(body.photo);
      updates.push(`photo = $${idx++}`);
      params.push(photo);
    }
  }

  if (body.status === 'available' || body.status === 'claimed') {
    updates.push(`status = $${idx++}`);
    params.push(body.status);
    updates.push(`claimed_by = $${idx++}`);
    params.push(body.status === 'claimed' ? req.user.id : null);
  }

  if (updates.length === 0) {
    return res.json({ item: formatItemRow(existing) });
  }

  params.push(req.params.id);
  const { rows } = await query(
    `UPDATE items SET ${updates.join(', ')} WHERE id = $${idx} RETURNING *`,
    params
  );

  return res.json({
    message: 'Item updated.',
    item: formatItemRow(rows[0]),
  });
}));

router.delete('/:id', requireAuth, asyncHandler(async (req, res) => {
  const { rows: existingRows } = await query('SELECT * FROM items WHERE id = $1 LIMIT 1', [req.params.id]);
  if (existingRows.length === 0) {
    return res.status(404).json({ error: 'Item not found.' });
  }
  if (existingRows[0].user_id !== req.user.id) {
    return res.status(403).json({ error: 'You can only delete your own item listings.' });
  }

  await query('DELETE FROM items WHERE id = $1', [req.params.id]);
  return res.json({ message: 'Item deleted.', item: formatItemRow(existingRows[0]) });
}));

module.exports = router;
