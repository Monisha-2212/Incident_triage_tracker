'use strict';

const express = require('express');
const {
  getIncidents,
  getStats,
  createIncident,
  updateIncident,
  deleteIncident,
} = require('../controllers/incidentController');

const router = express.Router();

// NOTE: /stats is declared BEFORE any /:id route so `stats` is
// not captured as an incident id.
router.get('/stats', getStats);

router.route('/').get(getIncidents).post(createIncident);

router.route('/:id').patch(updateIncident).delete(deleteIncident);

module.exports = router;
