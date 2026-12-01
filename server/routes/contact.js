const express = require('express');
const { query } = require('../db/pool');
const { optionalAuth } = require('../middleware/auth');
const { asyncHandler } = require('../middleware/errorHandler');

const router = express.Router();

router.post('/', optionalAuth, asyncHandler(async (req, res) => {
  const { role, name, email, subject, message } = req.body || {};

  if (!name || !String(name).trim()) {
    return res.status(400).json({ error: 'Full name is required.' });
  }
  if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(email).trim())) {
    return res.status(400).json({ error: 'A valid email address is required.' });
  }
  if (!subject || !String(subject).trim()) {
    return res.status(400).json({ error: 'Please select a subject.' });
  }

  const id = `cnt_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
  const { rows } = await query(
    `INSERT INTO contact_messages (id, user_id, role, name, email, subject, message)
     VALUES ($1, $2, $3, $4, $5, $6, $7)
     RETURNING id, role, name, email, subject, message, created_at AS "createdAt"`,
    [
      id,
      req.user?.id || null,
      String(role || 'Other').trim().slice(0, 60),
      String(name).trim().slice(0, 120),
      String(email).trim().slice(0, 160),
      String(subject).trim().slice(0, 120),
      String(message || '').trim().slice(0, 2000),
    ]
  );

  return res.status(201).json({
    message: "Thanks for reaching out! We've saved your message.",
    submission: rows[0],
  });
}));

module.exports = router;
