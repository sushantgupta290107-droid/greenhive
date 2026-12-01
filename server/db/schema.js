const { query } = require('./pool');

const SCHEMA_SQL = `
CREATE TABLE IF NOT EXISTS users (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  username TEXT NOT NULL UNIQUE,
  password_hash TEXT NOT NULL,
  hostel TEXT NOT NULL DEFAULT 'Hostel Block A',
  role_title TEXT DEFAULT NULL,
  points INTEGER NOT NULL DEFAULT 0,
  recycled INTEGER NOT NULL DEFAULT 0,
  donated INTEGER NOT NULL DEFAULT 0,
  quiz_score INTEGER NOT NULL DEFAULT 0,
  streak INTEGER NOT NULL DEFAULT 0,
  last_action_date TEXT DEFAULT NULL,
  avatar TEXT NOT NULL DEFAULT 'leaf',
  badges JSONB NOT NULL DEFAULT '[]'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS items (
  id TEXT PRIMARY KEY,
  title TEXT NOT NULL,
  category TEXT NOT NULL DEFAULT 'Other',
  condition TEXT NOT NULL DEFAULT 'Good',
  description TEXT NOT NULL DEFAULT '',
  pickup TEXT NOT NULL,
  distance TEXT NOT NULL DEFAULT '0 km',
  posted_by TEXT NOT NULL,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  avatar TEXT NOT NULL DEFAULT 'GH',
  posted_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  photo TEXT DEFAULT NULL,
  emoji TEXT NOT NULL DEFAULT 'package',
  status TEXT NOT NULL DEFAULT 'available',
  claimed_by TEXT DEFAULT NULL REFERENCES users(id) ON DELETE SET NULL
);

CREATE INDEX IF NOT EXISTS idx_items_category ON items(category);
CREATE INDEX IF NOT EXISTS idx_items_posted_at ON items(posted_at DESC);

CREATE TABLE IF NOT EXISTS threads (
  id TEXT PRIMARY KEY,
  item_id TEXT DEFAULT NULL,
  item_title TEXT NOT NULL DEFAULT 'Community Item',
  external_name TEXT DEFAULT NULL,
  external_avatar TEXT DEFAULT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS thread_participants (
  thread_id TEXT NOT NULL REFERENCES threads(id) ON DELETE CASCADE,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  unread_count INTEGER NOT NULL DEFAULT 0,
  last_read_at TIMESTAMPTZ DEFAULT NULL,
  PRIMARY KEY (thread_id, user_id)
);

ALTER TABLE thread_participants ADD COLUMN IF NOT EXISTS last_read_at TIMESTAMPTZ DEFAULT NULL;

CREATE INDEX IF NOT EXISTS idx_thread_participants_user ON thread_participants(user_id);

CREATE TABLE IF NOT EXISTS messages (
  id TEXT PRIMARY KEY,
  thread_id TEXT NOT NULL REFERENCES threads(id) ON DELETE CASCADE,
  sender_id TEXT NOT NULL,
  sender_name TEXT NOT NULL DEFAULT '',
  text TEXT NOT NULL DEFAULT '',
  attachment_photo TEXT DEFAULT NULL,
  attachment_name TEXT DEFAULT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_messages_thread_created ON messages(thread_id, created_at ASC);

CREATE TABLE IF NOT EXISTS community_stats (
  id INTEGER PRIMARY KEY DEFAULT 1 CHECK (id = 1),
  meals_available INTEGER NOT NULL DEFAULT 8,
  total_recycled INTEGER NOT NULL DEFAULT 1420,
  total_co2_saved_kg DOUBLE PRECISION NOT NULL DEFAULT 3250
);

CREATE TABLE IF NOT EXISTS recycling_logs (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  category TEXT NOT NULL,
  action TEXT NOT NULL,
  co2_saved_kg DOUBLE PRECISION NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS points_ledger (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  amount INTEGER NOT NULL,
  reason TEXT NOT NULL,
  source TEXT NOT NULL DEFAULT 'action',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS quiz_attempts (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  score INTEGER NOT NULL,
  total_pts INTEGER NOT NULL,
  percentage INTEGER NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS contact_messages (
  id TEXT PRIMARY KEY,
  user_id TEXT DEFAULT NULL REFERENCES users(id) ON DELETE SET NULL,
  role TEXT NOT NULL DEFAULT 'Other',
  name TEXT NOT NULL,
  email TEXT NOT NULL,
  subject TEXT NOT NULL,
  message TEXT NOT NULL DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS sorting_categories (
  id TEXT PRIMARY KEY,
  label TEXT NOT NULL,
  emoji TEXT NOT NULL,
  color TEXT NOT NULL,
  bg_color TEXT NOT NULL,
  summary TEXT NOT NULL,
  accept JSONB NOT NULL DEFAULT '[]'::jsonb,
  avoid JSONB NOT NULL DEFAULT '[]'::jsonb,
  did_you_know TEXT NOT NULL,
  cta TEXT DEFAULT NULL,
  cta_category TEXT DEFAULT NULL,
  sort_order INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS eco_tips (
  id TEXT PRIMARY KEY,
  title TEXT NOT NULL,
  body TEXT NOT NULL,
  sort_order INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS quizzes (
  id TEXT PRIMARY KEY,
  category TEXT NOT NULL,
  question TEXT NOT NULL,
  options JSONB NOT NULL,
  correct INTEGER NOT NULL,
  points INTEGER NOT NULL DEFAULT 10,
  explanation TEXT NOT NULL,
  sort_order INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS facts (
  id TEXT PRIMARY KEY,
  icon TEXT NOT NULL,
  fact TEXT NOT NULL,
  source TEXT NOT NULL,
  material TEXT DEFAULT NULL,
  region TEXT NOT NULL DEFAULT 'Global',
  sort_order INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS schemes (
  id TEXT PRIMARY KEY,
  title TEXT NOT NULL,
  category TEXT NOT NULL,
  icon TEXT NOT NULL,
  fact TEXT NOT NULL,
  description TEXT NOT NULL,
  for_who TEXT NOT NULL,
  source_url TEXT NOT NULL,
  sort_order INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS environmental_cities (
  id INTEGER PRIMARY KEY,
  city TEXT NOT NULL,
  coordinates JSONB NOT NULL,
  aqi INTEGER NOT NULL,
  aqi_severity TEXT NOT NULL,
  aqi_label TEXT NOT NULL,
  waste_label TEXT NOT NULL,
  green_cover_pct INTEGER NOT NULL,
  note TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS recycling_centers (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  lat DOUBLE PRECISION NOT NULL,
  lon DOUBLE PRECISION NOT NULL,
  type TEXT NOT NULL,
  note TEXT NOT NULL,
  hours TEXT NOT NULL,
  source TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS organizations (
  id INTEGER PRIMARY KEY,
  type TEXT NOT NULL,
  name TEXT NOT NULL,
  city TEXT NOT NULL,
  state TEXT NOT NULL,
  coordinates JSONB NOT NULL,
  icon TEXT NOT NULL,
  use_case TEXT DEFAULT NULL,
  services JSONB NOT NULL DEFAULT '[]'::jsonb,
  address TEXT DEFAULT NULL,
  phone TEXT DEFAULT NULL,
  timings TEXT DEFAULT NULL,
  activity TEXT DEFAULT NULL,
  website TEXT DEFAULT NULL,
  contact TEXT DEFAULT NULL
);

CREATE TABLE IF NOT EXISTS waste_categories (
  id TEXT PRIMARY KEY,
  label TEXT NOT NULL,
  emoji TEXT NOT NULL,
  color TEXT NOT NULL,
  items JSONB NOT NULL DEFAULT '[]'::jsonb,
  sort_order INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS recycling_processes (
  id TEXT PRIMARY KEY,
  label TEXT NOT NULL,
  emoji TEXT NOT NULL,
  color TEXT NOT NULL,
  qr_url TEXT NOT NULL,
  source_label TEXT NOT NULL,
  steps JSONB NOT NULL DEFAULT '[]'::jsonb,
  sort_order INTEGER NOT NULL DEFAULT 0
);
`;

async function initSchema() {
  await query(SCHEMA_SQL);
}

module.exports = {
  initSchema,
};
