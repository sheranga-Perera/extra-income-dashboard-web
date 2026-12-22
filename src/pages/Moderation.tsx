import Pager from '../components/Pager';
import type { PageResponse } from '../api/http';
import { Inbox, PartyPopper } from 'lucide-react';
import EmptyState from '../components/EmptyState';
import StatusBadge from '../components/StatusBadge';
import { FormEvent, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { dismissReport, listReports, resolveReport, type ModerationReport, type ReportStatus } from '../api/moderation';
import { useAuth } from '../context/AuthContext';
import Notice from '../components/Notice';
import { GateCard, Meta, MetaGrid, PageContainer, PageHeader } from '../components/Page';
import { Button, buttonVariants } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Checkbox } from '@/components/ui/checkbox';
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle
} from '@/components/ui/dialog';
import { Field, FieldLabel } from '@/components/ui/field';
import { NativeSelect, NativeSelectOption } from '@/components/ui/native-select';
import { Textarea } from '@/components/ui/textarea';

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
  const [page, setPage] = useState(0);
  const [data, setData] = useState<PageResponse<ModerationReport> | null>(null);
  const reports = data?.content ?? [];
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [decision, setDecision] = useState<{ report: ModerationReport; kind: 'resolve' | 'dismiss' } | null>(null);
  const [note, setNote] = useState('');
  const [hideJob, setHideJob] = useState(false);
  const [busy, setBusy] = useState(false);
  // Dialog is opened from state (not a DialogTrigger), so return focus to the opening button ourselves.
  const openerRef = useRef<HTMLElement | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  const isAdmin = user?.role === 'ADMIN';

  const load = (nextStatus: StatusOption, nextPage = page) => {
    setLoading(true);
    setError(null);
    listReports(nextStatus === 'ALL' ? undefined : (nextStatus as ReportStatus), nextPage)
      .then((nextData) => {
        // Deciding the last report on the last page empties it: step back.
        if (nextData.content.length === 0 && nextData.page > 0) {
          setPage(Math.max(0, nextData.totalPages - 1));
          return;
        }
        setData(nextData);
      })
      .catch((err) => setError(err instanceof Error ? err.message : 'Failed to load reports.'))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    if (isAdmin) {
      load(status, page);
    }
  }, [isAdmin, status, page]);

  const openDecision = (report: ModerationReport, kind: 'resolve' | 'dismiss') => {
    openerRef.current = document.activeElement as HTMLElement | null;
    setDecision({ report, kind });
    setNote('');
    setHideJob(false);
    setActionError(null);
  };

  const decide = async (event: FormEvent) => {
    event.preventDefault();
    if (!decision) {
      return;
    }
    const trimmed = note.trim();
    if (!trimmed) {
      setActionError('Add a note explaining the decision.');
      return;
    }
    setActionError(null);
    setBusy(true);
    try {
      if (decision.kind === 'resolve') {
        await resolveReport(decision.report.id, trimmed, hideJob);
      } else {
        await dismissReport(decision.report.id, trimmed);
      }
      setDecision(null);
      load(status);
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Failed to update report.');
    } finally {
      setBusy(false);
    }
  };

  if (!user || !isAdmin) {
    return (
      <GateCard title="Moderation" message={user ? 'Admin access is required.' : 'Login is required to review reports.'}>
        {!user && <Link className={buttonVariants()} to="/login">Login</Link>}
      </GateCard>
    );
  }

  const canHide = decision?.kind === 'resolve' && decision.report.targetType === 'JOB' && decision.report.jobStatus !== 'HIDDEN';

  return (
    <PageContainer>
      <PageHeader
        title="Moderation queue"
        description="Reports from job seekers and job providers. Every decision needs a note and is written to the audit log."
        aside={loading ? 'Loading reports...' : `${data?.totalElements ?? 0} reports`}
      />

      <Field className="w-full sm:w-64">
        <FieldLabel htmlFor="reportStatus">Status filter</FieldLabel>
        <NativeSelect id="reportStatus" className="w-full" value={status} onChange={(event) => { setStatus(event.target.value as StatusOption); setPage(0); }}>
          {statusOptions.map((option) => (
            <NativeSelectOption key={option} value={option}>{option}</NativeSelectOption>
          ))}
        </NativeSelect>
      </Field>

      {error && <Notice error>{error}</Notice>}
      {!loading && !error && reports.length === 0 && (
        <EmptyState icon={status === 'OPEN' ? PartyPopper : Inbox} title="No reports">
          {status === 'OPEN' ? 'The queue is empty.' : 'Try another status filter.'}
        </EmptyState>
      )}

      <div className="grid gap-4 md:grid-cols-2">
        {reports.map((report) => (
          <Card key={report.id} className="bg-white">
            <CardHeader>
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div className="min-w-0">
                  <CardTitle className="text-lg break-words">
                    {report.targetLabel || `${targetLabels[report.targetType]} (no longer available)`}
                  </CardTitle>
                  <CardDescription>
                    {targetLabels[report.targetType] ?? report.targetType}
                    {report.jobStatus && ` • job is ${report.jobStatus.toLowerCase()}`}
                  </CardDescription>
                </div>
                <StatusBadge status={report.status} />
              </div>
            </CardHeader>
            <CardContent className="flex flex-1 flex-col gap-4">
              <MetaGrid>
                <Meta label="Reason">{reasonLabels[report.reason] ?? report.reason}</Meta>
                <Meta label="Reported by">
                  {report.reporterName ? `${report.reporterName} • ${report.reporterUsername}` : report.reporterUsername}
                </Meta>
                <Meta label="Reported">{formatDateTime(report.createdAt)}</Meta>
              </MetaGrid>
              {report.details && <p className="text-sm whitespace-pre-line">{report.details}</p>}
            </CardContent>
            <CardFooter className="flex-wrap gap-2">
              {report.status === 'OPEN' ? (
                <>
                  <Button type="button" onClick={() => openDecision(report, 'resolve')}>Resolve</Button>
                  <Button variant="outline" type="button" onClick={() => openDecision(report, 'dismiss')}>Dismiss</Button>
                </>
              ) : (
                <p className="text-sm text-muted-foreground">
                  {report.status === 'RESOLVED' ? 'Resolved' : 'Dismissed'} {formatDateTime(report.resolvedAt)}
                  {report.resolutionNote && ` — ${report.resolutionNote}`}
                </p>
              )}
            </CardFooter>
          </Card>
        ))}
      </div>
      <Pager data={data} onPage={setPage} disabled={loading} />

      <Dialog open={!!decision} onOpenChange={(open) => { if (!open) setDecision(null); }}>
        <DialogContent
          className="sm:max-w-md"
          showCloseButton={false}
          onCloseAutoFocus={(event) => {
            event.preventDefault();
            openerRef.current?.focus();
          }}
        >
          <form onSubmit={decide} className="flex flex-col gap-4">
            <DialogHeader>
              <DialogTitle>{decision?.kind === 'resolve' ? 'Resolve report' : 'Dismiss report'}</DialogTitle>
              <DialogDescription className="break-words">
                {decision?.report.targetLabel || 'Reported item'} — {decision ? reasonLabels[decision.report.reason] ?? decision.report.reason : ''}.
                The note is shown to the reporter and written to the audit log.
              </DialogDescription>
            </DialogHeader>
            {actionError && <Notice error>{actionError}</Notice>}
            <Field>
              <FieldLabel htmlFor="decisionNote">Decision note</FieldLabel>
              <Textarea
                id="decisionNote"
                rows={3}
                maxLength={1000}
                value={note}
                onChange={(event) => setNote(event.target.value)}
              />
            </Field>
            {canHide && (
              <Field orientation="horizontal">
                <Checkbox id="hideJob" checked={hideJob} onCheckedChange={(value) => setHideJob(value === true)} />
                <FieldLabel htmlFor="hideJob" className="font-normal">Also hide this job from job seekers</FieldLabel>
              </Field>
            )}
            <DialogFooter>
              <DialogClose asChild>
                <Button variant="outline" type="button">Cancel</Button>
              </DialogClose>
              <Button type="submit" disabled={busy}>
                {decision?.kind === 'resolve' ? 'Resolve' : 'Dismiss'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </PageContainer>
  );
}
