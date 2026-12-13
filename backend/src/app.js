'use strict';

const express = require('express');
const cors = require('cors');
const incidentRoutes = require('./routes/incidentRoutes');
const errorHandler = require('./middleware/errorHandler');

// App factory separated from server.js so it can be imported (and the
// MongoDB connection / listen call kept out of it).
const app = express();

app.use(cors());
app.use(express.json());

// Health check
app.get('/', (req, res) => {
  res.json({ message: 'Incident & Bug Triage Tracker API is running' });
});

// Routes
app.use('/api/incidents', incidentRoutes);

// 404 for unmatched routes
app.use((req, res) => {
  res.status(404).json({ message: `Not Found: ${req.method} ${req.originalUrl}` });
});

// Central error handler (must be last)
app.use(errorHandler);

module.exports = app;
