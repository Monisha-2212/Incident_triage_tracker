import axios from 'axios';

// The Express backend mounts the incident routes at /api/incidents
// (see backend/src/app.js). Override with VITE_API_BASE_URL if needed.
const API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL ?? 'http://localhost:5000/api/incidents';

const api = axios.create({
  baseURL: API_BASE_URL,
  headers: { 'Content-Type': 'application/json' },
});

/**
 * GET /api/incidents?status=&severity=&search=
 * The backend responds with a bare array of incidents
 * (see getIncidents in backend/src/controllers/incidentController.js).
 */
export async function fetchIncidents(params = {}) {
  const { data } = await api.get('/', { params });
  if (Array.isArray(data)) return data;
  if (Array.isArray(data?.incidents)) return data.incidents;
  if (Array.isArray(data?.data)) return data.data;
  return [];
}

/**
 * GET /api/incidents/stats
 * Responds with { total, open, critical, resolved }.
 */
export async function fetchStats() {
  const { data } = await api.get('/stats');
  return {
    total: Number(data?.total ?? 0),
    open: Number(data?.open ?? 0),
    critical: Number(data?.critical ?? 0),
    resolved: Number(data?.resolved ?? 0),
  };
}

/** POST /api/incidents — responds with the created incident. */
export async function createIncident(payload) {
  const { data } = await api.post('/', payload);
  return data;
}

/** PATCH /api/incidents/:id — responds with the updated incident. */
export async function updateIncident(id, payload) {
  const { data } = await api.patch(`/${id}`, payload);
  return data;
}

/** DELETE /api/incidents/:id — responds with { message: 'Incident deleted' }. */
export async function deleteIncident(id) {
  const { data } = await api.delete(`/${id}`);
  return data;
}

/**
 * Turn an axios error into a user-friendly message.
 * The backend error handler responds with JSON { message }.
 */
export function getErrorMessage(error, fallback = 'Something went wrong. Please try again.') {
  const serverMessage = error?.response?.data?.message;

  if (serverMessage === 'resolutionNotes is required when status becomes Resolved') {
    return 'Add resolution notes before marking this incident as Resolved.';
  }
  if (serverMessage) return serverMessage;

  if (!error?.response) {
    return 'Could not reach the backend — make sure the Express server is running on http://localhost:5000, then try again.';
  }
  return fallback;
}

export { API_BASE_URL };
