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
import { Field } from '@/components/shared/field';
import { FilterBar, FilterSelect } from '@/components/shared/filter-bar';
import { DataTable, type Column } from '@/components/shared/data-table';
import { ErrorStateWithRetry, EmptyState, LoadingCards } from '@/components/shared/states';
import { PermissionGate } from '@/components/shared/permission-gate';
import { useAuth } from '@/components/auth-provider';
import { academicsApi, type Department, type Subject } from '@/lib/api/academics';
import { ApiClientError } from '@/lib/api/client';
import { qk } from '@/lib/query-keys';

const subjectSchema = z.object({
  name: z.string().trim().min(1, 'Subject name is required').max(100),
  code: z.string().trim().max(20).optional(),
  departmentId: z.string().optional(),
});
type SubjectForm = z.infer<typeof subjectSchema>;

export default function SubjectsPage() {
  const { hasPermission } = useAuth();
  const queryClient = useQueryClient();
  const canManage = hasPermission('academics.manage');

  const [createOpen, setCreateOpen] = useState(false);
  const [editTarget, setEditTarget] = useState<Subject | null>(null);
  const [deptFilter, setDeptFilter] = useState('__all__');

  const departmentsQuery = useQuery({ queryKey: qk.departments, queryFn: () => academicsApi.listDepartments() });
  const subjectsQuery = useQuery({
    queryKey: qk.subjects({
      departmentId: deptFilter === '__all__' ? undefined : deptFilter,
      includeInactive: true,
    }),
    queryFn: () =>
      academicsApi.listSubjects({
        departmentId: deptFilter === '__all__' ? undefined : deptFilter,
        includeInactive: true,
      }),
  });

  const form = useForm<SubjectForm>({
    resolver: zodResolver(subjectSchema),
    defaultValues: { name: '', code: '', departmentId: '__none__' },
  });

  const openCreate = () => {
    form.reset({ name: '', code: '', departmentId: '__none__' });
    setCreateOpen(true);
  };

  const openEdit = (s: Subject) => {
    form.reset({ name: s.name, code: s.code ?? '', departmentId: s.departmentId ?? '__none__' });
    setEditTarget(s);
  };

  const invalidate = () => {
    queryClient.invalidateQueries({ queryKey: ['subjects'] });
    queryClient.invalidateQueries({ queryKey: qk.classLevels });
  };

  const createMutation = useMutation({
    mutationFn: (v: SubjectForm) =>
      academicsApi.createSubject({
        name: v.name,
        code: v.code || undefined,
        departmentId: v.departmentId && v.departmentId !== '__none__' ? v.departmentId : undefined,
      }),
    onSuccess: () => {
      toast.success('Subject created');
      setCreateOpen(false);
      invalidate();
    },
    onError: (e) => toast.error(e instanceof ApiClientError ? e.message : 'Could not create the subject.'),
  });

  const updateMutation = useMutation({
    mutationFn: (input: { id: string; v: SubjectForm; isActive?: boolean }) =>
      academicsApi.updateSubject(input.id, {
        name: input.v.name,
        code: input.v.code || undefined,
        departmentId: input.v.departmentId && input.v.departmentId !== '__none__' ? input.v.departmentId : undefined,
        ...(input.isActive !== undefined ? { isActive: input.isActive } : {}),
      }),
    onSuccess: () => {
      toast.success('Subject updated');
      setEditTarget(null);
      invalidate();
    },
    onError: (e) => toast.error(e instanceof ApiClientError ? e.message : 'Could not update the subject.'),
  });

  const columns: Column<Subject>[] = [
    { key: 'name', header: 'Subject', render: (s) => <span className="font-medium">{s.name}</span> },
    { key: 'code', header: 'Code', render: (s) => s.code ?? '—' },
    { key: 'department', header: 'Department', render: (s) => s.departmentName ?? '—' },
    { key: 'levels', header: 'Class levels', align: 'center', render: (s) => s.levelCount ?? 0 },
    { key: 'status', header: 'Status', render: (s) => (s.isActive === false ? 'Inactive' : 'Active') },
    {
      key: 'actions',
      header: 'Actions',
      align: 'right',
      render: (s) => (canManage ? <Button variant="ghost" size="sm" onClick={() => openEdit(s)}>Edit</Button> : null),
    },
  ];

  const rows = subjectsQuery.data ?? [];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Subjects"
        description="Subjects offered across the school, optionally grouped by department."
        actions={
          <PermissionGate permission="academics.manage">
            <Button onClick={openCreate}>
              <Plus className="mr-1.5 h-4 w-4" aria-hidden /> New subject
            </Button>
          </PermissionGate>
        }
      />

      <FilterBar>
        <FilterSelect
          label="department"
          value={deptFilter}
          onChange={setDeptFilter}
          options={(departmentsQuery.data ?? []).map((d: Department) => ({ label: d.name, value: d.id }))}
        />
      </FilterBar>

      {subjectsQuery.isLoading ? (
        <LoadingCards count={4} />
      ) : subjectsQuery.isError ? (
        <ErrorStateWithRetry onRetry={() => subjectsQuery.refetch()} />
      ) : rows.length === 0 ? (
        <EmptyState title="No subjects" description="Create subjects and assign them to class levels." />
      ) : (
        <Card>
          <CardContent className="p-0">
            <DataTable columns={columns} rows={rows} getRowKey={(s) => s.id} emptyTitle="No subjects" />
          </CardContent>
        </Card>
      )}

      <Dialog
        open={createOpen || Boolean(editTarget)}
        onOpenChange={(o) => { if (!o) { setCreateOpen(false); setEditTarget(null); } }}
      >
        <DialogContent>
          <DialogHeader><DialogTitle>{editTarget ? 'Edit subject' : 'New subject'}</DialogTitle></DialogHeader>
          <form
            id="subject-form"
            className="space-y-4"
            onSubmit={form.handleSubmit((v) =>
              editTarget
                ? updateMutation.mutate({ id: editTarget.id, v, isActive: editTarget.isActive })
                : createMutation.mutate(v),
            )}
          >
            <Field label="Subject name" required error={form.formState.errors.name?.message}>
              <Input placeholder="e.g. Mathematics" {...form.register('name')} />
            </Field>
            <Field label="Subject code" error={form.formState.errors.code?.message} hint="Optional short code, e.g. MTH">
              <Input placeholder="MTH" {...form.register('code')} />
            </Field>
            <Field label="Department">
              <select
                className="h-9 w-full rounded-md border bg-background px-3 text-sm"
                {...form.register('departmentId')}
              >
                <option value="__none__">No department</option>
                {(departmentsQuery.data ?? []).map((d: Department) => (
                  <option key={d.id} value={d.id}>{d.name}</option>
                ))}
              </select>
            </Field>
            {editTarget ? (
              <label className="flex items-center gap-2 text-sm">
                <Switch
                  checked={editTarget.isActive !== false}
                  onCheckedChange={(c) => setEditTarget({ ...editTarget, isActive: c })}
                  aria-label="Active"
                />
                Active
              </label>
            ) : null}
          </form>
          <DialogFooter>
            <Button variant="outline" onClick={() => { setCreateOpen(false); setEditTarget(null); }}>Cancel</Button>
            <Button type="submit" form="subject-form" disabled={createMutation.isPending || updateMutation.isPending}>
              {createMutation.isPending || updateMutation.isPending ? 'Saving…' : editTarget ? 'Save changes' : 'Create subject'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
