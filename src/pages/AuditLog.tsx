import Pager from '../components/Pager';
import type { PageResponse } from '../api/http';
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { listAdminLogs, type AdminActionLog } from '../api/moderation';
import { useAuth } from '../context/AuthContext';
import Notice from '../components/Notice';
import { GateCard, PageContainer, PageHeader } from '../components/Page';
import { buttonVariants } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';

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
  JOB_HIDDEN: 'Hid job',
  METADATA_ADDED: 'Added metadata',
  METADATA_UPDATED: 'Updated metadata',
  METADATA_HIDDEN: 'Hid metadata',
  METADATA_RESTORED: 'Restored metadata'
};

export default function AuditLog() {
  const { user } = useAuth();
  const [page, setPage] = useState(0);
  const [data, setData] = useState<PageResponse<AdminActionLog> | null>(null);
  const logs = data?.content ?? [];
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const isAdmin = user?.role === 'ADMIN';

  useEffect(() => {
    if (!isAdmin) {
      return;
    }
    setLoading(true);
    listAdminLogs(page)
      .then(setData)
      .catch((err) => setError(err instanceof Error ? err.message : 'Failed to load the audit log.'))
      .finally(() => setLoading(false));
  }, [isAdmin, page]);

  if (!user || !isAdmin) {
    return (
      <GateCard title="Audit log" message={user ? 'Admin access is required.' : 'Login is required to view the audit log.'}>
        {!user && <Link className={buttonVariants()} to="/login">Login</Link>}
      </GateCard>
    );
  }

  return (
    <PageContainer>
      <PageHeader
        title="Audit log"
        description="Every admin action, newest first."
        aside={loading ? 'Loading...' : `${data?.totalElements ?? 0} entries`}
      />
      {error && <Notice error>{error}</Notice>}
      <Card className="py-0">
        <CardContent className="px-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="pl-4">When</TableHead>
                <TableHead>Admin</TableHead>
                <TableHead>Action</TableHead>
                <TableHead>Target</TableHead>
                <TableHead className="pr-4">Note</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {!loading && !error && logs.length === 0 && (
                <TableRow>
                  <TableCell colSpan={5} className="py-8 text-center text-muted-foreground">No admin actions yet</TableCell>
                </TableRow>
              )}
              {logs.map((log) => (
                <TableRow key={log.id}>
                  <TableCell className="pl-4 text-muted-foreground">{new Date(log.createdAt).toLocaleString('en-LK')}</TableCell>
                  <TableCell>{log.adminUsername}</TableCell>
                  <TableCell className="font-medium">{actionLabels[log.action] ?? log.action}</TableCell>
                  <TableCell>
                    <span className="text-muted-foreground">{log.targetType}</span>{' '}
                    <span className="font-mono text-xs">{log.targetId}</span>
                  </TableCell>
                  <TableCell className="max-w-xs pr-4 whitespace-normal">{log.note}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
      <Pager data={data} onPage={setPage} disabled={loading} />
    </PageContainer>
  );
}
