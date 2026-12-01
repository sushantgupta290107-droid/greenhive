function sanitizeUser(row) {
  if (!row) return null;
  return {
    id: row.id,
    name: row.name,
    username: row.username,
    hostel: row.hostel,
    roleTitle: row.role_title || null,
    points: Number(row.points) || 0,
    recycled: Number(row.recycled) || 0,
    donated: Number(row.donated) || 0,
    quizScore: Number(row.quiz_score) || 0,
    streak: Number(row.streak) || 0,
    lastActionDate: row.last_action_date || null,
    avatar: row.avatar || 'leaf',
    badges: Array.isArray(row.badges) ? row.badges : [],
  };
}

function computeUpdatedStreak(userRow) {
  const todayStr = new Date().toISOString().slice(0, 10);
  const lastDate = userRow.last_action_date;
  if (lastDate === todayStr) {
    return {
      streak: Number(userRow.streak) || 1,
      lastActionDate: todayStr,
    };
  }

  const yesterday = new Date();
  yesterday.setUTCDate(yesterday.getUTCDate() - 1);
  const yesterdayStr = yesterday.toISOString().slice(0, 10);

  const nextStreak = lastDate === yesterdayStr ? (Number(userRow.streak) || 0) + 1 : 1;
  return {
    streak: nextStreak,
    lastActionDate: todayStr,
  };
}

function validateImageDataUrl(value, maxChars = 1_200_000) {
  if (value === null || value === undefined || value === '') return null;
  if (typeof value !== 'string') {
    const err = new Error('Invalid photo format.');
    err.status = 400;
    throw err;
  }
  const trimmed = value.trim();
  if (trimmed.length > maxChars) {
    const err = new Error('Uploaded photo is too large. Please choose a smaller image.');
    err.status = 413;
    throw err;
  }
  const isDataUrl = /^data:image\/(png|jpe?g|webp|gif);base64,[A-Za-z0-9+/=]+$/i.test(trimmed);
  const isHttpUrl = /^https?:\/\/.+/i.test(trimmed);
  if (!isDataUrl && !isHttpUrl) {
    const err = new Error('Photo must be a valid PNG, JPEG, WebP, or GIF image.');
    err.status = 400;
    throw err;
  }
  return trimmed;
}

module.exports = {
  sanitizeUser,
  computeUpdatedStreak,
  validateImageDataUrl,
};
