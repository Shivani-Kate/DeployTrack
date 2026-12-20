import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { createIncident, getIncidents } from '../api/incidentApi';
import { getServices } from '../api/serviceApi';
import { extractApiError } from '../api/client';
import Loader from '../components/Loader';
import ErrorMessage from '../components/ErrorMessage';
import Modal from '../components/Modal';
import StatusBadge from '../components/StatusBadge';
import Pagination from '../components/Pagination';

const SEVERITIES = ['P1', 'P2', 'P3', 'P4'];
const STATUSES = ['open', 'investigating', 'resolved'];

const INITIAL_FORM = {
  title: '',
  description: '',
  service: '',
  severity: 'P2',
};

const IncidentsPage = () => {
  const [incidents, setIncidents] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, totalPages: 1, total: 0 });
  const [services, setServices] = useState([]);

  const [filters, setFilters] = useState({
    service: '',
    severity: '',
    status: '',
    page: 1,
    limit: 10,
  });

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState(INITIAL_FORM);
  const [fieldErrors, setFieldErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const loadServicesList = useCallback(async () => {
    try {
      const data = await getServices();
      setServices(data);
    } catch {
      // Handled gracefully
    }
  }, []);

  const loadIncidents = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const data = await getIncidents(filters);
      setIncidents(data.items);
      setPagination(data.pagination);
    } catch (err) {
      setError(extractApiError(err, 'Failed to load incidents'));
    } finally {
      setLoading(false);
    }
  }, [filters]);

  useEffect(() => {
    loadServicesList();
  }, [loadServicesList]);

  useEffect(() => {
    loadIncidents();
  }, [loadIncidents]);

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
    if (!form.title.trim()) {
      errs.title = 'Incident title is required';
    } else if (form.title.trim().length > 200) {
      errs.title = 'Title cannot exceed 200 characters';
    }
    if (!form.service) errs.service = 'Service is required';
    if (!form.severity) errs.severity = 'Severity is required';
    if (form.description.length > 2000) {
      errs.description = 'Description cannot exceed 2000 characters';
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
      await createIncident({
        title: form.title.trim(),
        description: form.description.trim(),
        service: form.service,
        severity: form.severity,
      });
      setModalOpen(false);
      await loadIncidents();
    } catch (err) {
      setFormError(extractApiError(err, 'Failed to report incident'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Incidents</h1>
          <p className="page-subtitle">Coordinate triage, updates, and resolution across teams.</p>
        </div>
        <button type="button" className="btn btn-primary" onClick={openModal}>
          + Report incident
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
          value={filters.severity}
          onChange={(e) => handleFilterChange('severity', e.target.value)}
        >
          <option value="">All severities</option>
          {SEVERITIES.map((sev) => (
            <option key={sev} value={sev}>
              {sev}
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
              {st}
            </option>
          ))}
        </select>
      </div>

      <ErrorMessage message={error} onRetry={loadIncidents} />

      {loading ? (
        <Loader message="Loading incidents..." />
      ) : incidents.length === 0 ? (
        <div className="empty-state">No incidents match the selected filters.</div>
      ) : (
        <>
          <div className="table-wrapper">
            <table>
              <thead>
                <tr>
                  <th>Severity</th>
                  <th>Title</th>
                  <th>Service</th>
                  <th>Status</th>
                  <th>Reported By</th>
                  <th>Created</th>
                </tr>
              </thead>
              <tbody>
                {incidents.map((inc) => (
                  <tr key={inc._id}>
                    <td>
                      <StatusBadge value={inc.severity} />
                    </td>
                    <td style={{ fontWeight: 600 }}>
                      <Link to={`/incidents/${inc._id}`}>{inc.title}</Link>
                    </td>
                    <td>{inc.service?.name || '—'}</td>
                    <td>
                      <StatusBadge value={inc.status} />
                    </td>
                    <td>{inc.reportedBy?.name || '—'}</td>
                    <td style={{ color: 'var(--text-secondary)' }}>
                      {new Date(inc.createdAt).toLocaleString()}
                    </td>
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
        title="Report Incident"
        onClose={() => setModalOpen(false)}
      >
        <ErrorMessage message={formError} />
        <form onSubmit={handleCreate} noValidate>
          <div className="form-group">
            <label className="form-label" htmlFor="inc-title">
              Title *
            </label>
            <input
              id="inc-title"
              type="text"
              className="form-control"
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
              placeholder="e.g. Elevated 5xx error rate on checkout"
            />
            {fieldErrors.title && <p className="field-error">{fieldErrors.title}</p>}
          </div>

          <div className="form-group">
            <label className="form-label" htmlFor="inc-service">
              Affected Service *
            </label>
            <select
              id="inc-service"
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
            <label className="form-label" htmlFor="inc-severity">
              Severity *
            </label>
            <select
              id="inc-severity"
              className="form-select"
              value={form.severity}
              onChange={(e) => setForm({ ...form, severity: e.target.value })}
            >
              {SEVERITIES.map((sev) => (
                <option key={sev} value={sev}>
                  {sev}
                </option>
              ))}
            </select>
            {fieldErrors.severity && <p className="field-error">{fieldErrors.severity}</p>}
          </div>

          <div className="form-group">
            <label className="form-label" htmlFor="inc-desc">
              Description
            </label>
            <textarea
              id="inc-desc"
              className="form-textarea"
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              placeholder="Impact, symptoms, and initial observations..."
            />
            {fieldErrors.description && (
              <p className="field-error">{fieldErrors.description}</p>
            )}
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
              {submitting ? 'Submitting...' : 'Report incident'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};

export default IncidentsPage;
