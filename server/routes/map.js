const express = require('express');
const { query } = require('../db/pool');
const { asyncHandler } = require('../middleware/errorHandler');

const router = express.Router();

router.get('/locations', asyncHandler(async (_req, res) => {
  const { rows } = await query(
    'SELECT id, name, lat, lon, type, note, hours, source FROM recycling_centers ORDER BY id ASC'
  );
  return res.json({ locations: rows });
}));

router.get('/environmental', asyncHandler(async (_req, res) => {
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
  return res.json({ data: rows });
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
