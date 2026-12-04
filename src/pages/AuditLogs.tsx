import { useDeferredValue, useState } from 'react';
import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ChevronLeft, ChevronRight, RefreshCw, Search, Trash2 } from 'lucide-react';
import { PageTitle } from '@/components/shared/PageTitle';
import { ConfirmDialog } from '@/components/shared/ConfirmDialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { api } from '@/services/api';
import { toast } from '@/components/ui/sonner';

type AuditAction = 'CREATE' | 'UPDATE' | 'DELETE';

interface AuditLog {
  id: number;
  actorId: string;
  actorEmail: string;
  actorRole: string;
  action: AuditAction;
  resource: string;
  recordId: string | null;
  changedFields: string[];
  createdAt: string;
}

interface AuditLogResult {
  items: AuditLog[];
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

const resourceOptions = [
  ['customers', 'Customers'],
  ['invoices', 'Invoices'],
  ['products', 'Products'],
  ['expenses', 'Expenses'],
  ['store settings', 'Store settings'],
  ['account profile', 'Account profile'],
  ['website content', 'Website content'],
  ['store status', 'Store status'],
  ['google business settings', 'Google business settings'],
];

const actionStyles: Record<AuditAction, string> = {
  CREATE: 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300',
  UPDATE: 'bg-blue-100 text-blue-800 dark:bg-blue-950 dark:text-blue-300',
  DELETE: 'bg-red-100 text-red-800 dark:bg-red-950 dark:text-red-300',
};

function formatTimestamp(value: string): string {
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? value
    : date.toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' });
}

export default function AuditLogs() {
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [action, setAction] = useState('');
  const [resource, setResource] = useState('');
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const deferredSearch = useDeferredValue(search);
  const queryClient = useQueryClient();

  const auditQuery = useQuery({
    queryKey: ['audit-logs', page, deferredSearch, action, resource],
    queryFn: async () => {
      const params = new URLSearchParams({ page: String(page), limit: '25' });
      if (deferredSearch.trim()) params.set('search', deferredSearch.trim());
      if (action) params.set('action', action);
      if (resource) params.set('resource', resource);
      const response = await api.get(`/audit-logs?${params.toString()}`);
      return response.data as AuditLogResult;
    },
    placeholderData: keepPreviousData,
  });

  const result = auditQuery.data;
  const logs = result?.items ?? [];
  const totalPages = Math.max(1, result?.totalPages ?? 1);
  const deleteAllMutation = useMutation({
    mutationFn: async () => {
      const response = await api.delete('/audit-logs');
      const deletedCount = response?.data?.deletedCount;
      if (typeof deletedCount !== 'number') {
        throw new Error('The server did not confirm the audit-log deletion.');
      }
      return deletedCount;
    },
    onSuccess: async (deletedCount) => {
      setDeleteDialogOpen(false);
      toast.success(`Deleted ${deletedCount.toLocaleString()} existing audit logs. This action was recorded.`);
      await queryClient.invalidateQueries({ queryKey: ['audit-logs'] });
    },
    onError: (error) => {
      toast.error(error instanceof Error ? error.message : 'Failed to delete audit logs.');
    },
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <PageTitle>Audit log</PageTitle>
          <p className="mt-1 text-sm text-muted-foreground">
            Staff and admin changes from the last 30 days. Values and secrets are not stored.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button
            type="button"
            variant="destructive"
            onClick={() => setDeleteDialogOpen(true)}
            disabled={deleteAllMutation.isPending}
            className="gap-2"
          >
            <Trash2 className="h-4 w-4" aria-hidden="true" />
            Delete all
          </Button>
          <Button
            type="button"
            variant="outline"
            onClick={() => auditQuery.refetch()}
            disabled={auditQuery.isFetching}
            aria-label="Refresh audit log"
            className="gap-2"
          >
            <RefreshCw className={`h-4 w-4 ${auditQuery.isFetching ? 'animate-spin' : ''}`} />
            Refresh
          </Button>
        </div>
      </div>

      <div className="flex flex-wrap items-end gap-3 rounded-lg border border-border bg-card p-4">
        <div className="min-w-[220px] flex-1 space-y-1.5">
          <label htmlFor="audit-search" className="text-sm font-medium">Search</label>
          <div className="relative">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
            <Input
              id="audit-search"
              value={search}
              onChange={(event) => {
                setSearch(event.target.value);
                setPage(1);
              }}
              placeholder="Actor, record ID or area"
              className="pl-9"
            />
          </div>
        </div>
        <div className="min-w-[150px] space-y-1.5">
          <label htmlFor="audit-action" className="text-sm font-medium">Action</label>
          <select
            id="audit-action"
            value={action}
            onChange={(event) => {
              setAction(event.target.value);
              setPage(1);
            }}
            className="h-10 w-full rounded-md border border-input bg-background px-3 text-sm"
          >
            <option value="">All actions</option>
            <option value="CREATE">Created</option>
            <option value="UPDATE">Updated</option>
            <option value="DELETE">Deleted</option>
          </select>
        </div>
        <div className="min-w-[180px] space-y-1.5">
          <label htmlFor="audit-resource" className="text-sm font-medium">Area</label>
          <select
            id="audit-resource"
            value={resource}
            onChange={(event) => {
              setResource(event.target.value);
              setPage(1);
            }}
            className="h-10 w-full rounded-md border border-input bg-background px-3 text-sm"
          >
            <option value="">All areas</option>
            {resourceOptions.map(([value, label]) => <option key={value} value={value}>{label}</option>)}
          </select>
        </div>
      </div>

      <div className="overflow-x-auto rounded-lg border border-border bg-card">
        <Table>
          <TableHeader>
            <TableRow className="bg-muted/50">
              <TableHead className="min-w-[160px]">Date &amp; time</TableHead>
              <TableHead className="min-w-[180px]">Actor</TableHead>
              <TableHead>Action</TableHead>
              <TableHead>Area</TableHead>
              <TableHead className="min-w-[180px]">Record</TableHead>
              <TableHead className="min-w-[220px]">Changed fields</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {auditQuery.isPending ? (
              <TableRow><TableCell colSpan={6} className="h-24 text-center text-muted-foreground">Loading audit history…</TableCell></TableRow>
            ) : auditQuery.isError ? (
              <TableRow><TableCell colSpan={6} className="h-24 text-center text-destructive">
                {auditQuery.error instanceof Error ? auditQuery.error.message : 'Could not load audit history.'}
              </TableCell></TableRow>
            ) : logs.length === 0 ? (
              <TableRow><TableCell colSpan={6} className="h-24 text-center text-muted-foreground">
                No matching audit events in the last 30 days.
              </TableCell></TableRow>
            ) : logs.map((log) => (
              <TableRow key={log.id}>
                <TableCell className="whitespace-nowrap text-sm">{formatTimestamp(log.createdAt)}</TableCell>
                <TableCell>
                  <div className="font-medium">{log.actorEmail}</div>
                  <div className="text-xs capitalize text-muted-foreground">{log.actorRole}</div>
                </TableCell>
                <TableCell>
                  <span className={`inline-flex rounded-full px-2.5 py-1 text-xs font-semibold ${actionStyles[log.action]}`}>
                    {log.action.toLowerCase()}
                  </span>
                </TableCell>
                <TableCell className="capitalize">{log.resource}</TableCell>
                <TableCell className="break-all font-mono text-xs">{log.recordId || '—'}</TableCell>
                <TableCell>
                  {log.changedFields.length ? (
                    <div className="flex flex-wrap gap-1.5">
                      {log.changedFields.map((field) => (
                        <span key={field} className="rounded bg-muted px-2 py-1 text-xs">{field}</span>
                      ))}
                    </div>
                  ) : '—'}
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 text-sm text-muted-foreground">
        <span>
          {result ? `${result.total.toLocaleString()} event${result.total === 1 ? '' : 's'} · Page ${result.page} of ${totalPages}` : ''}
        </span>
        <div className="flex gap-2">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => setPage((current) => Math.max(1, current - 1))}
            disabled={page <= 1 || auditQuery.isFetching}
          >
            <ChevronLeft className="mr-1 h-4 w-4" aria-hidden="true" />Previous
          </Button>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => setPage((current) => Math.min(totalPages, current + 1))}
            disabled={page >= totalPages || auditQuery.isFetching}
          >
            Next<ChevronRight className="ml-1 h-4 w-4" aria-hidden="true" />
          </Button>
        </div>
      </div>

      <ConfirmDialog
        open={deleteDialogOpen}
        onOpenChange={setDeleteDialogOpen}
        onConfirm={() => deleteAllMutation.mutate()}
        title="Delete all audit logs?"
        description="This permanently deletes every existing audit log, regardless of the current filters. The deletion itself will be recorded."
        confirmLabel="Delete all"
      />
    </div>
  );
}
