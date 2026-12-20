import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  addIncidentUpdate,
  deleteIncident,
  getIncidentById,
  updateIncident,
} from '../api/incidentApi';
import { extractApiError } from '../api/client';
import { useAuth } from '../context/AuthContext';
import Loader from '../components/Loader';
import ErrorMessage from '../components/ErrorMessage';
import StatusBadge from '../components/StatusBadge';
import Modal from '../components/Modal';

const SEVERITIES = ['P1', 'P2', 'P3', 'P4'];
const STATUSES = ['open', 'investigating', 'resolved'];

const IncidentDetailPage = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { isAdmin } = useAuth();

  const [incident, setIncident] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [editState, setEditState] = useState({ status: 'open', severity: 'P2' });
  const [savingMeta, setSavingMeta] = useState(false);

  const [updateMessage, setUpdateMessage] = useState('');
  const [updateError, setUpdateError] = useState('');
  const [postingUpdate, setPostingUpdate] = useState(false);

  const [confirmDelete, setConfirmDelete] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const loadIncident = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const data = await getIncidentById(id);
      setIncident(data);
      setEditState({ status: data.status, severity: data.severity });
    } catch (err) {
      setError(extractApiError(err, 'Failed to load incident'));
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    loadIncident();
  }, [loadIncident]);

  const handleSaveMeta = async (e) => {
    e.preventDefault();
    setSavingMeta(true);
    setError('');
    try {
      const updated = await updateIncident(id, editState);
      setIncident(updated);
    } catch (err) {
      setError(extractApiError(err, 'Failed to update incident'));
    } finally {
      setSavingMeta(false);
    }
  };

  const handlePostUpdate = async (e) => {
    e.preventDefault();
    setUpdateError('');
    if (!updateMessage.trim()) {
      setUpdateError('Update message is required');
      return;
    }
    if (updateMessage.trim().length > 1000) {
      setUpdateError('Update message cannot exceed 1000 characters');
      return;
    }

    setPostingUpdate(true);
    try {
      const updated = await addIncidentUpdate(id, { message: updateMessage.trim() });
      setIncident(updated);
      setUpdateMessage('');
    } catch (err) {
      setUpdateError(extractApiError(err, 'Failed to post update'));
    } finally {
      setPostingUpdate(false);
    }
  };

  const handleDelete = async () => {
    setDeleting(true);
    try {
      await deleteIncident(id);
      navigate('/incidents', { replace: true });
    } catch (err) {
      setError(extractApiError(err, 'Failed to delete incident'));
      setConfirmDelete(false);
      setDeleting(false);
    }
  };

  if (loading) return <Loader message="Loading incident details..." />;
  if (error && !incident) return <ErrorMessage message={error} onRetry={loadIncident} />;
  if (!incident) return <div className="empty-state">Incident not found.</div>;

  return (
    <div>
      <div style={{ marginBottom: '1rem' }}>
        <Link to="/incidents">&larr; Back to Incidents</Link>
      </div>

      <ErrorMessage message={error} />

      <div className="page-header">
        <div>
          <div className="action-row" style={{ marginBottom: '0.45rem' }}>
            <StatusBadge value={incident.severity} />
            <StatusBadge value={incident.status} />
            <span style={{ color: 'var(--text-secondary)', fontSize: '0.88rem' }}>
              {incident.service?.name || 'Unknown Service'}
            </span>
          </div>
          <h1 className="page-title">{incident.title}</h1>
          <p className="page-subtitle">
            Reported by {incident.reportedBy?.name || 'Unknown'} on{' '}
            {new Date(incident.createdAt).toLocaleString()}
            {incident.resolvedAt &&
              ` · Resolved ${new Date(incident.resolvedAt).toLocaleString()}`}
          </p>
        </div>

        {isAdmin && (
          <button
            type="button"
            className="btn btn-danger"
            onClick={() => setConfirmDelete(true)}
          >
            Delete incident
          </button>
        )}
      </div>

      <div className="grid-2">
        <div className="card">
          <h2 className="card-title">Incident Summary</h2>
          <p style={{ color: 'var(--text-secondary)', whiteSpace: 'pre-wrap' }}>
            {incident.description || 'No description provided.'}
          </p>
        </div>

        <div className="card">
          <h2 className="card-title">Update Status &amp; Severity</h2>
          <form onSubmit={handleSaveMeta}>
            <div className="form-group">
              <label className="form-label" htmlFor="detail-status">
                Status
              </label>
              <select
                id="detail-status"
                className="form-select"
                value={editState.status}
                onChange={(e) => setEditState({ ...editState, status: e.target.value })}
              >
                {STATUSES.map((st) => (
                  <option key={st} value={st}>
                    {st}
                  </option>
                ))}
              </select>
            </div>

            <div className="form-group">
              <label className="form-label" htmlFor="detail-severity">
                Severity
              </label>
              <select
                id="detail-severity"
                className="form-select"
                value={editState.severity}
                onChange={(e) => setEditState({ ...editState, severity: e.target.value })}
              >
                {SEVERITIES.map((sev) => (
                  <option key={sev} value={sev}>
                    {sev}
                  </option>
                ))}
              </select>
            </div>

            <button type="submit" className="btn btn-primary" disabled={savingMeta}>
              {savingMeta ? 'Updating...' : 'Save changes'}
            </button>
          </form>
        </div>
      </div>

      <div className="card">
        <h2 className="card-title">Incident Timeline</h2>

        <form onSubmit={handlePostUpdate} style={{ marginBottom: '1.25rem' }} noValidate>
          <div className="form-group">
            <label className="form-label" htmlFor="timeline-msg">
              Post Investigation Update
            </label>
            <textarea
              id="timeline-msg"
              className="form-textarea"
              value={updateMessage}
              onChange={(e) => setUpdateMessage(e.target.value)}
              placeholder="Share root cause findings, mitigation steps, or rollback status..."
            />
            {updateError && <p className="field-error">{updateError}</p>}
          </div>
          <button type="submit" className="btn btn-primary" disabled={postingUpdate}>
            {postingUpdate ? 'Posting...' : 'Post update'}
          </button>
        </form>

        {incident.updates && incident.updates.length > 0 ? (
          <div className="timeline">
            {[...incident.updates].reverse().map((upd) => (
              <div key={upd._id} className="timeline-item">
                <div className="timeline-meta">
                  <strong>{upd.author?.name || 'Team Member'}</strong> &middot;{' '}
                  {new Date(upd.createdAt).toLocaleString()}
                </div>
                <div>{upd.message}</div>
              </div>
            ))}
          </div>
        ) : (
          <div className="empty-state">No timeline updates posted yet.</div>
        )}
      </div>

      <Modal
        isOpen={confirmDelete}
        title="Delete Incident"
        onClose={() => setConfirmDelete(false)}
      >
        <p style={{ color: 'var(--text-secondary)' }}>
          Are you sure you want to permanently delete this incident?
        </p>
        <div className="modal-actions">
          <button
            type="button"
            className="btn btn-secondary"
            onClick={() => setConfirmDelete(false)}
          >
            Cancel
          </button>
          <button
            type="button"
            className="btn btn-danger"
            disabled={deleting}
            onClick={handleDelete}
          >
            {deleting ? 'Deleting...' : 'Delete'}
          </button>
        </div>
      </Modal>
    </div>
  );
};

export default IncidentDetailPage;
