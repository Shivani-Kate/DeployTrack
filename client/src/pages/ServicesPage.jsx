import { useCallback, useEffect, useState } from 'react';
import {
  createService,
  deleteService,
  getServices,
  updateService,
} from '../api/serviceApi';
import { extractApiError } from '../api/client';
import { useAuth } from '../context/AuthContext';
import Loader from '../components/Loader';
import ErrorMessage from '../components/ErrorMessage';
import Modal from '../components/Modal';
import StatusBadge from '../components/StatusBadge';

const INITIAL_FORM = {
  name: '',
  description: '',
  repoUrl: '',
  isActive: true,
};

const isValidHttpUrl = (value) => {
  if (!value.trim()) return true;
  try {
    const parsed = new URL(value.trim());
    return parsed.protocol === 'http:' || parsed.protocol === 'https:';
  } catch {
    return false;
  }
};

const ServicesPage = () => {
  const { isAdmin } = useAuth();
  const [services, setServices] = useState([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [modalOpen, setModalOpen] = useState(false);
  const [editingService, setEditingService] = useState(null);
  const [form, setForm] = useState(INITIAL_FORM);
  const [fieldErrors, setFieldErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [saving, setSaving] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const loadServices = useCallback(async (query = '') => {
    setLoading(true);
    setError('');
    try {
      const data = await getServices(query);
      setServices(data);
    } catch (err) {
      setError(extractApiError(err, 'Failed to load services'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const timer = setTimeout(() => {
      loadServices(search.trim());
    }, 200);
    return () => clearTimeout(timer);
  }, [search, loadServices]);

  const openCreateModal = () => {
    setEditingService(null);
    setForm(INITIAL_FORM);
    setFieldErrors({});
    setFormError('');
    setModalOpen(true);
  };

  const openEditModal = (svc) => {
    setEditingService(svc);
    setForm({
      name: svc.name || '',
      description: svc.description || '',
      repoUrl: svc.repoUrl || '',
      isActive: Boolean(svc.isActive),
    });
    setFieldErrors({});
    setFormError('');
    setModalOpen(true);
  };

  const validateForm = () => {
    const errs = {};
    if (!form.name.trim()) {
      errs.name = 'Service name is required';
    } else if (form.name.trim().length > 100) {
      errs.name = 'Service name cannot exceed 100 characters';
    }
    if (form.description.length > 500) {
      errs.description = 'Description cannot exceed 500 characters';
    }
    if (!isValidHttpUrl(form.repoUrl)) {
      errs.repoUrl = 'Repository URL must be a valid http or https URL';
    }
    setFieldErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setFormError('');
    if (!validateForm()) return;

    setSaving(true);
    try {
      const payload = {
        name: form.name.trim(),
        description: form.description.trim(),
        repoUrl: form.repoUrl.trim(),
        isActive: form.isActive,
      };
      if (editingService) {
        await updateService(editingService._id, payload);
      } else {
        await createService(payload);
      }
      setModalOpen(false);
      await loadServices(search.trim());
    } catch (err) {
      setFormError(extractApiError(err, 'Unable to save service'));
    } finally {
      setSaving(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    setError('');
    try {
      await deleteService(deleteTarget._id);
      setDeleteTarget(null);
      await loadServices(search.trim());
    } catch (err) {
      setError(extractApiError(err, 'Unable to delete service'));
      setDeleteTarget(null);
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Services</h1>
          <p className="page-subtitle">Manage registered microservices and repositories.</p>
        </div>
        <button type="button" className="btn btn-primary" onClick={openCreateModal}>
          + Add service
        </button>
      </div>

      <div className="filter-bar">
        <input
          type="search"
          className="form-control"
          placeholder="Search services..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          style={{ minWidth: 260 }}
        />
      </div>

      <ErrorMessage message={error} onRetry={() => loadServices(search.trim())} />

      {loading ? (
        <Loader message="Loading services..." />
      ) : services.length === 0 ? (
        <div className="empty-state">
          {search ? 'No services match your search.' : 'No services registered yet.'}
        </div>
      ) : (
        <div className="table-wrapper">
          <table>
            <thead>
              <tr>
                <th>Name</th>
                <th>Description</th>
                <th>Repository</th>
                <th>Status</th>
                <th>Owner</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {services.map((svc) => (
                <tr key={svc._id}>
                  <td style={{ fontWeight: 600 }}>{svc.name}</td>
                  <td style={{ color: 'var(--text-secondary)' }}>
                    {svc.description || '—'}
                  </td>
                  <td>
                    {svc.repoUrl ? (
                      <a href={svc.repoUrl} target="_blank" rel="noreferrer">
                        Repo
                      </a>
                    ) : (
                      '—'
                    )}
                  </td>
                  <td>
                    <StatusBadge value={svc.isActive ? 'active' : 'inactive'} />
                  </td>
                  <td>{svc.owner?.name || '—'}</td>
                  <td>
                    <div className="action-row">
                      <button
                        type="button"
                        className="btn btn-secondary btn-sm"
                        onClick={() => openEditModal(svc)}
                      >
                        Edit
                      </button>
                      {isAdmin && (
                        <button
                          type="button"
                          className="btn btn-danger btn-sm"
                          onClick={() => setDeleteTarget(svc)}
                        >
                          Delete
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <Modal
        isOpen={modalOpen}
        title={editingService ? 'Edit Service' : 'Add Service'}
        onClose={() => setModalOpen(false)}
      >
        <ErrorMessage message={formError} />
        <form onSubmit={handleSave} noValidate>
          <div className="form-group">
            <label className="form-label" htmlFor="svc-name">
              Service Name *
            </label>
            <input
              id="svc-name"
              type="text"
              className="form-control"
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              placeholder="e.g. payment-gateway"
            />
            {fieldErrors.name && <p className="field-error">{fieldErrors.name}</p>}
          </div>

          <div className="form-group">
            <label className="form-label" htmlFor="svc-desc">
              Description
            </label>
            <textarea
              id="svc-desc"
              className="form-textarea"
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              placeholder="What does this service do?"
            />
            {fieldErrors.description && (
              <p className="field-error">{fieldErrors.description}</p>
            )}
          </div>

          <div className="form-group">
            <label className="form-label" htmlFor="svc-repo">
              Repository URL
            </label>
            <input
              id="svc-repo"
              type="url"
              className="form-control"
              value={form.repoUrl}
              onChange={(e) => setForm({ ...form, repoUrl: e.target.value })}
              placeholder="https://github.com/org/repo"
            />
            {fieldErrors.repoUrl && <p className="field-error">{fieldErrors.repoUrl}</p>}
          </div>

          <div className="form-group" style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <input
              id="svc-active"
              type="checkbox"
              checked={form.isActive}
              onChange={(e) => setForm({ ...form, isActive: e.target.checked })}
            />
            <label htmlFor="svc-active" style={{ fontSize: '0.88rem' }}>
              Service is active
            </label>
          </div>

          <div className="modal-actions">
            <button
              type="button"
              className="btn btn-secondary"
              onClick={() => setModalOpen(false)}
            >
              Cancel
            </button>
            <button type="submit" className="btn btn-primary" disabled={saving}>
              {saving ? 'Saving...' : editingService ? 'Save changes' : 'Create service'}
            </button>
          </div>
        </form>
      </Modal>

      <Modal
        isOpen={Boolean(deleteTarget)}
        title="Delete Service"
        onClose={() => setDeleteTarget(null)}
      >
        <p style={{ color: 'var(--text-secondary)' }}>
          Are you sure you want to delete <strong>{deleteTarget?.name}</strong>? Deletion is
          blocked if the service has deployments or open incidents.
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

export default ServicesPage;
