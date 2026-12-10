'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useMemo, useState } from 'react';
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
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { PageHeader } from '@/components/shared/page-header';
import { StatusBadge } from '@/components/shared/status-badge';
import { ConfirmDialog } from '@/components/shared/confirm-dialog';
import { Field } from '@/components/shared/field';
import { DataTable, type Column } from '@/components/shared/data-table';
import { ErrorStateWithRetry, EmptyState, LoadingCards } from '@/components/shared/states';
import { PermissionGate } from '@/components/shared/permission-gate';
import { useAuth } from '@/components/auth-provider';
import { academicsApi, type Term } from '@/lib/api/academics';
import { ApiClientError } from '@/lib/api/client';
import { qk } from '@/lib/query-keys';
import { formatDate } from '@/lib/format';

const termSchema = z.object({
  sessionId: z.string().min(1, 'Select an academic session'),
  number: z.coerce.number().int().min(1).max(3),
  name: z.string().trim().min(1, 'Term name is required').max(80),
  startDate: z.string().optional(),
  endDate: z.string().optional(),
  nextTermBegins: z.string().optional(),
});
type TermForm = z.infer<typeof termSchema>;

export default function TermsPage() {
  const { hasPermission } = useAuth();
  const queryClient = useQueryClient();
  const canManage = hasPermission('academics.manage');

  const [createOpen, setCreateOpen] = useState(false);
  const [editTarget, setEditTarget] = useState<Term | null>(null);
  const [confirmAction, setConfirmAction] = useState<{ term: Term; kind: 'activate' | 'close' } | null>(null);

  const sessionsQuery = useQuery({ queryKey: qk.sessions, queryFn: () => academicsApi.listSessions() });
  const termsQuery = useQuery({ queryKey: qk.terms(), queryFn: () => academicsApi.listTerms() });

  const sessionName = useMemo(() => {
    const map = new Map<string, string>();
    for (const s of sessionsQuery.data ?? []) map.set(s.id, s.name);
    return map;
  }, [sessionsQuery.data]);

  const form = useForm<TermForm>({
    resolver: zodResolver(termSchema),
    defaultValues: { sessionId: '', number: 1, name: '', startDate: '', endDate: '', nextTermBegins: '' },
  });

  const resetForm = (term?: Term) => {
    form.reset({
      sessionId: term?.sessionId ?? '',
      number: term?.number ?? 1,
      name: term?.name ?? '',
      startDate: term?.startDate ?? '',
      endDate: term?.endDate ?? '',
      nextTermBegins: term?.nextTermBegins ?? '',
    });
  };

  const invalidate = () => {
    queryClient.invalidateQueries({ queryKey: ['terms'] });
    queryClient.invalidateQueries({ queryKey: qk.sessions });
  };

  const createMutation = useMutation({
    mutationFn: (v: TermForm) =>
      academicsApi.createTerm({
        sessionId: v.sessionId,
        number: v.number,
        name: v.name,
        startDate: v.startDate || undefined,
        endDate: v.endDate || undefined,
        nextTermBegins: v.nextTermBegins || undefined,
      }),
    onSuccess: () => {
      toast.success('Term created');
      setCreateOpen(false);
      invalidate();
    },
    onError: (e) => toast.error(e instanceof ApiClientError ? e.message : 'Could not create the term.'),
  });

  const updateMutation = useMutation({
    mutationFn: (input: { id: string; v: TermForm }) =>
      academicsApi.updateTerm(input.id, {
        name: input.v.name,
        number: input.v.number,
        startDate: input.v.startDate || undefined,
        endDate: input.v.endDate || undefined,
        nextTermBegins: input.v.nextTermBegins || undefined,
      }),
    onSuccess: () => {
      toast.success('Term updated');
      setEditTarget(null);
      invalidate();
    },
    onError: (e) => toast.error(e instanceof ApiClientError ? e.message : 'Could not update the term.'),
  });

  const lifecycleMutation = useMutation({
    mutationFn: (input: { id: string; kind: 'activate' | 'close' }) =>
      input.kind === 'activate' ? academicsApi.activateTerm(input.id) : academicsApi.closeTerm(input.id),
    onSuccess: (_d, input) => {
      toast.success(input.kind === 'activate' ? 'Term activated' : 'Term closed');
      setConfirmAction(null);
      invalidate();
    },
    onError: (e) => toast.error(e instanceof ApiClientError ? e.message : 'Action failed.'),
  });

  const columns: Column<Term>[] = [
    { key: 'name', header: 'Term', render: (t) => <span className="font-medium">{t.name}</span> },
    { key: 'session', header: 'Session', render: (t) => t.sessionName ?? sessionName.get(t.sessionId) ?? '—' },
    { key: 'start', header: 'Start date', render: (t) => formatDate(t.startDate) },
    { key: 'end', header: 'End date', render: (t) => formatDate(t.endDate) },
    { key: 'status', header: 'Status', render: (t) => <StatusBadge status={t.status ?? 'UPCOMING'} /> },
    {
      key: 'actions',
      header: 'Actions',
      align: 'right',
      render: (t) =>
        canManage ? (
          <div className="flex justify-end gap-1">
            <Button variant="ghost" size="sm" onClick={() => { setEditTarget(t); resetForm(t); }}>Edit</Button>
            {t.status !== 'CURRENT' && t.status !== 'CLOSED' ? (
              <Button variant="ghost" size="sm" onClick={() => setConfirmAction({ term: t, kind: 'activate' })}>Activate</Button>
            ) : null}
            {t.status !== 'CLOSED' ? (
              <Button variant="ghost" size="sm" className="text-destructive" onClick={() => setConfirmAction({ term: t, kind: 'close' })}>
                Close
              </Button>
            ) : null}
          </div>
        ) : null,
    },
  ];

  const rows = termsQuery.data ?? [];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Terms"
        description="Academic terms within each session."
        actions={
          <PermissionGate permission="academics.manage">
            <Button onClick={() => { resetForm(); setCreateOpen(true); }}>
              <Plus className="mr-1.5 h-4 w-4" aria-hidden /> New term
            </Button>
          </PermissionGate>
        }
      />

      {termsQuery.isLoading ? (
        <LoadingCards count={3} />
      ) : termsQuery.isError ? (
        <ErrorStateWithRetry onRetry={() => termsQuery.refetch()} />
      ) : rows.length === 0 ? (
        <EmptyState title="No terms" description="Create terms within an academic session." />
      ) : (
        <Card>
          <CardContent className="p-0">
            <DataTable columns={columns} rows={rows} getRowKey={(t) => t.id} emptyTitle="No terms" />
          </CardContent>
        </Card>
      )}

      {/* Create / edit dialog */}
      <Dialog
        open={createOpen || Boolean(editTarget)}
        onOpenChange={(o) => {
          if (!o) { setCreateOpen(false); setEditTarget(null); }
        }}
      >
        <DialogContent>
          <DialogHeader><DialogTitle>{editTarget ? 'Edit term' : 'New term'}</DialogTitle></DialogHeader>
          <form
            id="term-form"
            className="space-y-4"
            onSubmit={form.handleSubmit((v) =>
              editTarget ? updateMutation.mutate({ id: editTarget.id, v }) : createMutation.mutate(v),
            )}
          >
            <Field label="Academic session" required error={form.formState.errors.sessionId?.message}>
              <Select
                value={form.watch('sessionId') || undefined}
                onValueChange={(v) => form.setValue('sessionId', v)}
                disabled={Boolean(editTarget)}
              >
                <SelectTrigger><SelectValue placeholder="Select session" /></SelectTrigger>
                <SelectContent>
                  {(sessionsQuery.data ?? []).map((s) => (
                    <SelectItem key={s.id} value={s.id}>{s.name}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </Field>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Term name" required error={form.formState.errors.name?.message}>
                <Input placeholder="e.g. First Term" {...form.register('name')} />
              </Field>
              <Field label="Term number" required error={form.formState.errors.number?.message}>
                <Input type="number" min={1} max={3} {...form.register('number')} />
              </Field>
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Start date"><Input type="date" {...form.register('startDate')} /></Field>
              <Field label="End date"><Input type="date" {...form.register('endDate')} /></Field>
            </div>
            <Field label="Next term begins" hint="Shown on report cards">
              <Input type="date" {...form.register('nextTermBegins')} />
            </Field>
          </form>
          <DialogFooter>
            <Button variant="outline" onClick={() => { setCreateOpen(false); setEditTarget(null); }}>Cancel</Button>
            <Button type="submit" form="term-form" disabled={createMutation.isPending || updateMutation.isPending}>
              {createMutation.isPending || updateMutation.isPending ? 'Saving…' : editTarget ? 'Save changes' : 'Create term'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <ConfirmDialog
        open={Boolean(confirmAction)}
        onClose={() => setConfirmAction(null)}
        onConfirm={() => confirmAction && lifecycleMutation.mutate({ id: confirmAction.term.id, kind: confirmAction.kind })}
        title={confirmAction?.kind === 'activate' ? 'Activate term?' : 'Close term?'}
        description={
          confirmAction?.kind === 'activate'
            ? `"${confirmAction.term.name}" will become the current term.`
            : `Closing "${confirmAction?.term.name}" ends the term. This cannot be undone from this screen.`
        }
        confirmLabel={confirmAction?.kind === 'activate' ? 'Activate' : 'Close term'}
        destructive={confirmAction?.kind === 'close'}
        loading={lifecycleMutation.isPending}
      />
    </div>
  );
}
