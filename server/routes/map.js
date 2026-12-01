const express = require('express');
const { query } = require('../db/pool');
const { requireAuth } = require('../middleware/auth');
const { asyncHandler } = require('../middleware/errorHandler');

const router = express.Router();

const AQI_CACHE_TTL_MS = 15 * 60 * 1000;
let cityAqiCache = { ts: 0, byCityId: new Map() };

function classifyAqi(aqi) {
  const val = Number(aqi) || 0;
  if (val <= 50) return { severity: 'low', label: 'Good' };
  if (val <= 100) return { severity: 'low', label: 'Moderate' };
  if (val <= 150) return { severity: 'medium', label: 'Sensitive' };
  if (val <= 200) return { severity: 'medium', label: 'Unhealthy' };
  return { severity: 'high', label: 'Very Unhealthy' };
}

async function fetchOpenMeteoBatch(coordsList) {
  if (!coordsList.length) return [];
  const lats = coordsList.map(c => Number(c[0]).toFixed(4)).join(',');
  const lons = coordsList.map(c => Number(c[1]).toFixed(4)).join(',');
  const url = `https://air-quality-api.open-meteo.com/v1/air-quality?latitude=${lats}&longitude=${lons}&current=us_aqi,pm2_5,pm10`;

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 6000);
  try {
    const res = await fetch(url, { signal: controller.signal });
    if (!res.ok) throw new Error(`Open-Meteo HTTP ${res.status}`);
    const data = await res.json();
    const arr = Array.isArray(data) ? data : [data];
    return arr.map(entry => entry?.current || null);
  } finally {
    clearTimeout(timer);
  }
}

router.get('/locations', asyncHandler(async (_req, res) => {
  const { rows } = await query(
    'SELECT id, name, lat, lon, type, note, hours, source FROM recycling_centers ORDER BY id ASC'
  );
  return res.json({ locations: rows });
}));

router.post('/locations', requireAuth, asyncHandler(async (req, res) => {
  const { name, lat, lon, type, note, hours } = req.body || {};
  const latNum = Number(lat);
  const lonNum = Number(lon);

  if (!name || !String(name).trim()) {
    return res.status(400).json({ error: 'Location name is required.' });
  }
  if (!Number.isFinite(latNum) || !Number.isFinite(lonNum) || latNum < -90 || latNum > 90 || lonNum < -180 || lonNum > 180) {
    return res.status(400).json({ error: 'Valid latitude and longitude are required.' });
  }

  const id = `rec_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
  const cleanType = ['campus', 'municipal', 'community'].includes(type) ? type : 'community';
  const cleanNote = String(note || 'Mixed recyclables & dry waste dropoff').trim().slice(0, 240);
  const cleanHours = String(hours || '9:00 AM - 6:00 PM').trim().slice(0, 80);
  const source = `Added by ${req.user.name}`;

  const { rows } = await query(
    `INSERT INTO recycling_centers (id, name, lat, lon, type, note, hours, source)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
     RETURNING id, name, lat, lon, type, note, hours, source`,
    [id, String(name).trim().slice(0, 120), latNum, lonNum, cleanType, cleanNote, cleanHours, source]
  );

  return res.status(201).json({
    message: 'Recycling location added to the map!',
    location: rows[0],
  });
}));

router.get('/environmental', asyncHandler(async (req, res) => {
  const { rows } = await query(
    `SELECT id, city, coordinates, aqi,
            aqi_severity AS "aqiSeverity",
            aqi_label AS "aqiLabel",
            waste_label AS "wasteLabel",
            green_cover_pct AS "greenCoverPct",
            note
     FROM environmental_cities
     ORDER BY id ASC`
  );

  const now = Date.now();
  if (rows.length > 0 && now - cityAqiCache.ts > AQI_CACHE_TTL_MS) {
    try {
      const readings = await fetchOpenMeteoBatch(rows.map(r => r.coordinates));
      const nextMap = new Map();
      rows.forEach((r, idx) => {
        if (readings[idx] && typeof readings[idx].us_aqi === 'number') {
          nextMap.set(r.id, readings[idx]);
        }
      });
      cityAqiCache = { ts: now, byCityId: nextMap };
    } catch (err) {
      console.warn('[map] Open-Meteo city AQI fetch failed, using stored baseline:', err.message);
    }
  }

  const enriched = rows.map(r => {
    const live = cityAqiCache.byCityId.get(r.id);
    if (!live) return r;
    const liveAqi = Math.round(live.us_aqi);
    const { severity, label } = classifyAqi(liveAqi);
    return {
      ...r,
      aqi: liveAqi,
      aqiSeverity: severity,
      aqiLabel: label,
      pm25: live.pm2_5,
      pm10: live.pm10,
      isLive: true,
      note: `Live Open-Meteo reading · PM2.5: ${live.pm2_5} µg/m³, PM10: ${live.pm10} µg/m³`,
    };
  });

  // Also fetch live AQI for user's current coordinates if provided
  const userLat = Number(req.query.lat);
  const userLon = Number(req.query.lon);
  if (Number.isFinite(userLat) && Number.isFinite(userLon)) {
    try {
      const [userReading] = await fetchOpenMeteoBatch([[userLat, userLon]]);
      if (userReading && typeof userReading.us_aqi === 'number') {
        const liveAqi = Math.round(userReading.us_aqi);
        const { severity, label } = classifyAqi(liveAqi);
        enriched.unshift({
          id: 'user_area',
          city: 'Your Area (Live)',
          coordinates: [userLat, userLon],
          aqi: liveAqi,
          aqiSeverity: severity,
          aqiLabel: label,
          wasteLabel: 'Local Zone',
          greenCoverPct: 25,
          pm25: userReading.pm2_5,
          pm10: userReading.pm10,
          isLive: true,
          note: `Live Open-Meteo AQI at your location · PM2.5: ${userReading.pm2_5} µg/m³, PM10: ${userReading.pm10} µg/m³`,
        });
      }
    } catch (_) {}
  }

  return res.json({ data: enriched });
}));

router.get('/organizations', asyncHandler(async (_req, res) => {
  const { rows } = await query(
    `SELECT id, type, name, city, state, coordinates, icon,
            use_case AS "useCase",
            services, address, phone, timings, activity, website, contact
     FROM organizations
     ORDER BY id ASC`
  );
  return res.json({ organizations: rows });
}));

module.exports = router;
