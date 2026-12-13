import PropTypes from 'prop-types';
import {
  Activity,
  AlertOctagon,
  CheckCircle2,
  ClipboardList,
} from 'lucide-react';

const CARDS = [
  { key: 'total', label: 'Total Incidents', icon: ClipboardList, className: 'card-total' },
  { key: 'open', label: 'Open', icon: Activity, className: 'card-open' },
  { key: 'critical', label: 'Critical', icon: AlertOctagon, className: 'card-critical' },
  { key: 'resolved', label: 'Resolved', icon: CheckCircle2, className: 'card-resolved' },
];

export default function SummaryCards({ stats, loading }) {
  return (
    <section className="summary-grid" aria-label="Incident summary">
      {CARDS.map(({ key, label, icon: Icon, className }) => (
        <article key={key} className={`summary-card ${className}`}>
          <span className="summary-icon" aria-hidden="true">
            <Icon size={22} strokeWidth={2} />
          </span>
          <div className="summary-text">
            <p className="summary-label">{label}</p>
            <p className="summary-value">{loading ? '—' : stats[key] ?? 0}</p>
          </div>
        </article>
      ))}
    </section>
  );
}

SummaryCards.propTypes = {
  stats: PropTypes.shape({
    total: PropTypes.number,
    open: PropTypes.number,
    critical: PropTypes.number,
    resolved: PropTypes.number,
  }).isRequired,
  loading: PropTypes.bool,
};

SummaryCards.defaultProps = {
  loading: false,
};
