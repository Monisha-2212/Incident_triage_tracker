'use strict';

// API integration tests for the incident endpoints.
// Run with: node --test backend/tests/incidents.test.js
// (or `npm test` from the backend folder).
//
// These tests exercise the real Express app (src/app.js) over HTTP via
// supertest, backed by an in-memory MongoDB from mongodb-memory-server —
// no listening server, port, or external database is required.

const { describe, test, before, after, beforeEach } = require('node:test');
const assert = require('node:assert/strict');
const mongoose = require('mongoose');
const { MongoMemoryServer } = require('mongodb-memory-server');
const request = require('supertest');

const app = require('../src/app');
const Incident = require('../src/models/Incident');

const VALID_INCIDENT = {
  title: 'Database connection pool exhausted',
  description: 'The API returns 500s under load because the pool is saturated.',
  serviceName: 'api-gateway',
  severity: 'High',
  assignee: 'Alex Rivera',
};

let mongoServer;

before(async () => {
  mongoServer = await MongoMemoryServer.create();
  await mongoose.connect(mongoServer.getUri());
});

after(async () => {
  await mongoose.disconnect();
  await mongoServer.stop();
});

// Each test starts from an empty collection, so tests stay independent.
beforeEach(async () => {
  await Incident.deleteMany({});
});

// POST a valid incident through the API and return the created document.
async function createViaApi(overrides = {}) {
  const res = await request(app)
    .post('/api/incidents')
    .send({ ...VALID_INCIDENT, ...overrides })
    .expect(201);
  return res.body;
}

function patchIncident(id) {
  return request(app).patch(`/api/incidents/${id}`);
}

describe('GET /api/incidents', () => {
  test('returns an empty array when no incidents exist', async () => {
    const res = await request(app).get('/api/incidents').expect(200);

    assert.ok(Array.isArray(res.body));
    assert.equal(res.body.length, 0);
  });

  test('returns all incidents, newest first', async () => {
    const older = await Incident.create({ ...VALID_INCIDENT, title: 'Older incident' });
    const newer = await Incident.create({ ...VALID_INCIDENT, title: 'Newer incident' });

    // Pin timestamps so the expected order is deterministic.
    await Incident.collection.updateOne(
      { _id: older._id },
      { $set: { createdAt: new Date('2024-01-01T00:00:00Z') } },
    );
    await Incident.collection.updateOne(
      { _id: newer._id },
      { $set: { createdAt: new Date('2024-02-01T00:00:00Z') } },
    );

    const res = await request(app).get('/api/incidents').expect(200);

    assert.equal(res.body.length, 2);
    assert.deepEqual(
      res.body.map((incident) => incident.title),
      ['Newer incident', 'Older incident'],
    );
  });

  test('filters by status', async () => {
    await Incident.create({ ...VALID_INCIDENT, title: 'Still open' });
    await Incident.create({
      ...VALID_INCIDENT,
      title: 'Already fixed',
      status: 'Resolved',
      resolutionNotes: 'Rolled back the bad deploy.',
    });

    const res = await request(app).get('/api/incidents?status=Resolved').expect(200);

    assert.equal(res.body.length, 1);
    assert.equal(res.body[0].title, 'Already fixed');
  });

  test('filters by severity', async () => {
    await Incident.create({ ...VALID_INCIDENT, title: 'Minor glitch', severity: 'Low' });
    await Incident.create({ ...VALID_INCIDENT, title: 'Full outage', severity: 'Critical' });

    const res = await request(app).get('/api/incidents?severity=Critical').expect(200);

    assert.equal(res.body.length, 1);
    assert.equal(res.body[0].title, 'Full outage');
  });

  test('searches title, description and serviceName case-insensitively', async () => {
    await Incident.create({
      ...VALID_INCIDENT,
      title: 'Login page broken',
      description: 'Users cannot sign in.',
      serviceName: 'auth-service',
    });
    await Incident.create({
      ...VALID_INCIDENT,
      title: 'Payments failing',
      description: 'Checkout times out.',
      serviceName: 'payments-api',
    });

    const byTitle = await request(app).get('/api/incidents?search=LOGIN').expect(200);
    assert.deepEqual(
      byTitle.body.map((incident) => incident.title),
      ['Login page broken'],
    );

    const byDescription = await request(app)
      .get('/api/incidents?search=sign%20in')
      .expect(200);
    assert.deepEqual(
      byDescription.body.map((incident) => incident.title),
      ['Login page broken'],
    );

    const byService = await request(app)
      .get('/api/incidents?search=AUTH-SERVICE')
      .expect(200);
    assert.deepEqual(
      byService.body.map((incident) => incident.title),
      ['Login page broken'],
    );
  });
});

describe('POST /api/incidents', () => {
  test('creates an incident, returning 201 with defaults applied, and persists it', async () => {
    const res = await request(app).post('/api/incidents').send(VALID_INCIDENT).expect(201);

    assert.equal(res.body.title, VALID_INCIDENT.title);
    assert.equal(res.body.description, VALID_INCIDENT.description);
    assert.equal(res.body.serviceName, VALID_INCIDENT.serviceName);
    assert.equal(res.body.severity, VALID_INCIDENT.severity);
    assert.equal(res.body.assignee, VALID_INCIDENT.assignee);
    assert.equal(res.body.status, 'Open'); // schema default
    assert.equal(res.body.resolutionNotes, null); // schema default
    assert.ok(res.body._id, 'response includes the new id');
    assert.ok(res.body.createdAt && res.body.updatedAt, 'timestamps are set');

    const stored = await Incident.findById(res.body._id);
    assert.ok(stored, 'incident is persisted');
    assert.equal(stored.title, VALID_INCIDENT.title);
  });

  test('trims surrounding whitespace from string fields', async () => {
    const res = await request(app)
      .post('/api/incidents')
      .send({ ...VALID_INCIDENT, title: '  Spaced out title  ' })
      .expect(201);

    assert.equal(res.body.title, 'Spaced out title');
  });

  const REQUIRED_FIELD_MESSAGES = {
    title: 'Title is required',
    description: 'Description is required',
    serviceName: 'Service Name is required',
    severity: 'Severity is required',
  };

  for (const [field, message] of Object.entries(REQUIRED_FIELD_MESSAGES)) {
    test(`returns 400 when ${field} is missing`, async () => {
      const payload = { ...VALID_INCIDENT };
      delete payload[field];

      const res = await request(app).post('/api/incidents').send(payload).expect(400);

      assert.match(res.body.message, new RegExp(message));
      assert.equal(await Incident.countDocuments(), 0, 'nothing was stored');
    });
  }

  test('returns 400 naming every missing required field when the body is empty', async () => {
    const res = await request(app).post('/api/incidents').send({}).expect(400);

    for (const message of Object.values(REQUIRED_FIELD_MESSAGES)) {
      assert.match(res.body.message, new RegExp(message));
    }
    assert.equal(await Incident.countDocuments(), 0);
  });

  test('returns 400 for a blank (whitespace-only) title', async () => {
    const res = await request(app)
      .post('/api/incidents')
      .send({ ...VALID_INCIDENT, title: '   ' })
      .expect(400);

    assert.match(res.body.message, /Title is required/);
  });

  test('returns 400 for an invalid severity value', async () => {
    const res = await request(app)
      .post('/api/incidents')
      .send({ ...VALID_INCIDENT, severity: 'Urgent' })
      .expect(400);

    assert.match(res.body.message, /not a valid enum value for path `severity`/);
    assert.equal(await Incident.countDocuments(), 0);
  });
});

describe('PATCH /api/incidents/:id', () => {
  test('updates the status to In Progress without resolution notes', async () => {
    const created = await createViaApi();

    const res = await patchIncident(created._id).send({ status: 'In Progress' }).expect(200);

    assert.equal(res.body.status, 'In Progress');
  });

  test('rejects marking Resolved without resolutionNotes (400) and leaves the incident unchanged', async () => {
    const created = await createViaApi();

    const res = await patchIncident(created._id).send({ status: 'Resolved' }).expect(400);

    assert.equal(
      res.body.message,
      'resolutionNotes is required when status becomes Resolved',
    );

    const stored = await Incident.findById(created._id);
    assert.equal(stored.status, 'Open');
    assert.equal(stored.resolutionNotes, null);
  });

  test('rejects marking Resolved with blank resolutionNotes', async () => {
    const created = await createViaApi();

    const res = await patchIncident(created._id)
      .send({ status: 'Resolved', resolutionNotes: '   ' })
      .expect(400);

    assert.match(res.body.message, /resolutionNotes is required/);
  });

  test('accepts marking Resolved when resolutionNotes is provided', async () => {
    const created = await createViaApi();

    const res = await patchIncident(created._id)
      .send({
        status: 'Resolved',
        resolutionNotes: 'Restarted the service; pool recovered.',
      })
      .expect(200);

    assert.equal(res.body.status, 'Resolved');
    assert.equal(res.body.resolutionNotes, 'Restarted the service; pool recovered.');
  });

  test('accepts marking Resolved when the incident already has stored resolution notes', async () => {
    const created = await Incident.create({
      ...VALID_INCIDENT,
      resolutionNotes: 'Fixed by increasing the pool size.',
    });

    const res = await patchIncident(created._id).send({ status: 'Resolved' }).expect(200);

    assert.equal(res.body.status, 'Resolved');
    assert.equal(res.body.resolutionNotes, 'Fixed by increasing the pool size.');
  });

  test('returns 400 for an invalid status value', async () => {
    const created = await createViaApi();

    const res = await patchIncident(created._id).send({ status: 'Closed' }).expect(400);

    assert.match(res.body.message, /not a valid enum value/);
  });

  test('returns 400 for a malformed incident id', async () => {
    const res = await patchIncident('not-an-object-id').send({ status: 'Open' }).expect(400);

    assert.equal(res.body.message, 'Invalid incident id');
  });

  test('returns 404 for an incident that does not exist', async () => {
    const missingId = new mongoose.Types.ObjectId().toString();

    const res = await patchIncident(missingId).send({ status: 'Open' }).expect(404);

    assert.equal(res.body.message, 'Incident not found');
  });
});

describe('DELETE /api/incidents/:id', () => {
  test('deletes the incident and returns a confirmation message', async () => {
    const created = await createViaApi();

    const res = await request(app).delete(`/api/incidents/${created._id}`).expect(200);

    assert.equal(res.body.message, 'Incident deleted');
    assert.equal(
      await Incident.findById(created._id),
      null,
      'incident is gone from the database',
    );
  });

  test('returns 404 when deleting the same incident twice', async () => {
    const created = await createViaApi();
    await request(app).delete(`/api/incidents/${created._id}`).expect(200);

    const res = await request(app).delete(`/api/incidents/${created._id}`).expect(404);

    assert.equal(res.body.message, 'Incident not found');
  });

  test('returns 400 for a malformed incident id', async () => {
    const res = await request(app).delete('/api/incidents/not-an-object-id').expect(400);

    assert.equal(res.body.message, 'Invalid incident id');
  });

  test('returns 404 for an incident that does not exist', async () => {
    const missingId = new mongoose.Types.ObjectId().toString();

    const res = await request(app).delete(`/api/incidents/${missingId}`).expect(404);

    assert.equal(res.body.message, 'Incident not found');
  });
});
