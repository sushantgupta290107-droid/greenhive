const fs = require('fs');
const path = require('path');
const bcrypt = require('bcryptjs');
const { withTransaction } = require('./pool');
const {
  SORTING_CATEGORIES,
  ECO_TIPS,
  INDIA_FACTS,
  ENV_CITIES,
  RECYCLING_CENTERS,
} = require('../data/seedCatalog');

function readJsonSafe(relPath, fallback = []) {
  try {
    const full = path.join(__dirname, '..', 'data', relPath);
    if (fs.existsSync(full)) {
      return JSON.parse(fs.readFileSync(full, 'utf8'));
    }
  } catch (err) {
    console.warn(`[seed] Could not read ${relPath}:`, err.message);
  }
  return fallback;
}

async function seedDatabase() {
  const todayStr = new Date().toISOString().slice(0, 10);

  const defaultUsers = [
    {
      id: 'usr_admin',
      name: 'Admin Member',
      username: 'admin',
      passwordHash: bcrypt.hashSync('admin', 10),
      hostel: 'Hostel Block C, Room 102',
      roleTitle: null,
      points: 340,
      recycled: 18,
      donated: 5,
      quizScore: 90,
      streak: 5,
      lastActionDate: todayStr,
      avatar: 'leaf',
      badges: ['quiz-master', 'eco-pioneer'],
    },
    {
      id: 'usr_arjun',
      name: 'Arjun K.',
      username: 'arjun',
      passwordHash: bcrypt.hashSync('green123', 10),
      hostel: 'Block B',
      roleTitle: null,
      points: 420,
      recycled: 24,
      donated: 8,
      quizScore: 85,
      streak: 7,
      lastActionDate: todayStr,
      avatar: 'sprout',
      badges: ['eco-pioneer', 'streak-champ'],
    },
    {
      id: 'usr_neha',
      name: 'Neha S.',
      username: 'neha',
      passwordHash: bcrypt.hashSync('green123', 10),
      hostel: 'Block A',
      roleTitle: null,
      points: 290,
      recycled: 14,
      donated: 3,
      quizScore: 75,
      streak: 3,
      lastActionDate: todayStr,
      avatar: 'trophy',
      badges: [],
    },
    {
      id: 'usr_priya',
      name: 'Priya Sharma',
      username: 'priya',
      passwordHash: bcrypt.hashSync('green123', 10),
      hostel: 'Eco Cell Office',
      roleTitle: 'Campus Eco Coordinator',
      points: 380,
      recycled: 20,
      donated: 6,
      quizScore: 95,
      streak: 6,
      lastActionDate: todayStr,
      avatar: 'PS',
      badges: ['quiz-master'],
    },
    {
      id: 'usr_rohan',
      name: 'Rohan Verma',
      username: 'rohan',
      passwordHash: bcrypt.hashSync('green123', 10),
      hostel: 'Hostel Block B',
      roleTitle: 'Hostel Block B Eco Rep',
      points: 245,
      recycled: 12,
      donated: 4,
      quizScore: 80,
      streak: 4,
      lastActionDate: todayStr,
      avatar: 'RV',
      badges: [],
    },
    {
      id: 'usr_sanya',
      name: 'Sanya Gupta',
      username: 'sanya',
      passwordHash: bcrypt.hashSync('green123', 10),
      hostel: 'Academic Block C',
      roleTitle: 'Textbook Exchange Lead',
      points: 310,
      recycled: 15,
      donated: 9,
      quizScore: 85,
      streak: 5,
      lastActionDate: todayStr,
      avatar: 'SG',
      badges: [],
    },
    {
      id: 'usr_support',
      name: 'Green Hive Team',
      username: 'support',
      passwordHash: bcrypt.hashSync('green123', 10),
      hostel: 'Green Hive HQ',
      roleTitle: 'Platform Support & Queries',
      points: 500,
      recycled: 30,
      donated: 15,
      quizScore: 100,
      streak: 10,
      lastActionDate: todayStr,
      avatar: 'GH',
      badges: ['eco-pioneer', 'quiz-master'],
    },
  ];

  const defaultItems = [
    {
      id: 'item_1',
      title: 'Engineering Physics Textbook',
      category: 'Other',
      condition: 'Good',
      description: 'First year Engineering Physics textbook. Clean pages, no highlights. Great for ME / CS / EE students!',
      pickup: 'Hostel Block C, Room 102',
      distance: '0.4 km',
      postedBy: 'Arjun K.',
      userId: 'usr_arjun',
      avatar: 'AK',
      postedAt: new Date(Date.now() - 3600000 * 2).toISOString(),
      photo: null,
      emoji: 'book',
    },
    {
      id: 'item_2',
      title: 'Mini Fridge (Cold & Working)',
      category: 'Other',
      condition: 'Good',
      description: 'Compact dorm fridge. Works perfectly fine to keep drinks and food cold.',
      pickup: 'Hostel Block A, Room 304',
      distance: '0.9 km',
      postedBy: 'Neha S.',
      userId: 'usr_neha',
      avatar: 'NS',
      postedAt: new Date(Date.now() - 86400000).toISOString(),
      photo: null,
      emoji: 'package',
    },
    {
      id: 'item_3',
      title: 'Campus Tech Fest Hoodie (Size M)',
      category: 'Clothes',
      condition: 'Good',
      description: 'Unisex size medium. Clean, washed, and soft cotton fleece.',
      pickup: 'Library Steps / Cafe',
      distance: '0.2 km',
      postedBy: 'Admin Member',
      userId: 'usr_admin',
      avatar: 'AD',
      postedAt: new Date(Date.now() - 86400000 * 2).toISOString(),
      photo: null,
      emoji: 'shirt',
    },
  ];

  const quizData = readJsonSafe('quizData.json', []);
  const globalFacts = readJsonSafe('facts.json', []);
  const schemesData = readJsonSafe('schemes.json', []);
  const orgsData = readJsonSafe('organizations.json', []);
  const wasteCatsData = readJsonSafe('wasteCategories.json', []);
  const processesData = readJsonSafe('recyclingMaterials.json', []);

  await withTransaction(async (client) => {
    for (const u of defaultUsers) {
      await client.query(
        `INSERT INTO users (
          id, name, username, password_hash, hostel, role_title,
          points, recycled, donated, quiz_score, streak, last_action_date, avatar, badges
        ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14::jsonb)
        ON CONFLICT (id) DO NOTHING`,
        [
          u.id, u.name, u.username, u.passwordHash, u.hostel, u.roleTitle,
          u.points, u.recycled, u.donated, u.quizScore, u.streak, u.lastActionDate,
          u.avatar, JSON.stringify(u.badges),
        ]
      );
    }

    // Seed items only if items table is empty so deleted demo items don't resurrect on restart
    const { rows: itemCountRows } = await client.query('SELECT COUNT(*)::int AS cnt FROM items');
    if (itemCountRows[0].cnt === 0) {
      for (const it of defaultItems) {
        await client.query(
          `INSERT INTO items (
            id, title, category, condition, description, pickup, distance,
            posted_by, user_id, avatar, posted_at, photo, emoji, status
          ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,'available')
          ON CONFLICT (id) DO NOTHING`,
          [
            it.id, it.title, it.category, it.condition, it.description, it.pickup,
            it.distance, it.postedBy, it.userId, it.avatar, it.postedAt, it.photo, it.emoji,
          ]
        );
      }
    }

    // Seed initial thread if threads table is empty
    const { rows: threadCountRows } = await client.query('SELECT COUNT(*)::int AS cnt FROM threads');
    if (threadCountRows[0].cnt === 0) {
      await client.query(
        `INSERT INTO threads (id, item_id, item_title) VALUES ($1, $2, $3) ON CONFLICT (id) DO NOTHING`,
        ['thread_1', 'item_1', 'Engineering Physics Textbook']
      );
      await client.query(
        `INSERT INTO thread_participants (thread_id, user_id, unread_count)
         VALUES ('thread_1', 'usr_admin', 0), ('thread_1', 'usr_arjun', 0)
         ON CONFLICT DO NOTHING`
      );
      await client.query(
        `INSERT INTO messages (id, thread_id, sender_id, sender_name, text, created_at)
         VALUES
           ('msg_1', 'thread_1', 'usr_admin', 'Admin Member', 'Hi Arjun! Is the Engineering Physics textbook still available for pickup?', $1),
           ('msg_2', 'thread_1', 'usr_arjun', 'Arjun K.', 'Hey! Yes, definitely. I can meet you near the cafeteria around 5 PM.', $2)
         ON CONFLICT (id) DO NOTHING`,
        [new Date(Date.now() - 3600000).toISOString(), new Date(Date.now() - 1800000).toISOString()]
      );
    }

    await client.query(
      `INSERT INTO community_stats (id, meals_available, total_recycled, total_co2_saved_kg)
       VALUES (1, 8, 1420, 3250)
       ON CONFLICT (id) DO NOTHING`
    );

    for (let i = 0; i < SORTING_CATEGORIES.length; i++) {
      const c = SORTING_CATEGORIES[i];
      await client.query(
        `INSERT INTO sorting_categories (
          id, label, emoji, color, bg_color, summary, accept, avoid, did_you_know, cta, cta_category, sort_order
        ) VALUES ($1,$2,$3,$4,$5,$6,$7::jsonb,$8::jsonb,$9,$10,$11,$12)
        ON CONFLICT (id) DO NOTHING`,
        [
          c.id, c.label, c.emoji, c.color, c.bgColor, c.summary,
          JSON.stringify(c.accept), JSON.stringify(c.avoid), c.didYouKnow,
          c.cta, c.ctaCategory, i,
        ]
      );
    }

    for (let i = 0; i < ECO_TIPS.length; i++) {
      const t = ECO_TIPS[i];
      await client.query(
        `INSERT INTO eco_tips (id, title, body, sort_order) VALUES ($1,$2,$3,$4) ON CONFLICT (id) DO NOTHING`,
        [t.id, t.title, t.body, i]
      );
    }

    for (let i = 0; i < quizData.length; i++) {
      const q = quizData[i];
      await client.query(
        `INSERT INTO quizzes (id, category, question, options, correct, points, explanation, sort_order)
         VALUES ($1,$2,$3,$4::jsonb,$5,$6,$7,$8)
         ON CONFLICT (id) DO NOTHING`,
        [
          String(q.id), q.category, q.question, JSON.stringify(q.options),
          q.correct, q.points || 10, q.explanation, i,
        ]
      );
    }

    const combinedFacts = [
      ...INDIA_FACTS,
      ...globalFacts.map((f, idx) => ({
        id: `fact_gl_${idx + 1}`,
        icon: f.icon,
        fact: f.fact,
        source: f.source,
        material: null,
        region: 'Global',
      })),
    ];

    for (let i = 0; i < combinedFacts.length; i++) {
      const f = combinedFacts[i];
      await client.query(
        `INSERT INTO facts (id, icon, fact, source, material, region, sort_order)
         VALUES ($1,$2,$3,$4,$5,$6,$7)
         ON CONFLICT (id) DO NOTHING`,
        [f.id, f.icon, f.fact, f.source, f.material || null, f.region || 'Global', i]
      );
    }

    for (let i = 0; i < schemesData.length; i++) {
      const s = schemesData[i];
      await client.query(
        `INSERT INTO schemes (id, title, category, icon, fact, description, for_who, source_url, sort_order)
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9)
         ON CONFLICT (id) DO NOTHING`,
        [s.id, s.title, s.category, s.icon, s.fact, s.description, s.forWho, s.sourceUrl, i]
      );
    }

    for (const c of ENV_CITIES) {
      await client.query(
        `INSERT INTO environmental_cities (
          id, city, coordinates, aqi, aqi_severity, aqi_label, waste_label, green_cover_pct, note
        ) VALUES ($1,$2,$3::jsonb,$4,$5,$6,$7,$8,$9)
        ON CONFLICT (id) DO NOTHING`,
        [
          c.id, c.city, JSON.stringify(c.coordinates), c.aqi, c.aqiSeverity,
          c.aqiLabel, c.wasteLabel, c.greenCoverPct, c.note,
        ]
      );
    }

    for (const r of RECYCLING_CENTERS) {
      await client.query(
        `INSERT INTO recycling_centers (id, name, lat, lon, type, note, hours, source)
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8)
         ON CONFLICT (id) DO NOTHING`,
        [r.id, r.name, r.lat, r.lon, r.type, r.note, r.hours, r.source]
      );
    }

    for (const org of orgsData) {
      await client.query(
        `INSERT INTO organizations (
          id, type, name, city, state, coordinates, icon, use_case, services,
          address, phone, timings, activity, website, contact
        ) VALUES ($1,$2,$3,$4,$5,$6::jsonb,$7,$8,$9::jsonb,$10,$11,$12,$13,$14,$15)
        ON CONFLICT (id) DO NOTHING`,
        [
          org.id, org.type, org.name, org.city, org.state || 'India',
          JSON.stringify(org.coordinates), org.icon || 'leaf', org.useCase || null,
          JSON.stringify(org.services || []), org.address || null, org.phone || null,
          org.timings || null, org.activity || null, org.website || null, org.contact || null,
        ]
      );
    }

    for (let i = 0; i < wasteCatsData.length; i++) {
      const wc = wasteCatsData[i];
      await client.query(
        `INSERT INTO waste_categories (id, label, emoji, color, items, sort_order)
         VALUES ($1,$2,$3,$4,$5::jsonb,$6)
         ON CONFLICT (id) DO NOTHING`,
        [wc.id, wc.label || wc.category || wc.id, wc.emoji || 'package', wc.color || '#2E7D32', JSON.stringify(wc.items || []), i]
      );
    }

    for (let i = 0; i < processesData.length; i++) {
      const p = processesData[i];
      await client.query(
        `INSERT INTO recycling_processes (id, label, emoji, color, qr_url, source_label, steps, sort_order)
         VALUES ($1,$2,$3,$4,$5,$6,$7::jsonb,$8)
         ON CONFLICT (id) DO NOTHING`,
        [p.id, p.label, p.emoji || 'recycle', p.color || '#2E7D32', p.qrUrl || '', p.sourceLabel || '', JSON.stringify(p.steps || []), i]
      );
    }
  });
}

module.exports = {
  seedDatabase,
};
