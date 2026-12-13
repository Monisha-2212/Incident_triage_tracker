import PropTypes from 'prop-types';
import { RotateCcw, Search } from 'lucide-react';

const STATUS_OPTIONS = [
  { value: 'All', label: 'All Statuses' },
  { value: 'Open', label: 'Open' },
  { value: 'In Progress', label: 'In Progress' },
  { value: 'Resolved', label: 'Resolved' },
];

const SEVERITY_OPTIONS = [
  { value: 'All', label: 'All Severities' },
  { value: 'Low', label: 'Low' },
  { value: 'Medium', label: 'Medium' },
  { value: 'High', label: 'High' },
  { value: 'Critical', label: 'Critical' },
];

export default function FilterBar({ filters, onChange, onClear, resultCount }) {
  const hasActiveFilters =
    filters.status !== 'All' || filters.severity !== 'All' || filters.search.trim() !== '';

  return (
    <section className="panel filter-panel" aria-label="Filter and search incidents">
      <div className="panel-header">
        <div>
          <h2>Incidents</h2>
          <p>
            {resultCount === 1 ? '1 incident' : `${resultCount} incidents`}
            {hasActiveFilters ? ' matching your filters' : ' in total'}
          </p>
        </div>
        {hasActiveFilters && (
          <button type="button" className="btn-ghost" onClick={onClear}>
            <RotateCcw size={15} aria-hidden="true" /> Clear filters
          </button>
        )}
      </div>

      <div className="filter-bar">
        <div className="filter-field filter-search">
          <label htmlFor="search-input">Search</label>
          <div className="search-wrap">
            <Search size={16} className="search-icon" aria-hidden="true" />
            <input
              id="search-input"
              type="search"
              className="text-input"
              placeholder="Search title, description or service…"
              value={filters.search}
              onChange={(event) => onChange('search', event.target.value)}
            />
          </div>
        </div>

        <div className="filter-field">
          <label htmlFor="status-filter">Status</label>
          <select
            id="status-filter"
            className="select-input"
            value={filters.status}
            onChange={(event) => onChange('status', event.target.value)}
          >
            {STATUS_OPTIONS.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        </div>

        <div className="filter-field">
          <label htmlFor="severity-filter">Severity</label>
          <select
            id="severity-filter"
            className="select-input"
            value={filters.severity}
            onChange={(event) => onChange('severity', event.target.value)}
          >
            {SEVERITY_OPTIONS.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        </div>
      </div>
    </section>
  );
}

FilterBar.propTypes = {
  filters: PropTypes.shape({
    status: PropTypes.string,
    severity: PropTypes.string,
    search: PropTypes.string,
  }).isRequired,
  onChange: PropTypes.func.isRequired,
  onClear: PropTypes.func.isRequired,
  resultCount: PropTypes.number.isRequired,
};
