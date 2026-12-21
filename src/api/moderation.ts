import { apiRequest } from './http';

export type ReportStatus = 'OPEN' | 'RESOLVED' | 'DISMISSED';

export interface ModerationReport {
  id: string;
  reporterUserId: string;
  reporterUsername: string;
  reporterName: string | null;
  targetType: 'JOB' | 'COMPANY' | 'INDIVIDUAL' | 'APPLICATION';
  targetId: string;
  targetLabel: string | null;
  jobStatus: string | null;
  reason: string;
  details: string | null;
  status: ReportStatus;
  resolutionNote: string | null;
  resolvedByAdminId: string | null;
  createdAt: string;
  resolvedAt: string | null;
}

export interface AdminActionLog {
  id: string;
  adminId: string;
  adminUsername: string;
  action: string;
  targetType: string;
  targetId: string;
  note: string | null;
  createdAt: string;
}

export function listReports(status?: ReportStatus): Promise<ModerationReport[]> {
  const suffix = status ? `?status=${status}` : '';
  return apiRequest(`/moderation/reports${suffix}`);
}

export function resolveReport(id: string, note: string, hideJob: boolean): Promise<ModerationReport> {
  return apiRequest(`/moderation/reports/${id}/resolve`, {
    method: 'PATCH',
    body: JSON.stringify({ note, hideJob })
  });
}

export function dismissReport(id: string, note: string): Promise<ModerationReport> {
  return apiRequest(`/moderation/reports/${id}/dismiss`, {
    method: 'PATCH',
    body: JSON.stringify({ note })
  });
}

export function listAdminLogs(): Promise<AdminActionLog[]> {
  return apiRequest('/moderation/logs');
}
