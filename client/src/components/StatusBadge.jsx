const BADGE_CLASS_MAP = {
  // Deployment statuses
  success: 'badge-success',
  failed: 'badge-danger',
  in_progress: 'badge-info',
  rolled_back: 'badge-purple',
  // Incident statuses
  open: 'badge-danger',
  investigating: 'badge-warning',
  resolved: 'badge-success',
  // Severities
  P1: 'badge-danger',
  P2: 'badge-warning',
  P3: 'badge-info',
  P4: 'badge-neutral',
  // Environments & Service states
  production: 'badge-danger',
  staging: 'badge-warning',
  development: 'badge-info',
  active: 'badge-success',
  inactive: 'badge-neutral',
};

const LABEL_MAP = {
  in_progress: 'In Progress',
  rolled_back: 'Rolled Back',
};

const StatusBadge = ({ value }) => {
  const variant = BADGE_CLASS_MAP[value] || 'badge-neutral';
  const label = LABEL_MAP[value] || value;
  return <span className={`badge ${variant}`}>{label}</span>;
};

export default StatusBadge;
