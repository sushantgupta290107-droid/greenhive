const express = require('express');
const { query, withTransaction } = require('../db/pool');
const { requireAuth } = require('../middleware/auth');
const { asyncHandler } = require('../middleware/errorHandler');
const { validateImageDataUrl } = require('../utils/userHelpers');
const { emitToUser, emitToThread, getIO, getOnlineUserIds } = require('../socket');

const router = express.Router();

function initialsFromName(name) {
  return (name || 'CM')
    .split(' ')
    .filter(Boolean)
    .map(w => w[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();
}

function formatMessageRow(m, viewerUserId, otherLastReadAt = null) {
  const isMe = m.sender_id === viewerUserId;
  return {
    id: m.id,
    threadId: m.thread_id,
    senderId: m.sender_id,
    senderName: m.sender_name,
    from: isMe ? 'me' : 'other',
    seen: isMe
      ? Boolean(otherLastReadAt && new Date(m.created_at) <= new Date(otherLastReadAt))
      : true,
    text: m.text,
    attachmentPhoto: m.attachment_photo || null,
    attachmentName: m.attachment_name || null,
    timestamp: m.created_at,
  };
}

async function buildThreadForUser(threadId, viewerUserId, dbClient = null) {
  const runQuery = dbClient ? dbClient.query.bind(dbClient) : query;

  const { rows: threadRows } = await runQuery(
    `SELECT t.*, i.user_id AS item_owner_id
     FROM threads t
     LEFT JOIN items i ON i.id = t.item_id
     WHERE t.id = $1
     LIMIT 1`,
    [threadId]
  );
  if (threadRows.length === 0) return null;
  const t = threadRows[0];

  const { rows: participantRows } = await runQuery(
    `SELECT tp.user_id, tp.unread_count, tp.last_read_at, u.name, u.avatar, u.role_title
     FROM thread_participants tp
     JOIN users u ON u.id = tp.user_id
     WHERE tp.thread_id = $1`,
    [threadId]
  );

  const selfPart = participantRows.find(p => p.user_id === viewerUserId);
  if (!selfPart) return null;

  const otherPart = participantRows.find(p => p.user_id !== viewerUserId);
  const otherLastReadAt = otherPart?.last_read_at || null;

  const participantId = otherPart ? otherPart.user_id : null;
  const onlineIds = getOnlineUserIds();
  const isOnline = Boolean(participantId && onlineIds.includes(participantId));
  const participantName = otherPart
    ? otherPart.name
    : t.external_name || 'Community Member';
  const participantAvatar = otherPart
    ? (otherPart.avatar && otherPart.avatar.length <= 3
        ? otherPart.avatar
        : initialsFromName(otherPart.name))
    : t.external_avatar || initialsFromName(participantName);

  const { rows: msgRows } = await runQuery(
    `SELECT * FROM messages WHERE thread_id = $1 ORDER BY created_at ASC`,
    [threadId]
  );

  return {
    id: t.id,
    itemId: t.item_id,
    itemTitle: t.item_title,
    itemOwnerId: t.item_owner_id || null,
    participantId,
    participantName,
    participantAvatar,
    isOnline,
    otherLastReadAt,
    unreadCount: Number(selfPart.unread_count) || 0,
    updatedAt: t.updated_at,
    messages: msgRows.map(m => formatMessageRow(m, viewerUserId, otherLastReadAt)),
  };
}

router.get('/contacts', requireAuth, asyncHandler(async (req, res) => {
  const { rows } = await query(
    `SELECT id, name, username, hostel, role_title AS role, avatar
     FROM users
     WHERE id <> $1
     ORDER BY (role_title IS NULL) ASC, name ASC`,
    [req.user.id]
  );
  const onlineIds = getOnlineUserIds();
  const contacts = rows.map(r => ({
    id: r.id,
    name: r.name,
    username: r.username,
    role: r.role || `${r.hostel} Member`,
    avatar: r.avatar && r.avatar.length <= 3 ? r.avatar : initialsFromName(r.name),
    isOnline: onlineIds.includes(r.id),
  }));
  return res.json({ contacts, onlineUserIds: onlineIds });
}));

router.get('/threads', requireAuth, asyncHandler(async (req, res) => {
  const { rows } = await query(
    `SELECT t.id
     FROM threads t
     JOIN thread_participants tp ON tp.thread_id = t.id
     WHERE tp.user_id = $1
     ORDER BY t.updated_at DESC`,
    [req.user.id]
  );

  const threads = [];
  for (const r of rows) {
    const built = await buildThreadForUser(r.id, req.user.id);
    if (built) threads.push(built);
  }
  return res.json({ threads, onlineUserIds: getOnlineUserIds() });
}));

router.post('/threads', requireAuth, asyncHandler(async (req, res) => {
  const {
    itemId = null,
    itemTitle = 'Community Item',
    recipientId = null,
    recipientName = null,
    recipientAvatar = null,
    initialMessage = null,
  } = req.body || {};

  let targetUserId = recipientId || null;

  if (!targetUserId && itemId && !String(itemId).startsWith('org_') && !String(itemId).startsWith('contact_')) {
    const { rows: itemRows } = await query('SELECT user_id FROM items WHERE id = $1 LIMIT 1', [itemId]);
    if (itemRows.length > 0) {
      targetUserId = itemRows[0].user_id;
    }
  }

  if (!targetUserId && recipientName) {
    const { rows: userRows } = await query(
      'SELECT id FROM users WHERE LOWER(name) = LOWER($1) LIMIT 1',
      [String(recipientName).trim()]
    );
    if (userRows.length > 0) {
      targetUserId = userRows[0].id;
    }
  }

  if (targetUserId && targetUserId === req.user.id) {
    return res.status(400).json({ error: 'You cannot start a chat with yourself about your own listing.' });
  }

  // Check for existing thread for this user pair + item/external target
  let existingThreadId = null;
  if (targetUserId) {
    const { rows: existingRows } = await query(
      `SELECT t.id
       FROM threads t
       JOIN thread_participants tp1 ON tp1.thread_id = t.id AND tp1.user_id = $1
       JOIN thread_participants tp2 ON tp2.thread_id = t.id AND tp2.user_id = $2
       WHERE ($3::text IS NULL AND t.item_id IS NULL) OR t.item_id = $3
       ORDER BY t.updated_at DESC
       LIMIT 1`,
      [req.user.id, targetUserId, itemId || null]
    );
    if (existingRows.length > 0) {
      existingThreadId = existingRows[0].id;
    }
  } else if (recipientName) {
    const { rows: existingRows } = await query(
      `SELECT t.id
       FROM threads t
       JOIN thread_participants tp ON tp.thread_id = t.id AND tp.user_id = $1
       WHERE t.external_name = $2
       ORDER BY t.updated_at DESC
       LIMIT 1`,
      [req.user.id, String(recipientName).trim()]
    );
    if (existingRows.length > 0) {
      existingThreadId = existingRows[0].id;
    }
  }

  if (existingThreadId) {
    const existingThread = await buildThreadForUser(existingThreadId, req.user.id);
    return res.json({ thread: existingThread });
  }

  const newThreadId = `thread_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
  const msgText = typeof initialMessage === 'string' ? initialMessage.trim() : '';

  await withTransaction(async (client) => {
    await client.query(
      `INSERT INTO threads (id, item_id, item_title, external_name, external_avatar)
       VALUES ($1, $2, $3, $4, $5)`,
      [
        newThreadId,
        itemId || null,
        String(itemTitle || 'Community Item').slice(0, 140),
        targetUserId ? null : (recipientName || 'Community Coordinator'),
        targetUserId ? null : (recipientAvatar || initialsFromName(recipientName)),
      ]
    );

    await client.query(
      `INSERT INTO thread_participants (thread_id, user_id, unread_count, last_read_at)
       VALUES ($1, $2, 0, NOW())`,
      [newThreadId, req.user.id]
    );

    if (targetUserId) {
      await client.query(
        `INSERT INTO thread_participants (thread_id, user_id, unread_count)
         VALUES ($1, $2, $3)`,
        [newThreadId, targetUserId, msgText ? 1 : 0]
      );
    }

    if (msgText) {
      await client.query(
        `INSERT INTO messages (id, thread_id, sender_id, sender_name, text)
         VALUES ($1, $2, $3, $4, $5)`,
        [
          `msg_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
          newThreadId,
          req.user.id,
          req.user.name,
          msgText,
        ]
      );
    }
  });

  const io = getIO();
  if (io && targetUserId) {
    const recipientThread = await buildThreadForUser(newThreadId, targetUserId);
    if (recipientThread) {
      emitToUser(targetUserId, 'thread:updated', { thread: recipientThread });
    }
  }

  const creatorThread = await buildThreadForUser(newThreadId, req.user.id);
  return res.status(201).json({ thread: creatorThread });
}));

router.get('/threads/:threadId/messages', requireAuth, asyncHandler(async (req, res) => {
  const { threadId } = req.params;
  const { rows: partRows } = await query(
    'SELECT user_id, last_read_at FROM thread_participants WHERE thread_id = $1',
    [threadId]
  );
  if (!partRows.some(p => p.user_id === req.user.id)) {
    return res.status(403).json({ error: 'You do not have access to this conversation.' });
  }
  const otherLastReadAt = partRows.find(p => p.user_id !== req.user.id)?.last_read_at || null;

  const { rows } = await query(
    'SELECT * FROM messages WHERE thread_id = $1 ORDER BY created_at ASC',
    [threadId]
  );
  return res.json({
    messages: rows.map(m => formatMessageRow(m, req.user.id, otherLastReadAt)),
  });
}));

router.post('/threads/:threadId/messages', requireAuth, asyncHandler(async (req, res) => {
  const { threadId } = req.params;
  const { rows: partRows } = await query(
    'SELECT user_id, last_read_at FROM thread_participants WHERE thread_id = $1',
    [threadId]
  );
  if (partRows.length === 0) {
    return res.status(404).json({ error: 'Thread not found.' });
  }
  if (!partRows.some(p => p.user_id === req.user.id)) {
    return res.status(403).json({ error: 'You do not have access to this conversation.' });
  }

  const rawText = typeof req.body?.text === 'string' ? req.body.text.trim() : '';
  const attachmentPhoto = validateImageDataUrl(req.body?.attachmentPhoto || null);
  const attachmentName = typeof req.body?.attachmentName === 'string'
    ? req.body.attachmentName.trim().slice(0, 120)
    : null;

  if (!rawText && !attachmentPhoto) {
    return res.status(400).json({ error: 'Message text or photo is required.' });
  }

  const msgId = `msg_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
  const msgRow = await withTransaction(async (client) => {
    const { rows } = await client.query(
      `INSERT INTO messages (id, thread_id, sender_id, sender_name, text, attachment_photo, attachment_name)
       VALUES ($1, $2, $3, $4, $5, $6, $7)
       RETURNING *`,
      [msgId, threadId, req.user.id, req.user.name, rawText, attachmentPhoto, attachmentName]
    );
    await client.query('UPDATE threads SET updated_at = NOW() WHERE id = $1', [threadId]);
    await client.query(
      `UPDATE thread_participants
       SET unread_count = 0, last_read_at = NOW()
       WHERE thread_id = $1 AND user_id = $2`,
      [threadId, req.user.id]
    );
    await client.query(
      `UPDATE thread_participants
       SET unread_count = unread_count + 1
       WHERE thread_id = $1 AND user_id <> $2`,
      [threadId, req.user.id]
    );
    return rows[0];
  });

  // Notify all participants in real time
  for (const p of partRows) {
    if (p.user_id !== req.user.id) {
      const recipientMsg = formatMessageRow(msgRow, p.user_id, null);
      const recipientThread = await buildThreadForUser(threadId, p.user_id);
      emitToUser(p.user_id, 'message:new', { threadId, message: recipientMsg, thread: recipientThread });
    }
  }
  emitToThread(threadId, 'typing:stop', { threadId, userId: req.user.id });

  const otherLastReadAt = partRows.find(p => p.user_id !== req.user.id)?.last_read_at || null;
  const senderThread = await buildThreadForUser(threadId, req.user.id);
  return res.status(201).json({
    message: formatMessageRow(msgRow, req.user.id, otherLastReadAt),
    thread: senderThread,
  });
}));

router.put('/threads/:threadId/read', requireAuth, asyncHandler(async (req, res) => {
  const { threadId } = req.params;
  const { rows } = await query(
    `UPDATE thread_participants
     SET unread_count = 0, last_read_at = NOW()
     WHERE thread_id = $1 AND user_id = $2
     RETURNING last_read_at`,
    [threadId, req.user.id]
  );

  const readAt = rows[0]?.last_read_at || new Date().toISOString();
  const { rows: otherRows } = await query(
    'SELECT user_id FROM thread_participants WHERE thread_id = $1 AND user_id <> $2',
    [threadId, req.user.id]
  );
  for (const r of otherRows) {
    emitToUser(r.user_id, 'thread:read', { threadId, readerId: req.user.id, readAt });
  }
  emitToThread(threadId, 'thread:read', { threadId, readerId: req.user.id, readAt });

  return res.json({ success: true, readAt });
}));

module.exports = router;
