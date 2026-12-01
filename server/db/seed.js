const fs = require('fs');
const path = require('path');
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
  const quizData = readJsonSafe('quizData.json', []);
  const globalFacts = readJsonSafe('facts.json', []);
  const schemesData = readJsonSafe('schemes.json', []);
  const orgsData = readJsonSafe('organizations.json', []);
  const wasteCatsData = readJsonSafe('wasteCategories.json', []);
  const processesData = readJsonSafe('recyclingMaterials.json', []);

  await withTransaction(async (client) => {
    await client.query(
      `INSERT INTO community_stats (id, meals_available, total_recycled, total_co2_saved_kg)
       VALUES (1, 0, 0, 0)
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
         ON CONFLICT (id) DO UPDATE SET steps = EXCLUDED.steps`,
        [p.id, p.label, p.emoji || 'recycle', p.color || '#2E7D32', p.qrUrl || '', p.sourceLabel || '', JSON.stringify(p.steps || []), i]
      );
    }
  });
}

module.exports = {
  seedDatabase,
};
