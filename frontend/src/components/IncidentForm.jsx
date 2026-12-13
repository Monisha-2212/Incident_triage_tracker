import { useState } from 'react';
import PropTypes from 'prop-types';
import { AlertCircle, PlusCircle } from 'lucide-react';
import { SEVERITY_OPTIONS, validateIncidentForm } from '../incidentValidation';

const INITIAL_FORM = {
  title: '',
  description: '',
  serviceName: '',
  severity: 'Medium',
  assignee: '',
};

export default function IncidentForm({ onCreate, creating }) {
  const [form, setForm] = useState(INITIAL_FORM);
  const [errors, setErrors] = useState({});
  const [touched, setTouched] = useState({});

  const updateField = (field, value) => {
    const nextForm = { ...form, [field]: value };
    setForm(nextForm);
    if (touched[field]) {
      setErrors(validateIncidentForm(nextForm));
    }
  };

  const handleBlur = (field) => {
    setTouched((prev) => ({ ...prev, [field]: true }));
    setErrors(validateIncidentForm(form));
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    const validationErrors = validateIncidentForm(form);
    setErrors(validationErrors);
    setTouched({ title: true, description: true, serviceName: true, severity: true, assignee: true });

    if (Object.keys(validationErrors).length > 0) return;

    const created = await onCreate({
      title: form.title.trim(),
      description: form.description.trim(),
      serviceName: form.serviceName.trim(),
      severity: form.severity,
      assignee: form.assignee.trim(),
    });

    if (created) {
      setForm(INITIAL_FORM);
      setErrors({});
      setTouched({});
    }
  };

  const fieldError = (field) => (touched[field] ? errors[field] : undefined);

  return (
    <section className="panel" aria-labelledby="report-incident-heading">
      <div className="panel-header">
        <div>
          <h2 id="report-incident-heading">Report New Incident</h2>
          <p>Log a bug or outage for the team to triage.</p>
        </div>
      </div>

      <form className="incident-form" onSubmit={handleSubmit} noValidate>
        <div className="form-row">
          <div className="form-field">
            <label htmlFor="incident-title">Title *</label>
            <input
              id="incident-title"
              type="text"
              className="text-input"
              placeholder="e.g. Login page returns 500 errors"
              value={form.title}
              onChange={(event) => updateField('title', event.target.value)}
              onBlur={() => handleBlur('title')}
              aria-invalid={Boolean(fieldError('title'))}
              aria-describedby={fieldError('title') ? 'title-error' : undefined}
            />
            {fieldError('title') && (
              <p className="field-error" id="title-error" role="alert">
                <AlertCircle size={13} aria-hidden="true" /> {fieldError('title')}
              </p>
            )}
          </div>

          <div className="form-field">
            <label htmlFor="incident-serviceName">Service Name *</label>
            <input
              id="incident-serviceName"
              type="text"
              className="text-input"
              placeholder="e.g. auth-service"
              value={form.serviceName}
              onChange={(event) => updateField('serviceName', event.target.value)}
              onBlur={() => handleBlur('serviceName')}
              aria-invalid={Boolean(fieldError('serviceName'))}
              aria-describedby={fieldError('serviceName') ? 'serviceName-error' : undefined}
            />
            {fieldError('serviceName') && (
              <p className="field-error" id="serviceName-error" role="alert">
                <AlertCircle size={13} aria-hidden="true" /> {fieldError('serviceName')}
              </p>
            )}
          </div>
        </div>

        <div className="form-field">
          <label htmlFor="incident-description">Description *</label>
          <textarea
            id="incident-description"
            className="text-input"
            rows="4"
            placeholder="What happened, how to reproduce it, and the impact…"
            value={form.description}
            onChange={(event) => updateField('description', event.target.value)}
            onBlur={() => handleBlur('description')}
            aria-invalid={Boolean(fieldError('description'))}
            aria-describedby={fieldError('description') ? 'description-error' : undefined}
          />
          {fieldError('description') && (
            <p className="field-error" id="description-error" role="alert">
              <AlertCircle size={13} aria-hidden="true" /> {fieldError('description')}
            </p>
          )}
        </div>

        <div className="form-row">
          <div className="form-field">
            <label htmlFor="incident-severity">Severity *</label>
            <select
              id="incident-severity"
              className="select-input"
              value={form.severity}
              onChange={(event) => updateField('severity', event.target.value)}
              onBlur={() => handleBlur('severity')}
              aria-invalid={Boolean(fieldError('severity'))}
              aria-describedby={fieldError('severity') ? 'severity-error' : undefined}
            >
              {SEVERITY_OPTIONS.map((severity) => (
                <option key={severity} value={severity}>
                  {severity}
                </option>
              ))}
            </select>
            {fieldError('severity') && (
              <p className="field-error" id="severity-error" role="alert">
                <AlertCircle size={13} aria-hidden="true" /> {fieldError('severity')}
              </p>
            )}
          </div>

          <div className="form-field">
            <label htmlFor="incident-assignee">Assignee *</label>
            <input
              id="incident-assignee"
              type="text"
              className="text-input"
              placeholder="e.g. Alex Morgan"
              value={form.assignee}
              onChange={(event) => updateField('assignee', event.target.value)}
              onBlur={() => handleBlur('assignee')}
              aria-invalid={Boolean(fieldError('assignee'))}
              aria-describedby={fieldError('assignee') ? 'assignee-error' : undefined}
            />
            {fieldError('assignee') && (
              <p className="field-error" id="assignee-error" role="alert">
                <AlertCircle size={13} aria-hidden="true" /> {fieldError('assignee')}
              </p>
            )}
          </div>
        </div>

        <button type="submit" className="btn-primary" disabled={creating}>
          <PlusCircle size={16} aria-hidden="true" />
          {creating ? 'Submitting…' : 'Report Incident'}
        </button>
      </form>
    </section>
  );
}

IncidentForm.propTypes = {
  onCreate: PropTypes.func.isRequired,
  creating: PropTypes.bool,
};

IncidentForm.defaultProps = {
  creating: false,
};
