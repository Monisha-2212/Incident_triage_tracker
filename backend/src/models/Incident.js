'use strict';

const mongoose = require('mongoose');

const IncidentSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, 'Title is required'],
      trim: true,
    },
    description: {
      type: String,
      required: [true, 'Description is required'],
      trim: true,
    },
    serviceName: {
      type: String,
      required: [true, 'Service Name is required'],
      trim: true,
    },
    severity: {
      type: String,
      required: [true, 'Severity is required'],
      enum: ['Low', 'Medium', 'High', 'Critical'],
    },
    status: {
      type: String,
      enum: ['Open', 'In Progress', 'Resolved'],
      default: 'Open',
    },
    assignee: {
      type: String,
      default: null,
    },
    resolutionNotes: {
      type: String,
      default: null,
    },
  },
  { timestamps: true }
);

const Incident = mongoose.model('Incident', IncidentSchema);

module.exports = Incident;
