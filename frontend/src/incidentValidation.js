export const SEVERITY_OPTIONS = ['Low', 'Medium', 'High', 'Critical'];

export function validateIncidentForm(values) {
  const errors = {};

  if (!values.title.trim()) {
    errors.title = 'Title is required.';
  } else if (values.title.trim().length < 3) {
    errors.title = 'Title must be at least 3 characters.';
  }

  if (!values.description.trim()) {
    errors.description = 'Description is required.';
  } else if (values.description.trim().length < 10) {
    errors.description = 'Description must be at least 10 characters.';
  }

  if (!values.serviceName.trim()) {
    errors.serviceName = 'Service name is required.';
  }

  if (!SEVERITY_OPTIONS.includes(values.severity)) {
    errors.severity = 'Please choose a valid severity.';
  }

  if (!values.assignee.trim()) {
    errors.assignee = 'Assignee is required.';
  }

  return errors;
}
