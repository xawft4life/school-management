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
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Switch } from '@/components/ui/switch';
import { PageHeader } from '@/components/shared/page-header';
import { Field } from '@/components/shared/field';
import { DataTable, type Column } from '@/components/shared/data-table';
import { ErrorStateWithRetry, EmptyState, LoadingCards } from '@/components/shared/states';
import { PermissionGate } from '@/components/shared/permission-gate';
import { useAuth } from '@/components/auth-provider';
import { academicsApi, type ClassLevel } from '@/lib/api/academics';
import { ApiClientError } from '@/lib/api/client';
import { qk } from '@/lib/query-keys';

const SECTIONS = [
  { value: 'KINDERGARTEN', label: 'Kindergarten' },
  { value: 'NURSERY', label: 'Nursery' },
  { value: 'PRIMARY', label: 'Primary' },
  { value: 'JUNIOR_SECONDARY', label: 'Junior Secondary' },
  { value: 'SENIOR_SECONDARY', label: 'Senior Secondary' },
] as const;

const levelSchema = z.object({
  name: z.string().trim().min(1, 'Level name is required').max(80),
  section: z.enum(['KINDERGARTEN', 'NURSERY', 'PRIMARY', 'JUNIOR_SECONDARY', 'SENIOR_SECONDARY']),
  rank: z.coerce.number().int().min(1).max(30),
  nextClassLevelId: z.string().optional(),
  isActive: z.boolean(),
});
type LevelForm = z.infer<typeof levelSchema>;

export default function ClassLevelsPage() {
  const { hasPermission } = useAuth();
  const queryClient = useQueryClient();
  const canManage = hasPermission('academics.manage');

  const [createOpen, setCreateOpen] = useState(false);
  const [editTarget, setEditTarget] = useState<ClassLevel | null>(null);

  const levelsQuery = useQuery({ queryKey: qk.classLevels, queryFn: () => academicsApi.listClassLevels() });

  const form = useForm<LevelForm>({
    resolver: zodResolver(levelSchema),
    defaultValues: { name: '', section: 'PRIMARY', rank: 1, nextClassLevelId: undefined, isActive: true },
  });

  const resetForm = (level?: ClassLevel) => {
    form.reset({
      name: level?.name ?? '',
      section: level?.section ?? 'PRIMARY',
      rank: level?.rank ?? 1,
      nextClassLevelId: level?.nextClassLevelId ?? undefined,
      isActive: level?.isActive ?? true,
    });
  };

  const invalidate = () => queryClient.invalidateQueries({ queryKey: qk.classLevels });

  const createMutation = useMutation({
    mutationFn: (v: LevelForm) =>
      academicsApi.createClassLevel({
        name: v.name,
        section: v.section,
        rank: v.rank,
        nextClassLevelId: v.nextClassLevelId || undefined,
      }),
    onSuccess: () => {
      toast.success('Class level created');
      setCreateOpen(false);
      invalidate();
    },
    onError: (e) => toast.error(e instanceof ApiClientError ? e.message : 'Could not create the class level.'),
  });

  const updateMutation = useMutation({
    mutationFn: (input: { id: string; v: LevelForm }) =>
      academicsApi.updateClassLevel(input.id, {
        name: input.v.name,
        section: input.v.section,
        rank: input.v.rank,
        isActive: input.v.isActive,
      }),
    onSuccess: () => {
      toast.success('Class level updated');
      setEditTarget(null);
      invalidate();
    },
    onError: (e) => toast.error(e instanceof ApiClientError ? e.message : 'Could not update the class level.'),
  });

  const columns: Column<ClassLevel>[] = [
    {
      key: 'name',
      header: 'Level',
      render: (l) => (
        <Link href={`/staff/class-levels/${l.id}`} className="font-medium text-primary hover:underline">
          {l.name}
        </Link>
      ),
    },
    { key: 'section', header: 'Section', render: (l) => SECTIONS.find((s) => s.value === l.section)?.label ?? l.section },
    { key: 'rank', header: 'Order', align: 'center', render: (l) => l.rank },
    { key: 'next', header: 'Next level', render: (l) => l.nextLevelName ?? 'Not set' },
    { key: 'subjects', header: 'Subjects', align: 'center', render: (l) => l.subjectCount ?? 0 },
    { key: 'status', header: 'Status', render: (l) => (l.isActive === false ? 'Inactive' : 'Active') },
    {
      key: 'actions',
      header: 'Actions',
      align: 'right',
      render: (l) =>
        canManage ? (
          <Button variant="ghost" size="sm" onClick={() => { setEditTarget(l); resetForm(l); }}>Edit</Button>
        ) : null,
    },
  ];

  const rows = levelsQuery.data ?? [];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Class levels"
        description="Grade definitions such as Nursery 1, Primary 3 or JSS 1, and how learners progress between them."
        actions={
          <PermissionGate permission="academics.manage">
            <Button onClick={() => { resetForm(); setCreateOpen(true); }}>
              <Plus className="mr-1.5 h-4 w-4" aria-hidden /> New class level
            </Button>
          </PermissionGate>
        }
      />

      {levelsQuery.isLoading ? (
        <LoadingCards count={4} />
      ) : levelsQuery.isError ? (
        <ErrorStateWithRetry onRetry={() => levelsQuery.refetch()} />
      ) : rows.length === 0 ? (
        <EmptyState title="No class levels" description="Create class levels to organise classes and enrollments." />
      ) : (
        <Card>
          <CardContent className="p-0">
            <DataTable columns={columns} rows={rows} getRowKey={(l) => l.id} emptyTitle="No class levels" />
          </CardContent>
        </Card>
      )}

      <Dialog
        open={createOpen || Boolean(editTarget)}
        onOpenChange={(o) => { if (!o) { setCreateOpen(false); setEditTarget(null); } }}
      >
        <DialogContent>
          <DialogHeader><DialogTitle>{editTarget ? 'Edit class level' : 'New class level'}</DialogTitle></DialogHeader>
          <form
            id="level-form"
            className="space-y-4"
            onSubmit={form.handleSubmit((v) =>
              editTarget ? updateMutation.mutate({ id: editTarget.id, v }) : createMutation.mutate(v),
            )}
          >
            <Field label="Level name" required error={form.formState.errors.name?.message}>
              <Input placeholder="e.g. Primary 3" {...form.register('name')} />
            </Field>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Section" required>
                <Select value={form.watch('section')} onValueChange={(v) => form.setValue('section', v as LevelForm['section'])}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {SECTIONS.map((s) => (
                      <SelectItem key={s.value} value={s.value}>{s.label}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </Field>
              <Field label="Level order" required error={form.formState.errors.rank?.message} hint="Used for sorting and progression">
                <Input type="number" min={1} max={30} {...form.register('rank')} />
              </Field>
            </div>
            {!editTarget ? (
              <Field label="Next class level" hint="Where students in this level progress to. You can change this later on the level's detail page.">
                <Select value={form.watch('nextClassLevelId') || '__none__'} onValueChange={(v) => form.setValue('nextClassLevelId', v === '__none__' ? undefined : v)}>
                  <SelectTrigger><SelectValue placeholder="Not set" /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="__none__">Not set</SelectItem>
                    {(levelsQuery.data ?? []).map((l) => (
                      <SelectItem key={l.id} value={l.id}>{l.name}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </Field>
            ) : null}
            {editTarget ? (
              <label className="flex items-center gap-2 text-sm">
                <Switch checked={form.watch('isActive')} onCheckedChange={(c) => form.setValue('isActive', c)} aria-label="Active" />
                Active
              </label>
            ) : null}
          </form>
          <DialogFooter>
            <Button variant="outline" onClick={() => { setCreateOpen(false); setEditTarget(null); }}>Cancel</Button>
            <Button type="submit" form="level-form" disabled={createMutation.isPending || updateMutation.isPending}>
              {createMutation.isPending || updateMutation.isPending ? 'Saving…' : editTarget ? 'Save changes' : 'Create level'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
