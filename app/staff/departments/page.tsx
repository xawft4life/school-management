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
import { Textarea } from '@/components/ui/textarea';
import { Switch } from '@/components/ui/switch';
import { PageHeader } from '@/components/shared/page-header';
import { Field } from '@/components/shared/field';
import { DataTable, type Column } from '@/components/shared/data-table';
import { ErrorStateWithRetry, EmptyState, LoadingCards } from '@/components/shared/states';
import { PermissionGate } from '@/components/shared/permission-gate';
import { useAuth } from '@/components/auth-provider';
import { academicsApi, type Department } from '@/lib/api/academics';
import { ApiClientError } from '@/lib/api/client';
import { qk } from '@/lib/query-keys';

const deptSchema = z.object({
  name: z.string().trim().min(1, 'Department name is required').max(100),
  code: z.string().trim().max(20).optional(),
  description: z.string().trim().max(500).optional(),
});
type DeptForm = z.infer<typeof deptSchema>;

export default function DepartmentsPage() {
  const { hasPermission } = useAuth();
  const queryClient = useQueryClient();
  const canManage = hasPermission('academics.manage');

  const [createOpen, setCreateOpen] = useState(false);
  const [editTarget, setEditTarget] = useState<Department | null>(null);

  const departmentsQuery = useQuery({ queryKey: qk.departments, queryFn: () => academicsApi.listDepartments() });

  const form = useForm<DeptForm>({
    resolver: zodResolver(deptSchema),
    defaultValues: { name: '', code: '', description: '' },
  });

  const openCreate = () => {
    form.reset({ name: '', code: '', description: '' });
    setCreateOpen(true);
  };

  const openEdit = (d: Department) => {
    form.reset({ name: d.name, code: d.code ?? '', description: d.description ?? '' });
    setEditTarget(d);
  };

  const invalidate = () => queryClient.invalidateQueries({ queryKey: qk.departments });

  const createMutation = useMutation({
    mutationFn: (v: DeptForm) => academicsApi.createDepartment(v),
    onSuccess: () => {
      toast.success('Department created');
      setCreateOpen(false);
      invalidate();
    },
    onError: (e) => toast.error(e instanceof ApiClientError ? e.message : 'Could not create the department.'),
  });

  const updateMutation = useMutation({
    mutationFn: (input: { id: string; v: DeptForm; isActive?: boolean }) =>
      academicsApi.updateDepartment(input.id, {
        name: input.v.name,
        code: input.v.code || undefined,
        description: input.v.description || undefined,
        ...(input.isActive !== undefined ? { isActive: input.isActive } : {}),
      }),
    onSuccess: () => {
      toast.success('Department updated');
      setEditTarget(null);
      invalidate();
    },
    onError: (e) => toast.error(e instanceof ApiClientError ? e.message : 'Could not update the department.'),
  });

  const columns: Column<Department>[] = [
    { key: 'name', header: 'Department', render: (d) => <span className="font-medium">{d.name}</span> },
    { key: 'code', header: 'Code', render: (d) => d.code ?? '—' },
    { key: 'description', header: 'Description', render: (d) => d.description ?? '—' },
    { key: 'status', header: 'Status', render: (d) => (d.isActive === false ? 'Inactive' : 'Active') },
    {
      key: 'actions',
      header: 'Actions',
      align: 'right',
      render: (d) => (canManage ? <Button variant="ghost" size="sm" onClick={() => openEdit(d)}>Edit</Button> : null),
    },
  ];

  const rows = departmentsQuery.data ?? [];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Departments"
        description="Group subjects and staff by department, e.g. Sciences, Humanities or Languages."
        actions={
          <PermissionGate permission="academics.manage">
            <Button onClick={openCreate}>
              <Plus className="mr-1.5 h-4 w-4" aria-hidden /> New department
            </Button>
          </PermissionGate>
        }
      />

      {departmentsQuery.isLoading ? (
        <LoadingCards count={3} />
      ) : departmentsQuery.isError ? (
        <ErrorStateWithRetry onRetry={() => departmentsQuery.refetch()} />
      ) : rows.length === 0 ? (
        <EmptyState title="No departments" description="Create departments to organise subjects and staff." />
      ) : (
        <Card>
          <CardContent className="p-0">
            <DataTable columns={columns} rows={rows} getRowKey={(d) => d.id} emptyTitle="No departments" />
          </CardContent>
        </Card>
      )}

      <Dialog
        open={createOpen || Boolean(editTarget)}
        onOpenChange={(o) => { if (!o) { setCreateOpen(false); setEditTarget(null); } }}
      >
        <DialogContent>
          <DialogHeader><DialogTitle>{editTarget ? 'Edit department' : 'New department'}</DialogTitle></DialogHeader>
          <form
            id="dept-form"
            className="space-y-4"
            onSubmit={form.handleSubmit((v) =>
              editTarget ? updateMutation.mutate({ id: editTarget.id, v, isActive: editTarget.isActive }) : createMutation.mutate(v),
            )}
          >
            <Field label="Department name" required error={form.formState.errors.name?.message}>
              <Input placeholder="e.g. Sciences" {...form.register('name')} />
            </Field>
            <Field label="Code" error={form.formState.errors.code?.message} hint="Optional short code, e.g. SCI">
              <Input placeholder="SCI" {...form.register('code')} />
            </Field>
            <Field label="Description" error={form.formState.errors.description?.message}>
              <Textarea rows={3} placeholder="What this department covers" {...form.register('description')} />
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
            <Button type="submit" form="dept-form" disabled={createMutation.isPending || updateMutation.isPending}>
              {createMutation.isPending || updateMutation.isPending ? 'Saving…' : editTarget ? 'Save changes' : 'Create department'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
