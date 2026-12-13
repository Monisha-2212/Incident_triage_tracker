import { useEffect, useState } from 'react';
import PropTypes from 'prop-types';
import { Trash2 } from 'lucide-react';

const STATUS_OPTIONS = ['Open', 'In Progress', 'Resolved'];

const incidentShape = PropTypes.shape({
  _id: PropTypes.string.isRequired,
  title: PropTypes.string,
  description: PropTypes.string,
  serviceName: PropTypes.string,
  severity: PropTypes.string,
  status: PropTypes.string,
  assignee: PropTypes.string,
  resolutionNotes: PropTypes.string,
  createdAt: PropTypes.string,
});

function formatDate(value) {
  if (!value) return 'Unknown date';
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? 'Unknown date' : date.toLocaleString();
}

export default function IncidentCard({ incident, onStatusChange, onDelete, actionLoading }) {
  const [selectedStatus, setSelectedStatus] = useState(incident.status);
  const [resolutionNotes, setResolutionNotes] = useState(incident.resolutionNotes ?? '');
  const [needsNotes, setNeedsNotes] = useState(false);
  const [notesError, setNotesError] = useState('');

  // Keep the local controls in sync when the parent refreshes the list.
  useEffect(() => {
    setSelectedStatus(incident.status);
    setResolutionNotes(incident.resolutionNotes ?? '');
    setNeedsNotes(false);
    setNotesError('');
  }, [incident.status, incident.resolutionNotes]);

  const severityClass = `severity-${String(incident.severity ?? '').toLowerCase()}`;
  const statusClass = `status-${String(incident.status ?? '').toLowerCase().replace(/\s+/g, '-')}`;

  const handleStatusSelect = (event) => {
    const nextStatus = event.target.value;
    setSelectedStatus(nextStatus);

    if (nextStatus === 'Resolved' && !(resolutionNotes ?? '').trim()) {
      // The backend rejects a Resolved status without resolutionNotes,
      // so reveal the notes input and let the user confirm with "Save status".
      setNeedsNotes(true);
      setNotesError('Resolution notes are required to mark this incident as Resolved.');
      return;
    }

    setNeedsNotes(false);
    setNotesError('');
    onStatusChange(incident._id, nextStatus, resolutionNotes.trim() || undefined);
  };

  const handleSaveResolved = () => {
    if (!resolutionNotes.trim()) {
      setNotesError('Resolution notes are required to mark this incident as Resolved.');
      return;
    }
    setNotesError('');
    setNeedsNotes(false);
    onStatusChange(incident._id, 'Resolved', resolutionNotes.trim());
  };

  const showNotesInput = needsNotes || (selectedStatus === 'Resolved' && incident.status === 'Resolved');

  return (
    <article className="incident-card">
      <div className="incident-card-top">
        <span className={`badge badge-severity ${severityClass}`}>{incident.severity}</span>
        <span className={`badge badge-status ${statusClass}`}>{incident.status}</span>
      </div>

      <h3 className="incident-title">{incident.title}</h3>
      <p className="incident-description">{incident.description}</p>

      <dl className="incident-meta">
        <div>
          <dt>Service</dt>
          <dd>{incident.serviceName}</dd>
        </div>
        <div>
          <dt>Assignee</dt>
          <dd>{incident.assignee || 'Unassigned'}</dd>
        </div>
        <div>
          <dt>Reported</dt>
          <dd>{formatDate(incident.createdAt)}</dd>
        </div>
      </dl>

      {incident.resolutionNotes && (
        <div className="resolution-notes">
          <strong>Resolution notes:</strong> {incident.resolutionNotes}
        </div>
      )}

      <div className="incident-actions">
        <div className="form-field">
          <label htmlFor={`status-${incident._id}`}>Status</label>
          <select
            id={`status-${incident._id}`}
            className="select-input"
            value={selectedStatus}
            disabled={actionLoading}
            onChange={handleStatusSelect}
          >
            {STATUS_OPTIONS.map((status) => (
              <option key={status} value={status}>
                {status}
              </option>
            ))}
          </select>
        </div>

        <button
          type="button"
          className="btn-danger"
          onClick={() => onDelete(incident)}
          disabled={actionLoading}
        >
          <Trash2 size={15} aria-hidden="true" /> Delete
        </button>
      </div>

      {showNotesInput && (
        <div className="form-field resolution-field">
          <label htmlFor={`resolution-${incident._id}`}>Resolution Notes *</label>
          <textarea
            id={`resolution-${incident._id}`}
            className="text-input"
            rows="3"
            placeholder="How was this resolved?"
            value={resolutionNotes}
            onChange={(event) => {
              setResolutionNotes(event.target.value);
              if (event.target.value.trim()) setNotesError('');
            }}
            aria-invalid={Boolean(notesError)}
          />
          {notesError && (
            <p className="field-error" role="alert">
              {notesError}
            </p>
          )}
          {needsNotes && (
            <button
              type="button"
              className="btn-primary btn-small"
              onClick={handleSaveResolved}
              disabled={actionLoading}
            >
              {actionLoading ? 'Saving…' : 'Save status'}
            </button>
          )}
        </div>
      )}
    </article>
  );
}

IncidentCard.propTypes = {
  incident: incidentShape.isRequired,
  onStatusChange: PropTypes.func.isRequired,
  onDelete: PropTypes.func.isRequired,
  actionLoading: PropTypes.bool,
};

IncidentCard.defaultProps = {
  actionLoading: false,
};
