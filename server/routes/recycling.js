const express = require('express');
const { query, withTransaction } = require('../db/pool');
const { requireAuth } = require('../middleware/auth');
const { asyncHandler } = require('../middleware/errorHandler');
const { sanitizeUser, computeUpdatedStreak } = require('../utils/userHelpers');

const router = express.Router();

router.post('/log', requireAuth, asyncHandler(async (req, res) => {
  const category = typeof req.body?.category === 'string' && req.body.category.trim()
    ? req.body.category.trim().slice(0, 64)
    : 'Recyclable Item';
  const action = req.body?.action === 'donated' ? 'donated' : 'recycled';
  const co2Saved = action === 'donated' ? 1.2 : 0.8;
  const streakInfo = computeUpdatedStreak(req.userRow);

  const { userRow, statsRow } = await withTransaction(async (client) => {
    await client.query(
      `INSERT INTO recycling_logs (id, user_id, category, action, co2_saved_kg)
       VALUES ($1, $2, $3, $4, $5)`,
      [`rcy_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`, req.user.id, category, action, co2Saved]
    );

    let updatedUserRows;
    if (action === 'donated') {
      const resUser = await client.query(
        `UPDATE users
         SET donated = donated + 1,
             streak = $1,
             last_action_date = $2
         WHERE id = $3
         RETURNING *`,
        [streakInfo.streak, streakInfo.lastActionDate, req.user.id]
      );
      updatedUserRows = resUser.rows;

      await client.query(
        `UPDATE community_stats
         SET meals_available = meals_available + 1,
             total_co2_saved_kg = total_co2_saved_kg + $1
         WHERE id = 1`,
        [co2Saved]
      );
    } else {
      const resUser = await client.query(
        `UPDATE users
         SET recycled = recycled + 1,
             points = points + 15,
             streak = $1,
             last_action_date = $2
         WHERE id = $3
         RETURNING *`,
        [streakInfo.streak, streakInfo.lastActionDate, req.user.id]
      );
      updatedUserRows = resUser.rows;

      await client.query(
        `INSERT INTO points_ledger (id, user_id, amount, reason, source)
         VALUES ($1, $2, 15, $3, 'recycling')`,
        [`pts_${Date.now()}`, req.user.id, `Recycled ${category}`]
      );

      await client.query(
        `UPDATE community_stats
         SET total_recycled = total_recycled + 1,
             total_co2_saved_kg = total_co2_saved_kg + $1
         WHERE id = 1`,
        [co2Saved]
      );
    }

    const { rows: statsRows } = await client.query(
      'SELECT * FROM community_stats WHERE id = 1'
    );

    return { userRow: updatedUserRows[0], statsRow: statsRows[0] };
  });

  return res.status(201).json({
    message: 'Recycling action logged successfully.',
    user: sanitizeUser(userRow),
    mealsAvailable: Number(statsRow?.meals_available) || 0,
    totalRecycled: Number(statsRow?.total_recycled) || 0,
    totalCo2SavedKg: Math.round(Number(statsRow?.total_co2_saved_kg) || 0),
  });
}));

router.get('/stats', asyncHandler(async (_req, res) => {
  const { rows } = await query('SELECT * FROM community_stats WHERE id = 1 LIMIT 1');
  const row = rows[0] || { meals_available: 0, total_recycled: 0, total_co2_saved_kg: 0 };
  return res.json({
    mealsAvailable: Number(row.meals_available) || 0,
    totalRecycled: Number(row.total_recycled) || 0,
    totalCo2SavedKg: Math.round(Number(row.total_co2_saved_kg) || 0),
  });
}));

router.post('/claim-meal', requireAuth, asyncHandler(async (_req, res) => {
  const { rows } = await query(
    `UPDATE community_stats
     SET meals_available = GREATEST(0, meals_available - 1)
     WHERE id = 1
     RETURNING meals_available`
  );
  return res.json({
    message: 'Meal claimed.',
    mealsAvailable: Number(rows[0]?.meals_available) || 0,
  });
}));

router.get('/materials', asyncHandler(async (_req, res) => {
  const { rows } = await query(
    'SELECT * FROM sorting_categories ORDER BY sort_order ASC'
  );
  const categories = rows.map(r => ({
    id: r.id,
    label: r.label,
    emoji: r.emoji,
    color: r.color,
    bgColor: r.bg_color,
    summary: r.summary,
    accept: r.accept || [],
    avoid: r.avoid || [],
    didYouKnow: r.did_you_know,
    cta: r.cta,
    ctaCategory: r.cta_category,
  }));
  return res.json(categories);
}));

router.get('/processes', asyncHandler(async (_req, res) => {
  const { rows } = await query(
    `SELECT id, label, emoji, color, qr_url AS "qrUrl", source_label AS "sourceLabel", steps
     FROM recycling_processes
     ORDER BY sort_order ASC`
  );
  return res.json(rows);
}));

router.get('/tips', asyncHandler(async (_req, res) => {
  const { rows } = await query('SELECT id, title, body FROM eco_tips ORDER BY sort_order ASC');
  return res.json(rows);
}));

module.exports = router;
