const { Server } = require('socket.io');
const { verifyToken } = require('../middleware/auth');
const { query } = require('../db/pool');
const env = require('../config/env');

let ioInstance = null;
const userSocketCounts = new Map();

function getOnlineUserIds() {
  return Array.from(userSocketCounts.keys());
}

function initSocket(httpServer) {
  ioInstance = new Server(httpServer, {
    cors: {
      origin: (origin, callback) => {
        if (!origin) return callback(null, true);
        if (env.CORS_ORIGINS.length === 0 || env.CORS_ORIGINS.includes('*')) {
          return callback(null, true);
        }
        if (env.CORS_ORIGINS.includes(origin)) {
          return callback(null, true);
        }
        return callback(new Error('CORS origin not allowed'));
      },
      credentials: true,
    },
    maxHttpBufferSize: 2 * 1024 * 1024,
  });

  ioInstance.use(async (socket, next) => {
    try {
      const token =
        socket.handshake.auth?.token ||
        (socket.handshake.headers?.authorization || '').replace(/^Bearer\s+/i, '');
      if (!token) {
        return next(new Error('Authentication required'));
      }
      const payload = verifyToken(token);
      const { rows } = await query('SELECT id, name FROM users WHERE id = $1 LIMIT 1', [payload.sub]);
      if (rows.length === 0) {
        return next(new Error('User not found'));
      }
      socket.userId = rows[0].id;
      socket.userName = rows[0].name;
      next();
    } catch (err) {
      next(new Error('Invalid authentication token'));
    }
  });

  ioInstance.on('connection', async (socket) => {
    const userId = socket.userId;
    socket.join(`user:${userId}`);

    userSocketCounts.set(userId, (userSocketCounts.get(userId) || 0) + 1);
    ioInstance.emit('users:online', getOnlineUserIds());

    try {
      const { rows } = await query(
        'SELECT thread_id FROM thread_participants WHERE user_id = $1',
        [userId]
      );
      for (const r of rows) {
        socket.join(`thread:${r.thread_id}`);
      }
    } catch (err) {
      console.warn('[socket] Failed to join user thread rooms:', err.message);
    }

    socket.on('thread:join', async (threadId) => {
      if (!threadId) return;
      try {
        const { rows } = await query(
          'SELECT 1 FROM thread_participants WHERE thread_id = $1 AND user_id = $2',
          [threadId, userId]
        );
        if (rows.length > 0) {
          socket.join(`thread:${threadId}`);
        }
      } catch (_) {}
    });

    socket.on('typing:start', ({ threadId } = {}) => {
      if (!threadId) return;
      socket.to(`thread:${threadId}`).emit('typing:start', {
        threadId,
        userId,
        userName: socket.userName,
      });
    });

    socket.on('typing:stop', ({ threadId } = {}) => {
      if (!threadId) return;
      socket.to(`thread:${threadId}`).emit('typing:stop', {
        threadId,
        userId,
      });
    });

    socket.on('disconnect', () => {
      const count = (userSocketCounts.get(userId) || 1) - 1;
      if (count <= 0) {
        userSocketCounts.delete(userId);
      } else {
        userSocketCounts.set(userId, count);
      }
      ioInstance.emit('users:online', getOnlineUserIds());
    });
  });

  return ioInstance;
}

function getIO() {
  return ioInstance;
}

function emitToUser(userId, event, payload) {
  if (!ioInstance || !userId) return;
  ioInstance.to(`user:${userId}`).emit(event, payload);
}

function emitToThread(threadId, event, payload) {
  if (!ioInstance || !threadId) return;
  ioInstance.to(`thread:${threadId}`).emit(event, payload);
}

module.exports = {
  initSocket,
  getIO,
  emitToUser,
  emitToThread,
  getOnlineUserIds,
};
