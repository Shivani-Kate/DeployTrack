import { useCallback, useEffect, useState } from 'react';
import {
  createDeployment,
  deleteDeployment,
  getDeployments,
  updateDeploymentStatus,
} from '../api/deploymentApi';
import { getServices } from '../api/serviceApi';
import { extractApiError } from '../api/client';
import { useAuth } from '../context/AuthContext';
import Loader from '../components/Loader';
import ErrorMessage from '../components/ErrorMessage';
import Modal from '../components/Modal';
import StatusBadge from '../components/StatusBadge';
import Pagination from '../components/Pagination';

const ENVIRONMENTS = ['development', 'staging', 'production'];
const STATUSES = ['in_progress', 'success', 'failed', 'rolled_back'];

const INITIAL_FORM = {
  service: '',
  environment: 'staging',
  version: '',
  status: 'in_progress',
  notes: '',
};

const DeploymentsPage = () => {
  const { isAdmin } = useAuth();
  const [deployments, setDeployments] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, totalPages: 1, total: 0 });
  const [services, setServices] = useState([]);

  const [filters, setFilters] = useState({
    service: '',
    environment: '',
    status: '',
    page: 1,
    limit: 10,
  });

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [updatingId, setUpdatingId] = useState(null);

  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState(INITIAL_FORM);
  const [fieldErrors, setFieldErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const loadServicesList = useCallback(async () => {
    try {
      const data = await getServices();
      setServices(data);
    } catch {
      // Surface errors via main list if needed
    }
  }, []);

  const loadDeployments = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const data = await getDeployments(filters);
      setDeployments(data.items);
      setPagination(data.pagination);
    } catch (err) {
      setError(extractApiError(err, 'Failed to load deployments'));
    } finally {
      setLoading(false);
    }
  }, [filters]);

  useEffect(() => {
    loadServicesList();
  }, [loadServicesList]);

  useEffect(() => {
    loadDeployments();
  }, [loadDeployments]);

  const handleFilterChange = (key, value) => {
    setFilters((prev) => ({ ...prev, [key]: value, page: 1 }));
  };

  const openModal = () => {
    setForm({
      ...INITIAL_FORM,
      service: services[0]?._id || '',
    });
    setFieldErrors({});
    setFormError('');
    setModalOpen(true);
  };

  const validateForm = () => {
    const errs = {};
    if (!form.service) errs.service = 'Service is required';
    if (!form.environment) errs.environment = 'Environment is required';
    if (!form.version.trim()) {
      errs.version = 'Version is required';
    } else if (form.version.trim().length > 60) {
      errs.version = 'Version cannot exceed 60 characters';
    }
    if (form.notes.length > 1000) {
      errs.notes = 'Notes cannot exceed 1000 characters';
    }
    setFieldErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const handleCreate = async (e) => {
    e.preventDefault();
    setFormError('');
    if (!validateForm()) return;

    setSubmitting(true);
    try {
      await createDeployment({
        service: form.service,
        environment: form.environment,
        version: form.version.trim(),
        status: form.status,
        notes: form.notes.trim(),
      });
      setModalOpen(false);
      await loadDeployments();
    } catch (err) {
      setFormError(extractApiError(err, 'Failed to log deployment'));
    } finally {
      setSubmitting(false);
    }
  };

  const handleStatusChange = async (id, nextStatus) => {
    setUpdatingId(id);
    setError('');
    try {
      const updated = await updateDeploymentStatus(id, { status: nextStatus });
      setDeployments((prev) => prev.map((d) => (d._id === id ? updated : d)));
    } catch (err) {
      setError(extractApiError(err, 'Failed to update status'));
    } finally {
      setUpdatingId(null);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await deleteDeployment(deleteTarget._id);
      setDeleteTarget(null);
      await loadDeployments();
    } catch (err) {
      setError(extractApiError(err, 'Failed to delete deployment'));
      setDeleteTarget(null);
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Deployments</h1>
          <p className="page-subtitle">Track release rollouts across environments.</p>
        </div>
        <button type="button" className="btn btn-primary" onClick={openModal}>
          + Log deployment
        </button>
      </div>

      <div className="filter-bar">
        <select
          className="form-select"
          value={filters.service}
          onChange={(e) => handleFilterChange('service', e.target.value)}
        >
          <option value="">All services</option>
          {services.map((svc) => (
            <option key={svc._id} value={svc._id}>
              {svc.name}
            </option>
          ))}
        </select>

        <select
          className="form-select"
          value={filters.environment}
          onChange={(e) => handleFilterChange('environment', e.target.value)}
        >
          <option value="">All environments</option>
          {ENVIRONMENTS.map((env) => (
            <option key={env} value={env}>
              {env}
            </option>
          ))}
        </select>

        <select
          className="form-select"
          value={filters.status}
          onChange={(e) => handleFilterChange('status', e.target.value)}
        >
          <option value="">All statuses</option>
          {STATUSES.map((st) => (
            <option key={st} value={st}>
              {st.replace('_', ' ')}
            </option>
          ))}
        </select>
      </div>

      <ErrorMessage message={error} onRetry={loadDeployments} />

      {loading ? (
        <Loader message="Loading deployments..." />
      ) : deployments.length === 0 ? (
        <div className="empty-state">No deployments match the selected filters.</div>
      ) : (
        <>
          <div className="table-wrapper">
            <table>
              <thead>
                <tr>
                  <th>Service</th>
                  <th>Version</th>
                  <th>Environment</th>
                  <th>Status</th>
                  <th>Deployed By</th>
                  <th>Deployed At</th>
                  <th>Update Status</th>
                  {isAdmin && <th>Actions</th>}
                </tr>
              </thead>
              <tbody>
                {deployments.map((dep) => (
                  <tr key={dep._id}>
                    <td style={{ fontWeight: 600 }}>{dep.service?.name || '—'}</td>
                    <td className="mono">{dep.version}</td>
                    <td>
                      <StatusBadge value={dep.environment} />
                    </td>
                    <td>
                      <StatusBadge value={dep.status} />
                    </td>
                    <td>{dep.deployedBy?.name || '—'}</td>
                    <td style={{ color: 'var(--text-secondary)' }}>
                      {new Date(dep.deployedAt).toLocaleString()}
                    </td>
                    <td>
                      <select
                        className="form-select"
                        style={{ padding: '0.3rem 0.5rem', fontSize: '0.8rem' }}
                        value={dep.status}
                        disabled={updatingId === dep._id}
                        onChange={(e) => handleStatusChange(dep._id, e.target.value)}
                      >
                        {STATUSES.map((st) => (
                          <option key={st} value={st}>
                            {st.replace('_', ' ')}
                          </option>
                        ))}
                      </select>
                    </td>
                    {isAdmin && (
                      <td>
                        <button
                          type="button"
                          className="btn btn-danger btn-sm"
                          onClick={() => setDeleteTarget(dep)}
                        >
                          Delete
                        </button>
                      </td>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <Pagination
            page={pagination.page}
            totalPages={pagination.totalPages}
            total={pagination.total}
            onPageChange={(nextPage) => setFilters((prev) => ({ ...prev, page: nextPage }))}
          />
        </>
      )}

      <Modal
        isOpen={modalOpen}
        title="Log Deployment"
        onClose={() => setModalOpen(false)}
      >
        <ErrorMessage message={formError} />
        <form onSubmit={handleCreate} noValidate>
          <div className="form-group">
            <label className="form-label" htmlFor="dep-service">
              Service *
            </label>
            <select
              id="dep-service"
              className="form-select"
              value={form.service}
              onChange={(e) => setForm({ ...form, service: e.target.value })}
            >
              <option value="">Select a service</option>
              {services.map((svc) => (
                <option key={svc._id} value={svc._id}>
                  {svc.name}
                </option>
              ))}
            </select>
            {fieldErrors.service && <p className="field-error">{fieldErrors.service}</p>}
          </div>

          <div className="form-group">
            <label className="form-label" htmlFor="dep-env">
              Environment *
            </label>
            <select
              id="dep-env"
              className="form-select"
              value={form.environment}
              onChange={(e) => setForm({ ...form, environment: e.target.value })}
            >
              {ENVIRONMENTS.map((env) => (
                <option key={env} value={env}>
                  {env}
                </option>
              ))}
            </select>
            {fieldErrors.environment && (
              <p className="field-error">{fieldErrors.environment}</p>
            )}
          </div>

          <div className="form-group">
            <label className="form-label" htmlFor="dep-version">
              Version *
            </label>
            <input
              id="dep-version"
              type="text"
              className="form-control"
              value={form.version}
              onChange={(e) => setForm({ ...form, version: e.target.value })}
              placeholder="v1.4.2"
            />
            {fieldErrors.version && <p className="field-error">{fieldErrors.version}</p>}
          </div>

          <div className="form-group">
            <label className="form-label" htmlFor="dep-status">
              Initial Status
            </label>
            <select
              id="dep-status"
              className="form-select"
              value={form.status}
              onChange={(e) => setForm({ ...form, status: e.target.value })}
            >
              {STATUSES.map((st) => (
                <option key={st} value={st}>
                  {st.replace('_', ' ')}
                </option>
              ))}
            </select>
          </div>

          <div className="form-group">
            <label className="form-label" htmlFor="dep-notes">
              Release Notes
            </label>
            <textarea
              id="dep-notes"
              className="form-textarea"
              value={form.notes}
              onChange={(e) => setForm({ ...form, notes: e.target.value })}
              placeholder="Changelog or rollout notes..."
            />
            {fieldErrors.notes && <p className="field-error">{fieldErrors.notes}</p>}
          </div>

          <div className="modal-actions">
            <button
              type="button"
              className="btn btn-secondary"
              onClick={() => setModalOpen(false)}
            >
              Cancel
            </button>
            <button type="submit" className="btn btn-primary" disabled={submitting}>
              {submitting ? 'Logging...' : 'Log deployment'}
            </button>
          </div>
        </form>
      </Modal>

      <Modal
        isOpen={Boolean(deleteTarget)}
        title="Delete Deployment"
        onClose={() => setDeleteTarget(null)}
      >
        <p style={{ color: 'var(--text-secondary)' }}>
          Delete deployment <strong>{deleteTarget?.version}</strong> for{' '}
          <strong>{deleteTarget?.service?.name}</strong>?
        </p>
        <div className="modal-actions">
          <button
            type="button"
            className="btn btn-secondary"
            onClick={() => setDeleteTarget(null)}
          >
            Cancel
          </button>
          <button
            type="button"
            className="btn btn-danger"
            disabled={deleting}
            onClick={handleConfirmDelete}
          >
            {deleting ? 'Deleting...' : 'Delete'}
          </button>
        </div>
      </Modal>
    </div>
  );
};

export default DeploymentsPage;
