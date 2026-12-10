'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import Link from 'next/link';
import { use, useState } from 'react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Badge } from '@/components/ui/badge';
import {
  Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle,
} from '@/components/ui/dialog';
import { PageHeader } from '@/components/shared/page-header';
import { Field } from '@/components/shared/field';
import { DataTable, type Column } from '@/components/shared/data-table';
import { ErrorStateWithRetry, EmptyState, LoadingCards } from '@/components/shared/states';
import { ConfirmDialog } from '@/components/shared/confirm-dialog';
import { useAuth } from '@/components/auth-provider';
import { academicsApi, type ClassRow, type ClassSubjectTeacherRow } from '@/lib/api/academics';
import { staffApi } from '@/lib/api/resources';
import { ApiClientError } from '@/lib/api/client';
import { qk } from '@/lib/query-keys';

interface ClassStudentRow {
  enrollmentId: string;
  studentId: string;
  firstName?: string;
  lastName?: string;
  regNo?: string;
}

interface ClassTeacherRow {
  id: string;
  staffId: string;
  staffName: string;
  isPrimary: boolean;
  startDate?: string | null;
  endDate?: string | null;
}

export default function ClassDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const { hasPermission } = useAuth();
  const queryClient = useQueryClient();
  const canManage = hasPermission('academics.manage');

  const [assignTeacherOpen, setAssignTeacherOpen] = useState(false);
  const [assignSubjectOpen, setAssignSubjectOpen] = useState(false);
  const [teacherStaffId, setTeacherStaffId] = useState('');
  const [teacherPrimary, setTeacherPrimary] = useState(true);
  const [subjectId, setSubjectId] = useState('');
  const [subjectStaffId, setSubjectStaffId] = useState('');
  const [closeTarget, setCloseTarget] = useState<{ kind: 'teacher' | 'subject'; assignmentId: string; label: string } | null>(null);
  const [closeDate, setCloseDate] = useState('');

  const classQuery = useQuery({ queryKey: qk.class_(id), queryFn: () => academicsApi.getClass(id) });
  const studentsQuery = useQuery({ queryKey: qk.classStudents(id), queryFn: () => academicsApi.classStudents(id) });
  const teachersQuery = useQuery({ queryKey: qk.classTeachers(id), queryFn: () => academicsApi.classTeachers(id) });
  const subjectTeachersQuery = useQuery({ queryKey: qk.classSubjectTeachers(id), queryFn: () => academicsApi.classSubjectTeachers(id) });

  const staffQuery = useQuery({
    queryKey: qk.staff({ limit: 200 }),
    queryFn: () => staffApi.list({ limit: 200 }),
    enabled: canManage,
  });
  const classQueryForPicker = useQuery({
    queryKey: qk.classLevels,
    queryFn: () => academicsApi.listClassLevels(),
  });
  const subjectsPickerQuery = useQuery({
    queryKey: ['subjects', {}],
    queryFn: () => academicsApi.listSubjects({}),
    enabled: canManage,
  });

  const invalidateAll = () => {
    queryClient.invalidateQueries({ queryKey: qk.classTeachers(id) });
    queryClient.invalidateQueries({ queryKey: qk.classSubjectTeachers(id) });
    queryClient.invalidateQueries({ queryKey: qk.class_(id) });
    queryClient.invalidateQueries({ queryKey: ['classes'] });
  };

  const assignTeacher = useMutation({
    mutationFn: () =>
      academicsApi.assignClassTeacher({ classId: id, staffId: teacherStaffId, isPrimary: teacherPrimary }),
    onSuccess: () => {
      toast.success('Class teacher assigned');
      setAssignTeacherOpen(false);
      setTeacherStaffId('');
      invalidateAll();
    },
    onError: (e) => toast.error(e instanceof ApiClientError ? e.message : 'Could not assign the class teacher.'),
  });

  const assignSubjectTeacher = useMutation({
    mutationFn: () => academicsApi.assignSubjectTeacher(id, { subjectId, staffId: subjectStaffId }),
    onSuccess: () => {
      toast.success('Subject teacher assigned');
      setAssignSubjectOpen(false);
      setSubjectId('');
      setSubjectStaffId('');
      invalidateAll();
    },
    onError: (e) => toast.error(e instanceof ApiClientError ? e.message : 'Could not assign the subject teacher.'),
  });

  const closeAssignment = useMutation({
    mutationFn: () =>
      closeTarget?.kind === 'teacher'
        ? academicsApi.closeClassTeacherAssignment(id, closeTarget.assignmentId, closeDate)
        : academicsApi.closeSubjectTeacher(id, closeTarget!.assignmentId, closeDate),
    onSuccess: () => {
      toast.success('Assignment closed');
      setCloseTarget(null);
      setCloseDate('');
      invalidateAll();
    },
    onError: (e) => toast.error(e instanceof ApiClientError ? e.message : 'Could not close the assignment.'),
  });

  if (classQuery.isLoading) return <LoadingCards count={3} />;
  if (classQuery.isError || !classQuery.data) return <ErrorStateWithRetry onRetry={() => classQuery.refetch()} />;

  const cls = classQuery.data as ClassRow;
  const studentColumns: Column<ClassStudentRow>[] = [
    {
      key: 'name',
      header: 'Student',
      render: (s) => (
        <Link href={`/staff/students/${s.studentId}`} className="font-medium text-primary hover:underline">
          {[s.firstName, s.lastName].filter(Boolean).join(' ') || 'Unnamed'}
        </Link>
      ),
    },
    { key: 'regNo', header: 'Registration no.', render: (s) => s.regNo ?? '—' },
  ];

  const teacherColumns: Column<ClassTeacherRow>[] = [
    { key: 'staffName', header: 'Staff', render: (t) => t.staffName },
    {
      key: 'isPrimary',
      header: 'Role',
      render: (t) => (
        <Badge variant={t.isPrimary ? 'default' : 'secondary'}>{t.isPrimary ? 'Class teacher' : 'Assistant'}</Badge>
      ),
    },
    { key: 'startDate', header: 'From', render: (t) => t.startDate ?? '—' },
    { key: 'endDate', header: 'To', render: (t) => t.endDate ?? 'Current' },
    {
      key: 'actions',
      header: 'Actions',
      align: 'right',
      render: (t) =>
        canManage && !t.endDate ? (
          <Button
            variant="ghost"
            size="sm"
            onClick={() => { setCloseTarget({ kind: 'teacher', assignmentId: t.id, label: t.staffName }); setCloseDate(''); }}
          >
            End assignment
          </Button>
        ) : null,
    },
  ];

  const subjectTeacherColumns: Column<ClassSubjectTeacherRow>[] = [
    { key: 'subjectName', header: 'Subject', render: (s) => s.subjectName ?? s.subjectId },
    { key: 'staffName', header: 'Teacher', render: (s) => s.staffName ?? '—' },
    { key: 'startDate', header: 'From', render: (s) => s.startDate ?? '—' },
    { key: 'endDate', header: 'To', render: (s) => s.endDate ?? 'Current' },
    {
      key: 'actions',
      header: 'Actions',
      align: 'right',
      render: (s) =>
        canManage && !s.endDate ? (
          <Button
            variant="ghost"
            size="sm"
            onClick={() => { setCloseTarget({ kind: 'subject', assignmentId: s.id, label: `${s.subjectName ?? 'Subject'} — ${s.staffName ?? ''}` }); setCloseDate(''); }}
          >
            End assignment
          </Button>
        ) : null,
    },
  ];

  const staffOptions = (staffQuery.data?.items ?? []).map((s) => ({
    label: [s.firstName, s.lastName].filter(Boolean).join(' '),
    value: s.userId ?? s.id,
  }));

  return (
    <div className="space-y-6">
      <PageHeader
        title={`${cls.levelName} ${cls.arm}`}
        description={`${cls.sessionName} · Class teacher: ${cls.classTeacherName ?? 'unassigned'} · ${cls.studentCount ?? 0} students`}
        actions={<Badge variant={cls.isArchived ? 'secondary' : 'default'}>{cls.isArchived ? 'Archived' : 'Active'}</Badge>}
      />

      <Tabs defaultValue="students">
        <TabsList>
          <TabsTrigger value="students">Students</TabsTrigger>
          <TabsTrigger value="teachers">Class teachers</TabsTrigger>
          <TabsTrigger value="subjects">Subject teachers</TabsTrigger>
        </TabsList>

        <TabsContent value="students" className="mt-4">
          <Card>
            <CardHeader><CardTitle className="text-base">Students in this class</CardTitle></CardHeader>
            <CardContent className="p-0">
              {studentsQuery.isLoading ? (
                <LoadingCards count={2} />
              ) : studentsQuery.isError ? (
                <ErrorStateWithRetry onRetry={() => studentsQuery.refetch()} />
              ) : (studentsQuery.data ?? []).length === 0 ? (
                <EmptyState title="No students placed here" description="Move or place students into this class from the Enrollments workspace." />
              ) : (
                <DataTable columns={studentColumns} rows={studentsQuery.data ?? []} getRowKey={(s) => s.enrollmentId} emptyTitle="No students" />
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="teachers" className="mt-4">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0">
              <CardTitle className="text-base">Class teacher assignments</CardTitle>
              {canManage ? (
                <Button size="sm" onClick={() => setAssignTeacherOpen(true)}>Assign class teacher</Button>
              ) : null}
            </CardHeader>
            <CardContent className="p-0">
              {teachersQuery.isLoading ? (
                <LoadingCards count={2} />
              ) : teachersQuery.isError ? (
                <ErrorStateWithRetry onRetry={() => teachersQuery.refetch()} />
              ) : (teachersQuery.data ?? []).length === 0 ? (
                <EmptyState title="No class teacher assigned yet" />
              ) : (
                <DataTable columns={teacherColumns} rows={teachersQuery.data ?? []} getRowKey={(t) => t.id} emptyTitle="No assignments" />
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="subjects" className="mt-4">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0">
              <CardTitle className="text-base">Subject teacher assignments</CardTitle>
              {canManage ? (
                <Button size="sm" onClick={() => setAssignSubjectOpen(true)}>Assign subject teacher</Button>
              ) : null}
            </CardHeader>
            <CardContent className="p-0">
              {subjectTeachersQuery.isLoading ? (
                <LoadingCards count={2} />
              ) : subjectTeachersQuery.isError ? (
                <ErrorStateWithRetry onRetry={() => subjectTeachersQuery.refetch()} />
              ) : (subjectTeachersQuery.data ?? []).length === 0 ? (
                <EmptyState title="No subject teachers assigned yet" />
              ) : (
                <DataTable columns={subjectTeacherColumns} rows={subjectTeachersQuery.data ?? []} getRowKey={(s) => s.id} emptyTitle="No assignments" />
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      <Dialog open={assignTeacherOpen} onOpenChange={setAssignTeacherOpen}>
        <DialogContent>
          <DialogHeader><DialogTitle>Assign class teacher</DialogTitle></DialogHeader>
          <div className="space-y-4">
            <Field label="Staff member" required>
              <select
                className="h-9 w-full rounded-md border bg-background px-3 text-sm"
                value={teacherStaffId}
                onChange={(e) => setTeacherStaffId(e.target.value)}
              >
                <option value="">Select staff member…</option>
                {staffOptions.map((o) => (
                  <option key={o.value} value={o.value}>{o.label}</option>
                ))}
              </select>
            </Field>
            <label className="flex items-center gap-2 text-sm">
              <input type="checkbox" checked={teacherPrimary} onChange={(e) => setTeacherPrimary(e.target.checked)} />
              Primary class teacher
            </label>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setAssignTeacherOpen(false)}>Cancel</Button>
            <Button disabled={!teacherStaffId || assignTeacher.isPending} onClick={() => assignTeacher.mutate()}>
              {assignTeacher.isPending ? 'Assigning…' : 'Assign'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={assignSubjectOpen} onOpenChange={setAssignSubjectOpen}>
        <DialogContent>
          <DialogHeader><DialogTitle>Assign subject teacher</DialogTitle></DialogHeader>
          <div className="space-y-4">
            <Field label="Subject" required>
              <select
                className="h-9 w-full rounded-md border bg-background px-3 text-sm"
                value={subjectId}
                onChange={(e) => setSubjectId(e.target.value)}
              >
                <option value="">Select subject…</option>
                {(subjectsPickerQuery.data ?? []).map((s) => (
                  <option key={s.id} value={s.id}>{s.name}</option>
                ))}
              </select>
            </Field>
            <Field label="Staff member" required>
              <select
                className="h-9 w-full rounded-md border bg-background px-3 text-sm"
                value={subjectStaffId}
                onChange={(e) => setSubjectStaffId(e.target.value)}
              >
                <option value="">Select staff member…</option>
                {staffOptions.map((o) => (
                  <option key={o.value} value={o.value}>{o.label}</option>
                ))}
              </select>
            </Field>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setAssignSubjectOpen(false)}>Cancel</Button>
            <Button disabled={!subjectId || !subjectStaffId || assignSubjectTeacher.isPending} onClick={() => assignSubjectTeacher.mutate()}>
              {assignSubjectTeacher.isPending ? 'Assigning…' : 'Assign'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <ConfirmDialog
        open={Boolean(closeTarget)}
        onClose={() => setCloseTarget(null)}
        onConfirm={() => closeAssignment.mutate()}
        title="End this assignment?"
        description={`End ${closeTarget?.label ?? ''}'s assignment for this class${closeDate ? ` effective ${closeDate}` : ''}. Past assignments stay in the history.`}
        confirmLabel="End assignment"
        loading={closeAssignment.isPending}
      >
        <Field label="Effective end date" required>
          <Input type="date" value={closeDate} onChange={(e) => setCloseDate(e.target.value)} />
        </Field>
      </ConfirmDialog>
    </div>
  );
}
