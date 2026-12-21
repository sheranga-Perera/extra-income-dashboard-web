import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { listAdminLogs, type AdminActionLog } from '../api/moderation';
import { useAuth } from '../context/AuthContext';

const actionLabels: Record<string, string> = {
  AD_APPROVED: 'Approved ad',
  AD_REJECTED: 'Rejected ad',
  AD_DISCONTINUED: 'Discontinued ad',
  ADMIN_CREATED: 'Created admin',
  ADMIN_DELETED: 'Deleted admin',
  SETTING_SAVED: 'Saved setting',
  SETTING_DELETED: 'Deleted setting',
  REPORT_RESOLVED: 'Resolved report',
  REPORT_DISMISSED: 'Dismissed report',
  JOB_HIDDEN: 'Hid job'
};

export default function AuditLog() {
  const { user } = useAuth();
  const [logs, setLogs] = useState<AdminActionLog[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const isAdmin = user?.role === 'ADMIN';

  useEffect(() => {
    if (!isAdmin) {
      return;
    }
    setLoading(true);
    listAdminLogs()
      .then(setLogs)
      .catch((err) => setError(err instanceof Error ? err.message : 'Failed to load the audit log.'))
      .finally(() => setLoading(false));
  }, [isAdmin]);

  if (!user || !isAdmin) {
    return (
      <div className="container">
        <div className="panel">
          <h2>Audit log</h2>
          <p>{user ? 'Admin access is required.' : 'Login is required to view the audit log.'}</p>
          {!user && <Link className="button" to="/login">Login</Link>}
        </div>
      </div>
    );
  }

  return (
    <div className="container">
      <div className="jobs-header">
        <div>
          <h2>Audit log</h2>
          <p>Every admin action, newest first (latest 200).</p>
        </div>
        <div className="jobs-summary">{loading ? 'Loading...' : `${logs.length} entries`}</div>
      </div>
      {error && <div className="notice notice--error">{error}</div>}
      {!loading && !error && logs.length === 0 && (
        <div className="panel jobs-empty">
          <h3>No admin actions yet</h3>
        </div>
      )}
      <div className="admin-grid">
        {logs.map((log) => (
          <article key={log.id} className="job-card admin-card">
            <div className="job-card__header">
              <div>
                <h3>{actionLabels[log.action] ?? log.action}</h3>
                <p className="job-company">{log.adminUsername}</p>
              </div>
              <span className="job-date">{new Date(log.createdAt).toLocaleString('en-LK')}</span>
            </div>
            <div className="job-meta">
              <div>
                <span className="job-meta__label">Target</span>
                <span>{log.targetType} • {log.targetId}</span>
              </div>
              {log.note && (
                <div>
                  <span className="job-meta__label">Note</span>
                  <span>{log.note}</span>
                </div>
              )}
            </div>
          </article>
        ))}
      </div>
    </div>
  );
}
