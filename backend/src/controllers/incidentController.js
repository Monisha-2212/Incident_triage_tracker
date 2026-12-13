'use strict';

const mongoose = require('mongoose');
const Incident = require('../models/Incident');

// Escape user input before using it in a RegExp (prevents regex injection / ReDoS)
const escapeRegExp = (value) => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

// Helper: build a MongoDB filter from query params
const buildFilter = (query) => {
  const filter = {};

  if (query.status) {
    filter.status = query.status;
  }
  if (query.severity) {
    filter.severity = query.severity;
  }
  if (query.search) {
    const regex = new RegExp(escapeRegExp(String(query.search)), 'i');
    filter.$or = [
      { title: regex },
      { description: regex },
      { serviceName: regex },
    ];
  }

  return filter;
};

// GET /api/incidents?status=&severity=&search=
const getIncidents = async (req, res, next) => {
  try {
    const filter = buildFilter(req.query);
    const incidents = await Incident.find(filter).sort({ createdAt: -1 });
    res.json(incidents);
  } catch (err) {
    next(err);
  }
};

// GET /api/incidents/stats
const getStats = async (req, res, next) => {
  try {
    const [total, open, critical, resolved] = await Promise.all([
      Incident.countDocuments({}),
      Incident.countDocuments({ status: 'Open' }),
      Incident.countDocuments({ severity: 'Critical' }),
      Incident.countDocuments({ status: 'Resolved' }),
    ]);

    res.json({ total, open, critical, resolved });
  } catch (err) {
    next(err);
  }
};

// POST /api/incidents
const createIncident = async (req, res, next) => {
  try {
    const incident = await Incident.create(req.body);
    res.status(201).json(incident);
  } catch (err) {
    next(err);
  }
};

// PATCH /api/incidents/:id
const updateIncident = async (req, res, next) => {
  try {
    const id = req.params.id;

    // Validate MongoDB ObjectId shape
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ message: 'Invalid incident id' });
    }

    const incident = await Incident.findById(id);
    if (!incident) {
      return res.status(404).json({ message: 'Incident not found' });
    }

    // Merge updates with allowed editable fields
    const allowedUpdates = {};
    if (req.body.status !== undefined) allowedUpdates.status = req.body.status;
    if (req.body.title !== undefined) allowedUpdates.title = req.body.title;
    if (req.body.description !== undefined) allowedUpdates.description = req.body.description;
    if (req.body.serviceName !== undefined) allowedUpdates.serviceName = req.body.serviceName;
    if (req.body.severity !== undefined) allowedUpdates.severity = req.body.severity;
    if (req.body.assignee !== undefined) allowedUpdates.assignee = req.body.assignee;
    if (req.body.resolutionNotes !== undefined) allowedUpdates.resolutionNotes = req.body.resolutionNotes;

    // Determine the resulting status after updates
    const updatedDoc = Object.assign({}, incident.toObject(), allowedUpdates);
    if (updatedDoc.status === 'Resolved') {
      const resolutionNotes = req.body.resolutionNotes !== undefined
        ? req.body.resolutionNotes
        : incident.resolutionNotes;
      if (!resolutionNotes || String(resolutionNotes).trim() === '') {
        return res.status(400).json({
          message: 'resolutionNotes is required when status becomes Resolved',
        });
      }
    }

    const updated = await Incident.findByIdAndUpdate(
      id,
      allowedUpdates,
      { new: true, runValidators: true }
    );

    res.json(updated);
  } catch (err) {
    next(err);
  }
};

// DELETE /api/incidents/:id
const deleteIncident = async (req, res, next) => {
  try {
    const id = req.params.id;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ message: 'Invalid incident id' });
    }

    const incident = await Incident.findByIdAndDelete(id);
    if (!incident) {
      return res.status(404).json({ message: 'Incident not found' });
    }

    res.json({ message: 'Incident deleted' });
  } catch (err) {
    next(err);
  }
};

module.exports = {
  getIncidents,
  getStats,
  createIncident,
  updateIncident,
  deleteIncident,
};
