import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { getDashboardStats } from '../api/dashboardApi';
import { extractApiError } from '../api/client';
import Loader from '../components/Loader';
import ErrorMessage from '../components/ErrorMessage';
import StatusBadge from '../components/StatusBadge';

const DashboardPage = () => {
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadStats = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const data = await getDashboardStats();
      setStats(data);
    } catch (err) {
      setError(extractApiError(err, 'Failed to load dashboard metrics'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadStats();
  }, [loadStats]);

  if (loading) {
    return <Loader message="Loading operational metrics..." />;
  }

  if (error) {
    return <ErrorMessage message={error} onRetry={loadStats} />;
  }

  if (!stats) {
    return <div className="empty-state">No dashboard data available.</div>;
  }

  const totalOpenIncidents = Object.values(stats.openIncidentsBySeverity || {}).reduce(
    (sum, n) => sum + n,
    0
  );

  const severityChartData = ['P1', 'P2', 'P3', 'P4'].map((sev) => ({
    severity: sev,
    count: stats.openIncidentsBySeverity?.[sev] || 0,
  }));

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Operations Dashboard</h1>
          <p className="page-subtitle">
            Real-time overview of service deployments and incident response health.
          </p>
        </div>
        <button type="button" className="btn btn-secondary" onClick={loadStats}>
          Refresh
        </button>
      </div>

      <div className="stats-grid">
        <div className="stat-card">
          <div className="stat-label">Total Services</div>
          <div className="stat-value">{stats.totalServices}</div>
          <div className="stat-hint">Tracked microservices</div>
        </div>

        <div className="stat-card">
          <div className="stat-label">30-Day Success Rate</div>
          <div className="stat-value">{stats.successRate}%</div>
          <div className="stat-hint">Successful deployments (30d)</div>
        </div>

        <div className="stat-card">
          <div className="stat-label">Open Incidents</div>
          <div className="stat-value">{totalOpenIncidents}</div>
          <div className="stat-hint">Open or investigating</div>
        </div>

        <div className="stat-card">
          <div className="stat-label">MTTR (30d)</div>
          <div className="stat-value">
            {stats.mttrHours !== null ? `${stats.mttrHours}h` : '—'}
          </div>
          <div className="stat-hint">Mean time to resolution</div>
        </div>
      </div>

      <div className="grid-2">
        <div className="card">
          <h2 className="card-title">Deployments (Last 7 Days)</h2>
          <div style={{ width: '100%', height: 270 }}>
            <ResponsiveContainer>
              <BarChart data={stats.deploymentsLast7Days}>
                <CartesianGrid strokeDasharray="3 3" stroke="#2b3242" />
                <XAxis
                  dataKey="date"
                  stroke="#94a3b8"
                  fontSize={12}
                  tickFormatter={(val) => val.slice(5)}
                />
                <YAxis stroke="#94a3b8" fontSize={12} allowDecimals={false} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#161a23',
                    border: '1px solid #2b3242',
                    borderRadius: 8,
                    color: '#f1f5f9',
                  }}
                />
                <Legend />
                <Bar dataKey="success" name="Success" stackId="a" fill="#22c55e" />
                <Bar dataKey="failed" name="Failed" stackId="a" fill="#ef4444" />
                <Bar dataKey="rolled_back" name="Rolled Back" stackId="a" fill="#a855f7" />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="card">
          <h2 className="card-title">Open Incidents by Severity</h2>
          <div style={{ width: '100%', height: 270 }}>
            <ResponsiveContainer>
              <BarChart data={severityChartData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#2b3242" />
                <XAxis dataKey="severity" stroke="#94a3b8" fontSize={12} />
                <YAxis stroke="#94a3b8" fontSize={12} allowDecimals={false} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#161a23',
                    border: '1px solid #2b3242',
                    borderRadius: 8,
                    color: '#f1f5f9',
                  }}
                />
                <Bar dataKey="count" name="Open Incidents" fill="#f59e0b" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      <div className="grid-2">
        <div className="card">
          <div className="page-header" style={{ marginBottom: '0.85rem' }}>
            <h2 className="card-title" style={{ marginBottom: 0 }}>
              Recent Deployments
            </h2>
            <Link to="/deployments" style={{ fontSize: '0.85rem' }}>
              View all
            </Link>
          </div>
          {stats.recentDeployments.length === 0 ? (
            <div className="empty-state">No deployments logged yet.</div>
          ) : (
            <div className="compact-list">
              {stats.recentDeployments.map((dep) => (
                <div key={dep._id} className="compact-item">
                  <div>
                    <div style={{ fontWeight: 600 }}>
                      {dep.service?.name || 'Unknown Service'}{' '}
                      <span className="mono" style={{ color: 'var(--text-secondary)' }}>
                        {dep.version}
                      </span>
                    </div>
                    <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>
                      {dep.environment} &middot; {dep.deployedBy?.name || 'System'} &middot;{' '}
                      {new Date(dep.deployedAt).toLocaleString()}
                    </div>
                  </div>
                  <StatusBadge value={dep.status} />
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="card">
          <div className="page-header" style={{ marginBottom: '0.85rem' }}>
            <h2 className="card-title" style={{ marginBottom: 0 }}>
              Recent Incidents
            </h2>
            <Link to="/incidents" style={{ fontSize: '0.85rem' }}>
              View all
            </Link>
          </div>
          {stats.recentIncidents.length === 0 ? (
            <div className="empty-state">No incidents reported yet.</div>
          ) : (
            <div className="compact-list">
              {stats.recentIncidents.map((inc) => (
                <Link
                  key={inc._id}
                  to={`/incidents/${inc._id}`}
                  className="compact-item"
                  style={{ color: 'inherit', textDecoration: 'none' }}
                >
                  <div>
                    <div style={{ fontWeight: 600 }}>{inc.title}</div>
                    <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>
                      {inc.service?.name || 'Unknown Service'} &middot;{' '}
                      {new Date(inc.createdAt).toLocaleString()}
                    </div>
                  </div>
                  <div className="action-row">
                    <StatusBadge value={inc.severity} />
                    <StatusBadge value={inc.status} />
                  </div>
                </Link>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default DashboardPage;
