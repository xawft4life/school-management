'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { toast } from 'sonner';
import { Plus } from 'lucide-react';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { zodResolver } from '@hookform/resolvers/zod';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import {
  Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Switch } from '@/components/ui/switch';
import { PageHeader } from '@/components/shared/page-header';
import { StatusBadge } from '@/components/shared/status-badge';
import { ConfirmDialog } from '@/components/shared/confirm-dialog';
import { Field } from '@/components/shared/field';
import { DataTable, type Column } from '@/components/shared/data-table';
import { ErrorStateWithRetry, EmptyState, LoadingCards } from '@/components/shared/states';
import { PermissionGate } from '@/components/shared/permission-gate';
import { useAuth } from '@/components/auth-provider';
import { academicsApi, type AcademicSession } from '@/lib/api/academics';
import { ApiClientError } from '@/lib/api/client';
import { qk } from '@/lib/query-keys';
import { formatDate } from '@/lib/format';

const sessionSchema = z.object({
  name: z.string().trim().min(1, 'Session name is required').max(50),
  startDate: z.string().optional(),
  endDate: z.string().optional(),
  isCurrent: z.boolean(),
});
type SessionForm = z.infer<typeof sessionSchema>;

export default function AcademicSessionsPage() {
  const { hasPermission } = useAuth();
  const queryClient = useQueryClient();
  const canManage = hasPermission('academics.manage');

  const [createOpen, setCreateOpen] = useState(false);
  const [editTarget, setEditTarget] = useState<AcademicSession | null>(null);
  const [confirmAction, setConfirmAction] = useState<{ session: AcademicSession; kind: 'activate' | 'close' } | null>(null);

  const sessionsQuery = useQuery({ queryKey: qk.sessions, queryFn: () => academicsApi.listSessions() });

  const form = useForm<SessionForm>({
    resolver: zodResolver(sessionSchema),
    defaultValues: { name: '', startDate: '', endDate: '', isCurrent: false },
  });

  const resetForm = (session?: AcademicSession) => {
    form.reset({
      name: session?.name ?? '',
      startDate: session?.startDate ?? '',
      endDate: session?.endDate ?? '',
      isCurrent: session?.isCurrent ?? false,
    });
  };

  const invalidate = () => {
    queryClient.invalidateQueries({ queryKey: qk.sessions });
    queryClient.invalidateQueries({ queryKey: ['dashboard'] });
  };

  const createMutation = useMutation({
    mutationFn: (v: SessionForm) =>
      academicsApi.createSession({
        name: v.name,
        startDate: v.startDate || undefined,
        endDate: v.endDate || undefined,
        isCurrent: v.isCurrent,
      }),
    onSuccess: () => {
      toast.success('Session created');
      setCreateOpen(false);
      invalidate();
    },
    onError: (e) => toast.error(e instanceof ApiClientError ? e.message : 'Could not create the session.'),
  });

  const updateMutation = useMutation({
    mutationFn: (input: { id: string; v: SessionForm }) =>
      academicsApi.updateSession(input.id, {
        name: input.v.name,
        startDate: input.v.startDate || undefined,
        endDate: input.v.endDate || undefined,
      }),
    onSuccess: () => {
      toast.success('Session updated');
      setEditTarget(null);
      invalidate();
    },
    onError: (e) => toast.error(e instanceof ApiClientError ? e.message : 'Could not update the session.'),
  });

  const lifecycleMutation = useMutation({
    mutationFn: (input: { id: string; kind: 'activate' | 'close' }) =>
      input.kind === 'activate' ? academicsApi.activateSession(input.id) : academicsApi.closeSession(input.id),
    onSuccess: (_data, input) => {
      toast.success(input.kind === 'activate' ? 'Session activated' : 'Session closed');
      setConfirmAction(null);
      invalidate();
    },
    onError: (e) => toast.error(e instanceof ApiClientError ? e.message : 'Action failed.'),
  });

  const columns: Column<AcademicSession>[] = [
    { key: 'name', header: 'Session', render: (s) => <span className="font-medium">{s.name}</span> },
    { key: 'start', header: 'Start date', render: (s) => formatDate(s.startDate) },
    { key: 'end', header: 'End date', render: (s) => formatDate(s.endDate) },
    {
      key: 'status',
      header: 'Status',
      render: (s) => (s.isCurrent ? <StatusBadge status="CURRENT" /> : <StatusBadge status="CLOSED" />),
    },
    {
      key: 'actions',
      header: 'Actions',
      align: 'right',
      render: (s) =>
        canManage ? (
          <div className="flex justify-end gap-1">
            <Button variant="ghost" size="sm" onClick={() => { setEditTarget(s); resetForm(s); }}>
              Edit
            </Button>
            {!s.isCurrent ? (
              <Button variant="ghost" size="sm" onClick={() => setConfirmAction({ session: s, kind: 'activate' })}>
                Activate
              </Button>
            ) : (
              <Button variant="ghost" size="sm" className="text-destructive" onClick={() => setConfirmAction({ session: s, kind: 'close' })}>
                Close
              </Button>
            )}
          </div>
        ) : null,
    },
  ];

  const rows = sessionsQuery.data ?? [];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Academic sessions"
        description="Manage school years. Only one session can be current at a time."
        actions={
          <PermissionGate permission="academics.manage">
            <Button onClick={() => { resetForm(); setCreateOpen(true); }}>
              <Plus className="mr-1.5 h-4 w-4" aria-hidden /> New session
            </Button>
          </PermissionGate>
        }
      />

      {sessionsQuery.isLoading ? (
        <LoadingCards count={3} />
      ) : sessionsQuery.isError ? (
        <ErrorStateWithRetry onRetry={() => sessionsQuery.refetch()} />
      ) : rows.length === 0 ? (
        <EmptyState title="No academic sessions" description="Create your first academic session to get started." />
      ) : (
        <Card>
          <CardContent className="p-0">
            <DataTable columns={columns} rows={rows} getRowKey={(s) => s.id} emptyTitle="No sessions" />
          </CardContent>
        </Card>
      )}

      {/* Create dialog */}
      <Dialog open={createOpen} onOpenChange={setCreateOpen}>
        <DialogContent>
          <DialogHeader><DialogTitle>New academic session</DialogTitle></DialogHeader>
          <form
            id="create-session-form"
            className="space-y-4"
            onSubmit={form.handleSubmit((v) => createMutation.mutate(v))}
          >
            <Field label="Session name" required error={form.formState.errors.name?.message}>
              <Input placeholder="e.g. 2025/2026" {...form.register('name')} />
            </Field>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Start date">
                <Input type="date" {...form.register('startDate')} />
              </Field>
              <Field label="End date">
                <Input type="date" {...form.register('endDate')} />
              </Field>
            </div>
            <label className="flex items-center gap-2 text-sm">
              <Switch checked={form.watch('isCurrent')} onCheckedChange={(c) => form.setValue('isCurrent', c)} aria-label="Set as current session" />
              Set as the current session
            </label>
          </form>
          <DialogFooter>
            <Button variant="outline" onClick={() => setCreateOpen(false)}>Cancel</Button>
            <Button type="submit" form="create-session-form" disabled={createMutation.isPending}>
              {createMutation.isPending ? 'Creating…' : 'Create session'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Edit dialog */}
      <Dialog open={Boolean(editTarget)} onOpenChange={(o) => !o && setEditTarget(null)}>
        <DialogContent>
          <DialogHeader><DialogTitle>Edit session</DialogTitle></DialogHeader>
          <form id="edit-session-form" className="space-y-4" onSubmit={form.handleSubmit((v) => editTarget && updateMutation.mutate({ id: editTarget.id, v }))}>
            <Field label="Session name" required error={form.formState.errors.name?.message}>
              <Input {...form.register('name')} />
            </Field>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Start date"><Input type="date" {...form.register('startDate')} /></Field>
              <Field label="End date"><Input type="date" {...form.register('endDate')} /></Field>
            </div>
          </form>
          <DialogFooter>
            <Button variant="outline" onClick={() => setEditTarget(null)}>Cancel</Button>
            <Button type="submit" form="edit-session-form" disabled={updateMutation.isPending}>
              {updateMutation.isPending ? 'Saving…' : 'Save changes'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Activate / close confirm */}
      <ConfirmDialog
        open={Boolean(confirmAction)}
        onClose={() => setConfirmAction(null)}
        onConfirm={() => confirmAction && lifecycleMutation.mutate({ id: confirmAction.session.id, kind: confirmAction.kind })}
        title={confirmAction?.kind === 'activate' ? 'Activate session?' : 'Close session?'}
        description={
          confirmAction?.kind === 'activate'
            ? `"${confirmAction.session.name}" will become the current academic session.`
            : `Closing "${confirmAction?.session.name}" ends the session. This cannot be undone from this screen.`
        }
        confirmLabel={confirmAction?.kind === 'activate' ? 'Activate' : 'Close session'}
        destructive={confirmAction?.kind === 'close'}
        loading={lifecycleMutation.isPending}
      />
    </div>
  );
}
