'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import Link from 'next/link';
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
import { Field } from '@/components/shared/field';
import { FilterBar, FilterSelect } from '@/components/shared/filter-bar';
import { DataTable, type Column } from '@/components/shared/data-table';
import { ErrorStateWithRetry, EmptyState, LoadingCards } from '@/components/shared/states';
import { PermissionGate } from '@/components/shared/permission-gate';
import { TablePagination } from '@/components/shared/table-pagination';
import { useAuth } from '@/components/auth-provider';
import { academicsApi, type ClassRow } from '@/lib/api/academics';
import { ApiClientError } from '@/lib/api/client';
import { qk } from '@/lib/query-keys';

const classSchema = z.object({
  sessionId: z.string().min(1, 'Academic session is required'),
  levelId: z.string().min(1, 'Class level is required'),
  arm: z.string().trim().min(1, 'Arm name is required').max(40),
  capacity: z.coerce.number().int().min(1).max(200).optional(),
});
type ClassForm = z.infer<typeof classSchema>;

export default function ClassesPage() {
  const { hasPermission } = useAuth();
  const queryClient = useQueryClient();
  const canManage = hasPermission('academics.manage');

  const [createOpen, setCreateOpen] = useState(false);
  const [editTarget, setEditTarget] = useState<ClassRow | null>(null);
  const [sessionFilter, setSessionFilter] = useState('__all__');
  const [levelFilter, setLevelFilter] = useState('__all__');

  const sessionsQuery = useQuery({ queryKey: qk.sessions, queryFn: () => academicsApi.listSessions() });
  const levelsQuery = useQuery({ queryKey: qk.classLevels, queryFn: () => academicsApi.listClassLevels() });
  const classesQuery = useQuery({
    queryKey: qk.classes({
      sessionId: sessionFilter === '__all__' ? undefined : sessionFilter,
      levelId: levelFilter === '__all__' ? undefined : levelFilter,
    }),
    queryFn: () =>
      academicsApi.listClasses({
        sessionId: sessionFilter === '__all__' ? undefined : sessionFilter,
        levelId: levelFilter === '__all__' ? undefined : levelFilter,
      }),
  });

  const form = useForm<ClassForm>({
    resolver: zodResolver(classSchema),
    defaultValues: { sessionId: '', levelId: '', arm: '', capacity: undefined },
  });

  const resetForm = (c?: ClassRow) => {
    form.reset({
      sessionId: c?.sessionId ?? '',
      levelId: c?.levelId ?? '',
      arm: c?.arm ?? '',
      capacity: c?.capacity ?? undefined,
    });
  };

  const invalidate = () => queryClient.invalidateQueries({ queryKey: ['classes'] });

  const createMutation = useMutation({
    mutationFn: (v: ClassForm) => academicsApi.createClass(v),
    onSuccess: () => {
      toast.success('Class created');
      setCreateOpen(false);
      invalidate();
    },
    onError: (e) => toast.error(e instanceof ApiClientError ? e.message : 'Could not create the class.'),
  });

  const updateMutation = useMutation({
    mutationFn: (input: { id: string; arm: string; capacity?: number; isArchived: boolean }) =>
      academicsApi.updateClass(input.id, {
        arm: input.arm,
        capacity: input.capacity,
        isArchived: input.isArchived,
      }),
    onSuccess: () => {
      toast.success('Class updated');
      setEditTarget(null);
      invalidate();
    },
    onError: (e) => toast.error(e instanceof ApiClientError ? e.message : 'Could not update the class.'),
  });

  const columns: Column<ClassRow>[] = [
    {
      key: 'arm',
      header: 'Class',
      render: (c) => (
        <Link href={`/staff/classes/${c.id}`} className="font-medium text-primary hover:underline">
          {c.levelName} {c.arm}
        </Link>
      ),
    },
    { key: 'levelName', header: 'Class level', render: (c) => c.levelName },
    { key: 'sessionName', header: 'Session', render: (c) => c.sessionName },
    { key: 'classTeacher', header: 'Class teacher', render: (c) => c.classTeacherName ?? 'Unassigned' },
    { key: 'studentCount', header: 'Students', align: 'center', render: (c) => c.studentCount ?? 0 },
    { key: 'capacity', header: 'Capacity', align: 'center', render: (c) => c.capacity ?? '—' },
    { key: 'status', header: 'Status', render: (c) => (c.isArchived ? 'Archived' : 'Active') },
    {
      key: 'actions',
      header: 'Actions',
      align: 'right',
      render: (c) =>
        canManage ? (
          <Button variant="ghost" size="sm" onClick={() => { setEditTarget(c); resetForm(c); }}>Edit</Button>
        ) : null,
    },
  ];

  const rows = classesQuery.data ?? [];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Classes"
        description="Physical class arms such as Primary 3A or JSS 1 Red, per academic session."
        actions={
          <PermissionGate permission="academics.manage">
            <Button onClick={() => { resetForm(); setCreateOpen(true); }}>
              <Plus className="mr-1.5 h-4 w-4" aria-hidden /> New class
            </Button>
          </PermissionGate>
        }
      />

      <FilterBar>
        <FilterSelect
          label="session"
          value={sessionFilter}
          onChange={setSessionFilter}
          options={(sessionsQuery.data ?? []).map((s) => ({ label: s.name, value: s.id }))}
        />
        <FilterSelect
          label="class level"
          value={levelFilter}
          onChange={setLevelFilter}
          options={(levelsQuery.data ?? []).map((l) => ({ label: l.name, value: l.id }))}
        />
      </FilterBar>

      {classesQuery.isLoading ? (
        <LoadingCards count={4} />
      ) : classesQuery.isError ? (
        <ErrorStateWithRetry onRetry={() => classesQuery.refetch()} />
      ) : rows.length === 0 ? (
        <EmptyState title="No classes found" description="Create a class arm for a session and class level." />
      ) : (
        <Card>
          <CardContent className="p-0">
            <DataTable columns={columns} rows={rows} getRowKey={(c) => c.id} emptyTitle="No classes found" />
          </CardContent>
        </Card>
      )}

      <Dialog
        open={createOpen || Boolean(editTarget)}
        onOpenChange={(o) => { if (!o) { setCreateOpen(false); setEditTarget(null); } }}
      >
        <DialogContent>
          <DialogHeader><DialogTitle>{editTarget ? 'Edit class' : 'New class'}</DialogTitle></DialogHeader>
          <form
            id="class-form"
            className="space-y-4"
            onSubmit={form.handleSubmit((v) =>
              editTarget
                ? updateMutation.mutate({ id: editTarget.id, arm: v.arm, capacity: v.capacity, isArchived: editTarget.isArchived })
                : createMutation.mutate(v),
            )}
          >
            {!editTarget ? (
              <>
                <Field label="Academic session" required error={form.formState.errors.sessionId?.message}>
                  <select
                    className="h-9 w-full rounded-md border bg-background px-3 text-sm"
                    {...form.register('sessionId')}
                  >
                    <option value="">Select session…</option>
                    {(sessionsQuery.data ?? []).map((s) => (
                      <option key={s.id} value={s.id}>{s.name}</option>
                    ))}
                  </select>
                </Field>
                <Field label="Class level" required error={form.formState.errors.levelId?.message}>
                  <select
                    className="h-9 w-full rounded-md border bg-background px-3 text-sm"
                    {...form.register('levelId')}
                  >
                    <option value="">Select class level…</option>
                    {(levelsQuery.data ?? []).map((l) => (
                      <option key={l.id} value={l.id}>{l.name}</option>
                    ))}
                  </select>
                </Field>
              </>
            ) : null}
            <Field label="Arm name" required error={form.formState.errors.arm?.message} hint="Shown together with the level name, e.g. “Primary 3A”">
              <Input placeholder="e.g. A" {...form.register('arm')} />
            </Field>
            <Field label="Capacity" error={form.formState.errors.capacity?.message}>
              <Input type="number" min={1} max={200} {...form.register('capacity')} />
            </Field>
            {editTarget ? (
              <label className="flex items-center gap-2 text-sm">
                <Switch
                  checked={!editTarget.isArchived}
                  onCheckedChange={(c) => setEditTarget({ ...editTarget, isArchived: !c })}
                  aria-label="Active"
                />
                Active
              </label>
            ) : null}
          </form>
          <DialogFooter>
            <Button variant="outline" onClick={() => { setCreateOpen(false); setEditTarget(null); }}>Cancel</Button>
            <Button type="submit" form="class-form" disabled={createMutation.isPending || updateMutation.isPending}>
              {createMutation.isPending || updateMutation.isPending ? 'Saving…' : editTarget ? 'Save changes' : 'Create class'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
