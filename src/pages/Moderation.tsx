import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { dismissReport, listReports, resolveReport, type ModerationReport, type ReportStatus } from '../api/moderation';
import { useAuth } from '../context/AuthContext';

const statusOptions = ['OPEN', 'RESOLVED', 'DISMISSED', 'ALL'] as const;
type StatusOption = (typeof statusOptions)[number];

const reasonLabels: Record<string, string> = {
  SCAM_OR_FRAUD: 'Scam or fraud',
  FAKE_JOB: 'Fake job',
  INAPPROPRIATE_CONTENT: 'Inappropriate content',
  HARASSMENT: 'Harassment',
  SPAM: 'Spam',
  OTHER: 'Other'
};

const targetLabels: Record<string, string> = {
  JOB: 'Job',
  COMPANY: 'Job provider',
  INDIVIDUAL: 'Job seeker',
  APPLICATION: 'Application'
};

const formatDateTime = (value: string | null) => (value ? new Date(value).toLocaleString('en-LK') : '—');

export default function Moderation() {
  const { user } = useAuth();
  const [status, setStatus] = useState<StatusOption>('OPEN');
  const [reports, setReports] = useState<ModerationReport[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notes, setNotes] = useState<Record<string, string>>({});
  const [hideJob, setHideJob] = useState<Record<string, boolean>>({});
  const [busyId, setBusyId] = useState<string | null>(null);
  const [actionError, setActionError] = useState<{ id: string; message: string } | null>(null);

  const isAdmin = user?.role === 'ADMIN';

  const load = (nextStatus: StatusOption) => {
    setLoading(true);
    setError(null);
    listReports(nextStatus === 'ALL' ? undefined : (nextStatus as ReportStatus))
      .then(setReports)
      .catch((err) => setError(err instanceof Error ? err.message : 'Failed to load reports.'))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    if (isAdmin) {
      load(status);
    }
  }, [isAdmin, status]);

  const decide = async (report: ModerationReport, decision: 'resolve' | 'dismiss') => {
    const note = (notes[report.id] ?? '').trim();
    if (!note) {
      setActionError({ id: report.id, message: 'Add a note explaining the decision.' });
      return;
    }
    setActionError(null);
    setBusyId(report.id);
    try {
      if (decision === 'resolve') {
        await resolveReport(report.id, note, Boolean(hideJob[report.id]));
      } else {
        await dismissReport(report.id, note);
      }
      load(status);
    } catch (err) {
      setActionError({ id: report.id, message: err instanceof Error ? err.message : 'Failed to update report.' });
    } finally {
      setBusyId(null);
    }
  };

  if (!user || !isAdmin) {
    return (
      <div className="container">
        <div className="panel">
          <h2>Moderation</h2>
          <p>{user ? 'Admin access is required.' : 'Login is required to review reports.'}</p>
          {!user && <Link className="button" to="/login">Login</Link>}
        </div>
      </div>
    );
  }

  return (
    <div className="container">
      <div className="jobs-header">
        <div>
          <h2>Moderation queue</h2>
          <p>Reports from job seekers and job providers. Every decision needs a note and is written to the audit log.</p>
        </div>
        <div className="jobs-summary">{loading ? 'Loading reports...' : `${reports.length} reports`}</div>
      </div>

      <div className="panel admin-toolbar">
        <div className="field">
          <label htmlFor="reportStatus">Status filter</label>
          <select id="reportStatus" value={status} onChange={(event) => setStatus(event.target.value as StatusOption)}>
            {statusOptions.map((option) => (
              <option key={option} value={option}>{option}</option>
            ))}
          </select>
        </div>
      </div>

      {error && <div className="notice notice--error">{error}</div>}
      {!loading && !error && reports.length === 0 && (
        <div className="panel jobs-empty">
          <h3>No reports</h3>
          <p>{status === 'OPEN' ? 'The queue is empty.' : 'Try another status filter.'}</p>
        </div>
      )}

      <div className="admin-grid">
        {reports.map((report) => (
          <article key={report.id} className="job-card admin-card">
            <div className="job-card__header">
              <div>
                <h3>{report.targetLabel || `${targetLabels[report.targetType]} (no longer available)`}</h3>
                <p className="job-company">
                  {targetLabels[report.targetType] ?? report.targetType}
                  {report.jobStatus && ` • job is ${report.jobStatus.toLowerCase()}`}
                </p>
              </div>
              <span className="ad-badge">{report.status}</span>
            </div>
            <div className="job-meta">
              <div>
                <span className="job-meta__label">Reason</span>
                <span>{reasonLabels[report.reason] ?? report.reason}</span>
              </div>
              <div>
                <span className="job-meta__label">Reported by</span>
                <span>{report.reporterName ? `${report.reporterName} • ${report.reporterUsername}` : report.reporterUsername}</span>
              </div>
              <div>
                <span className="job-meta__label">Reported</span>
                <span>{formatDateTime(report.createdAt)}</span>
              </div>
            </div>
            {report.details && <p className="job-description">{report.details}</p>}

            {report.status === 'OPEN' ? (
              <div className="admin-actions">
                <div className="field">
                  <label htmlFor={`note-${report.id}`}>Decision note</label>
                  <textarea
                    id={`note-${report.id}`}
                    rows={2}
                    maxLength={1000}
                    value={notes[report.id] ?? ''}
                    onChange={(event) => setNotes((prev) => ({ ...prev, [report.id]: event.target.value }))}
                  />
                </div>
                {report.targetType === 'JOB' && report.jobStatus !== 'HIDDEN' && (
                  <label className="confirm-row">
                    <input
                      type="checkbox"
                      checked={Boolean(hideJob[report.id])}
                      onChange={(event) => setHideJob((prev) => ({ ...prev, [report.id]: event.target.checked }))}
                    />
                    Also hide this job from job seekers
                  </label>
                )}
                {actionError?.id === report.id && <div className="notice notice--error">{actionError.message}</div>}
                <div className="admin-actions__buttons">
                  <button className="button" type="button" disabled={busyId === report.id} onClick={() => decide(report, 'resolve')}>
                    Resolve
                  </button>
                  <button className="button button--ghost" type="button" disabled={busyId === report.id} onClick={() => decide(report, 'dismiss')}>
                    Dismiss
                  </button>
                </div>
              </div>
            ) : (
              <div className="admin-actions__note">
                {report.status === 'RESOLVED' ? 'Resolved' : 'Dismissed'} {formatDateTime(report.resolvedAt)}
                {report.resolutionNote && ` — ${report.resolutionNote}`}
              </div>
            )}
          </article>
        ))}
      </div>
    </div>
  );
}
