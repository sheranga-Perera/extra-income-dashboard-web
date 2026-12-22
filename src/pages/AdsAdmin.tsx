import Pager from '../components/Pager';
import type { PageResponse } from '../api/http';
import { CircleCheck, CirclePause, CircleX, Hourglass, Inbox, Radio, type LucideIcon } from 'lucide-react';
import EmptyState from '../components/EmptyState';
import StatusBadge from '../components/StatusBadge';
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  approveAdRequest,
  discontinueAdRequest,
  fetchAdSummary,
  listAdRequests,
  rejectAdRequest,
  type AdRequestResponse,
  type AdSummaryResponse
} from '../api/ads';
import { useAuth } from '../context/AuthContext';
import Notice from '../components/Notice';
import { GateCard, Meta, MetaGrid, PageContainer, PageHeader } from '../components/Page';
import { Badge } from '@/components/ui/badge';
import { Button, buttonVariants } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Field, FieldLabel } from '@/components/ui/field';
import { NativeSelect, NativeSelectOption } from '@/components/ui/native-select';

const statusOptions = ['PENDING', 'APPROVED', 'REJECTED', 'DISCONTINUED', 'ALL'] as const;

export default function AdsAdmin() {
  const { user } = useAuth();
  const [status, setStatus] = useState<(typeof statusOptions)[number]>('PENDING');
  const [page, setPage] = useState(0);
  const [data, setData] = useState<PageResponse<AdRequestResponse> | null>(null);
  const requests = data?.content ?? [];
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [summary, setSummary] = useState<AdSummaryResponse | null>(null);

  const isAdmin = user?.role === 'ADMIN';

  const loadRequests = (nextStatus: typeof statusOptions[number], nextPage = page) => {
    if (!isAdmin) {
      return;
    }
    setLoading(true);
    setError(null);
    Promise.all([
      listAdRequests(nextStatus === 'ALL' ? undefined : nextStatus, nextPage),
      fetchAdSummary()
    ])
      .then(([nextData, nextSummary]) => {
        // An action can empty the last page: step back to the new last page.
        if (nextData.content.length === 0 && nextData.page > 0) {
          setPage(Math.max(0, nextData.totalPages - 1));
          return;
        }
        setData(nextData);
        setSummary(nextSummary);
      })
      .catch((err) => setError(err instanceof Error ? err.message : 'Failed to load requests.'))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    if (!isAdmin) {
      setData(null);
      return;
    }
    loadRequests(status, page);
  }, [isAdmin, status, page]);

  const handleApprove = async (id: string) => {
    setActionError(null);
    try {
      await approveAdRequest(id);
      loadRequests(status);
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Failed to approve request.');
    }
  };

  const handleReject = async (id: string) => {
    setActionError(null);
    try {
      await rejectAdRequest(id);
      loadRequests(status);
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Failed to reject request.');
    }
  };

  const handleDiscontinue = async (id: string) => {
    setActionError(null);
    try {
      await discontinueAdRequest(id);
      loadRequests(status);
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Failed to discontinue advertisement.');
    }
  };

  if (!user || !isAdmin) {
    return (
      <GateCard title="Ads Admin" message={user ? 'Admin access is required.' : 'Login is required to manage ad requests.'}>
        {!user && <Link className={buttonVariants()} to="/login">Login</Link>}
      </GateCard>
    );
  }

  const metrics: [string, number | undefined, LucideIcon, string][] = [
    ['Pending', summary?.pending, Hourglass, 'bg-amber-100 text-amber-700'],
    ['Approved', summary?.approved, CircleCheck, 'bg-emerald-100 text-emerald-700'],
    ['Active now', summary?.active, Radio, 'bg-sky-100 text-sky-700'],
    ['Rejected', summary?.rejected, CircleX, 'bg-red-100 text-red-700'],
    ['Discontinued', summary?.discontinued, CirclePause, 'bg-slate-100 text-slate-600']
  ];

  return (
    <PageContainer>
      <PageHeader
        title="Ad Requests"
        description="Approve or reject paid advertisements before they appear to job seekers."
        aside={loading ? 'Loading requests...' : `${data?.totalElements ?? 0} requests`}
      />

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
        {metrics.map(([label, value, Icon, tone]) => (
          <Card key={label} size="sm">
            <CardContent className="flex items-start justify-between gap-2">
              <div className="flex flex-col gap-1">
                <span className="text-xs font-medium tracking-wide text-muted-foreground uppercase">{label}</span>
                <strong className="text-2xl font-bold">{value ?? 0}</strong>
              </div>
              <span className={`flex size-8 shrink-0 items-center justify-center rounded-lg ${tone}`}>
                <Icon className="size-4" aria-hidden="true" />
              </span>
            </CardContent>
          </Card>
        ))}
      </div>

      <Field className="w-full sm:w-64">
        <FieldLabel htmlFor="adStatus">Status filter</FieldLabel>
        <NativeSelect
          id="adStatus"
          className="w-full"
          value={status}
          onChange={(event) => { setStatus(event.target.value as typeof statusOptions[number]); setPage(0); }}
        >
          {statusOptions.map((option) => (
            <NativeSelectOption key={option} value={option}>{option}</NativeSelectOption>
          ))}
        </NativeSelect>
      </Field>

      {error && <Notice error>{error}</Notice>}
      {actionError && <Notice error>{actionError}</Notice>}
      {!loading && requests.length === 0 && (
        <EmptyState icon={Inbox} title="No requests found">Try another status filter.</EmptyState>
      )}

      <div className="grid gap-4 md:grid-cols-2">
        {requests.map((request) => (
          <Card key={request.id} className="bg-white">
            <CardHeader>
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div className="min-w-0">
                  <CardTitle className="text-lg">{request.adTitle}</CardTitle>
                  <CardDescription>{request.companyName}</CardDescription>
                </div>
                <StatusBadge status={request.status} />
              </div>
            </CardHeader>
            <CardContent className="flex flex-1 flex-col gap-4">
              <p className="text-sm whitespace-pre-line">{request.adDescription}</p>
              <MetaGrid>
                <Meta label="Contact">{request.contactPerson} • {request.contactEmail}</Meta>
                <Meta label="Visibility">
                  {request.viewsPerDay ? `${request.viewsPerDay} views/day` : 'n/a'}
                  {request.minutesPerDay ? ` • ${request.minutesPerDay} mins/day` : ''}
                </Meta>
                <Meta label="Type">{request.adType}</Meta>
                <Meta label="Start date">{request.startDate ?? 'Not set'}</Meta>
                <Meta label="End date">{request.endDate ?? 'Not set'}</Meta>
              </MetaGrid>
              {(request.adGoal || request.mediaUrl || request.mediaContent) && (
                <div className="flex flex-wrap gap-1.5">
                  {request.adGoal && <Badge variant="secondary">Goal: {request.adGoal}</Badge>}
                  {request.mediaUrl && <Badge variant="secondary">Media URL provided</Badge>}
                  {request.mediaContent && <Badge variant="secondary">Media file uploaded</Badge>}
                </div>
              )}
            </CardContent>
            <CardFooter className="flex-wrap gap-2">
              {request.status === 'PENDING' && (
                <>
                  <Button type="button" onClick={() => handleApprove(request.id)}>Approve</Button>
                  <Button variant="outline" type="button" onClick={() => handleReject(request.id)}>Reject</Button>
                </>
              )}
              {request.status === 'APPROVED' && (
                <Button variant="destructive" type="button" onClick={() => handleDiscontinue(request.id)}>
                  Discontinue advertisement
                </Button>
              )}
              {(request.status === 'REJECTED' || request.status === 'DISCONTINUED') && (
                <p className="text-sm text-muted-foreground">
                  No actions available for {request.status.toLowerCase()} advertisements.
                </p>
              )}
            </CardFooter>
          </Card>
        ))}
      </div>
      <Pager data={data} onPage={setPage} disabled={loading} />
    </PageContainer>
  );
}
