import { useCallback, useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Inbox,
  RefreshCw,
  X,
  Zap,
} from 'lucide-react';
import SummaryCards from './components/SummaryCards';
import IncidentForm from './components/IncidentForm';
import FilterBar from './components/FilterBar';
import IncidentCard from './components/IncidentCard';
import {
  createIncident,
  deleteIncident,
  fetchIncidents,
  fetchStats,
  getErrorMessage,
  updateIncident,
  API_BASE_URL,
} from './api';
import './App.css';

const INITIAL_STATS = { total: 0, open: 0, critical: 0, resolved: 0 };
const ALL_FILTERS = { status: 'All', severity: 'All', search: '' };

function buildParams(filters, searchValue) {
  const params = {};
  if (filters.status && filters.status !== 'All') params.status = filters.status;
  if (filters.severity && filters.severity !== 'All') params.severity = filters.severity;
  if (searchValue && searchValue.trim()) params.search = searchValue.trim();
  return params;
}

export default function App() {
  const [incidents, setIncidents] = useState([]);
  const [stats, setStats] = useState(INITIAL_STATS);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [creating, setCreating] = useState(false);
  const [pendingIds, setPendingIds] = useState({});
  const [syncVersion, setSyncVersion] = useState(0);

  const [filters, setFilters] = useState(ALL_FILTERS);
  const [debouncedSearch, setDebouncedSearch] = useState('');

  const requestIdRef = useRef(0);

  // Debounce the text search so typing does not refetch on every keystroke.
  useEffect(() => {
    const timer = window.setTimeout(() => setDebouncedSearch(filters.search), 300);
    return () => window.clearTimeout(timer);
  }, [filters.search]);

  const loadData = useCallback(
    async (options = {}) => {
      const {
        silent = false,
        filters: activeFilters = filters,
        search: searchValue = debouncedSearch,
      } = options;

      const requestId = ++requestIdRef.current;
      if (!silent) {
        setLoading(true);
        setError('');
      }

      try {
        const [incidentData, statsData] = await Promise.all([
          fetchIncidents(buildParams(activeFilters, searchValue)),
          fetchStats(),
        ]);
        if (requestId !== requestIdRef.current) return;
        setIncidents(incidentData);
        setStats(statsData);
        if (silent) setError('');
      } catch (err) {
        if (requestId !== requestIdRef.current) return;
        setError(
          getErrorMessage(
            err,
            'Could not load incidents. Check that the backend is running, then try again.',
          ),
        );
      } finally {
        if (requestId === requestIdRef.current && !silent) setLoading(false);
      }
    },
    [filters, debouncedSearch],
  );

  useEffect(() => {
    loadData();
  }, [loadData]);

  const refreshStats = useCallback(async () => {
    try {
      setStats(await fetchStats());
    } catch {
      // Keep the last known counts if the stats refresh fails.
    }
  }, []);

  const setPending = (id, value) => {
    setPendingIds((prev) => ({ ...prev, [id]: value }));
  };

  const handleFilterChange = (field, value) => {
    setSuccess('');
    setFilters((prev) => ({ ...prev, [field]: value }));
  };

  const handleClearFilters = () => {
    setSuccess('');
    setFilters(ALL_FILTERS);
  };

  const hasActiveFilters =
    filters.status !== 'All' || filters.severity !== 'All' || filters.search.trim() !== '';

  const handleCreate = async (payload) => {
    setCreating(true);
    setError('');
    setSuccess('');

    try {
      const created = await createIncident(payload);
      // Reset filters so the newly reported incident is visible in the list.
      setFilters(ALL_FILTERS);
      setDebouncedSearch('');
      await loadData({ silent: true, filters: ALL_FILTERS, search: '' });
      setSuccess('Incident reported successfully.');
      return created;
    } catch (err) {
      setError(getErrorMessage(err, 'Could not report this incident. Please try again.'));
      return null;
    } finally {
      setCreating(false);
    }
  };

  const handleStatusChange = async (id, status, resolutionNotes) => {
    const payload = { status };
    if (resolutionNotes !== undefined) payload.resolutionNotes = resolutionNotes;

    setPending(id, true);
    setError('');
    setSuccess('');

    try {
      const updated = await updateIncident(id, payload);
      setIncidents((prev) =>
        prev.map((incident) =>
          incident._id === id
            ? updated && typeof updated === 'object'
              ? updated
              : { ...incident, ...payload }
            : incident,
        ),
      );
      await refreshStats();
      setSuccess(`Incident status updated to ${status}.`);
    } catch (err) {
      setError(getErrorMessage(err, 'Could not update this incident. Please try again.'));
      // Remount the cards so selectors reset to the server's current values.
      setSyncVersion((version) => version + 1);
    } finally {
      setPending(id, false);
    }
  };

  const handleDelete = async (incident) => {
    const confirmed = window.confirm(
      `Delete "${incident.title}"? This cannot be undone.`,
    );
    if (!confirmed) return;

    setPending(incident._id, true);
    setError('');
    setSuccess('');

    try {
      await deleteIncident(incident._id);
      setIncidents((prev) => prev.filter((item) => item._id !== incident._id));
      await refreshStats();
      setSuccess('Incident deleted.');
    } catch (err) {
      setError(getErrorMessage(err, 'Could not delete this incident. Please try again.'));
    } finally {
      setPending(incident._id, false);
    }
  };

  return (
    <div className="app-shell">
      <header className="topbar">
        <div className="brand">
          <span className="brand-mark" aria-hidden="true">
            <Zap size={22} />
          </span>
          <div>
            <h1>Incident &amp; Bug Triage Tracker</h1>
            <p>Track, filter and resolve production incidents</p>
          </div>
        </div>
        <button
          type="button"
          className="btn-secondary"
          onClick={() => loadData()}
          disabled={loading}
        >
          <RefreshCw size={15} aria-hidden="true" className={loading ? 'spin' : undefined} />
          Refresh
        </button>
      </header>

      <main className="dashboard">
        <SummaryCards stats={stats} loading={loading} />

        {error && (
          <div className="banner banner-error" role="alert">
            <AlertCircle size={18} className="banner-icon" aria-hidden="true" />
            <div className="banner-text">
              <strong>Something went wrong</strong>
              <p>{error}</p>
            </div>
            <button type="button" className="btn-ghost btn-small" onClick={() => loadData()}>
              Retry
            </button>
            <button
              type="button"
              className="icon-btn"
              onClick={() => setError('')}
              aria-label="Dismiss error"
            >
              <X size={16} aria-hidden="true" />
            </button>
          </div>
        )}

        {success && (
          <div className="banner banner-success" role="status">
            <CheckCircle2 size={18} className="banner-icon" aria-hidden="true" />
            <p className="banner-text">{success}</p>
            <button
              type="button"
              className="icon-btn"
              onClick={() => setSuccess('')}
              aria-label="Dismiss success message"
            >
              <X size={16} aria-hidden="true" />
            </button>
          </div>
        )}

        <div className="layout-grid">
          <aside className="sidebar">
            <IncidentForm onCreate={handleCreate} creating={creating} />
          </aside>

          <section className="main-column">
            <FilterBar
              filters={filters}
              onChange={handleFilterChange}
              onClear={handleClearFilters}
              resultCount={incidents.length}
            />

            {loading ? (
              <div className="panel loading-state" aria-live="polite">
                <span className="spinner" aria-hidden="true" />
                <p>Loading incidents…</p>
              </div>
            ) : incidents.length === 0 ? (
              <div className="panel empty-state">
                <Inbox size={40} className="empty-icon" aria-hidden="true" />
                <h2>No incidents found</h2>
                <p>
                  {hasActiveFilters
                    ? 'No incidents match your current filters. Try broadening your search.'
                    : 'There are no incidents yet. Use the form to report the first one.'}
                </p>
                {hasActiveFilters && (
                  <button type="button" className="btn-secondary" onClick={handleClearFilters}>
                    Clear filters
                  </button>
                )}
              </div>
            ) : (
              <div className="incident-grid">
                {incidents.map((incident) => (
                  <IncidentCard
                    key={`${incident._id}-${syncVersion}`}
                    incident={incident}
                    onStatusChange={handleStatusChange}
                    onDelete={handleDelete}
                    actionLoading={Boolean(pendingIds[incident._id])}
                  />
                ))}
              </div>
            )}
          </section>
        </div>

        <footer className="dashboard-footer">
          Connected to <code>{API_BASE_URL}</code>
        </footer>
      </main>
    </div>
  );
}
