const express = require('express');
const { query, withTransaction } = require('../db/pool');
const { requireAuth } = require('../middleware/auth');
const { asyncHandler } = require('../middleware/errorHandler');
const { sanitizeUser } = require('../utils/userHelpers');

const router = express.Router();

router.get('/quizzes', asyncHandler(async (_req, res) => {
  const { rows } = await query(
    'SELECT id, category, question, options, correct, points, explanation FROM quizzes ORDER BY sort_order ASC'
  );
  return res.json(rows);
}));

router.post('/quizzes/submit', requireAuth, asyncHandler(async (req, res) => {
  const score = Math.max(0, Number(req.body?.score) || 0);
  const totalPts = Math.max(1, Number(req.body?.totalPts) || 100);
  const pct = Math.min(100, Math.max(0, Math.round(Number(req.body?.percentage) || 0)));

  const currentBadges = Array.isArray(req.userRow.badges) ? req.userRow.badges : [];
  const nextBadges = pct >= 90 && !currentBadges.includes('quiz-master')
    ? [...currentBadges, 'quiz-master']
    : currentBadges;

  const userRow = await withTransaction(async (client) => {
    await client.query(
      `INSERT INTO quiz_attempts (id, user_id, score, total_pts, percentage)
       VALUES ($1, $2, $3, $4, $5)`,
      [`qz_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`, req.user.id, score, totalPts, pct]
    );

    const { rows } = await client.query(
      `UPDATE users
       SET quiz_score = GREATEST(quiz_score, $1),
           badges = $2::jsonb
       WHERE id = $3
       RETURNING *`,
      [pct, JSON.stringify(nextBadges), req.user.id]
    );
    return rows[0];
  });

  return res.json({
    message: 'Quiz submitted successfully!',
    user: sanitizeUser(userRow),
  });
}));

router.get('/facts', asyncHandler(async (_req, res) => {
  const { rows } = await query(
    'SELECT id, icon, fact, source, material, region FROM facts ORDER BY sort_order ASC'
  );
  return res.json(rows);
}));

router.get('/schemes', asyncHandler(async (_req, res) => {
  const { rows } = await query(
    `SELECT id, title, category, icon, fact, description, for_who AS "forWho", source_url AS "sourceUrl"
     FROM schemes
     ORDER BY sort_order ASC`
  );
  return res.json(rows);
}));

module.exports = router;
