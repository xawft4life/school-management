'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import Link from 'next/link';
import { use, useState } from 'react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import {
  Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle,
} from '@/components/ui/dialog';
import { PageHeader } from '@/components/shared/page-header';
import { Field } from '@/components/shared/field';
import { DataTable, type Column } from '@/components/shared/data-table';
import { ConfirmDialog } from '@/components/shared/confirm-dialog';
import { ErrorStateWithRetry, EmptyState, LoadingCards } from '@/components/shared/states';
import { StatusBadge } from '@/components/shared/status-badge';
import { useAuth } from '@/components/auth-provider';
import { academicsApi, enrollmentsApi, type EnrollmentClassHistoryRow, type EnrollmentRow } from '@/lib/api/academics';
import { ApiClientError } from '@/lib/api/client';
import { qk } from '@/lib/query-keys';

interface HistoryRow extends EnrollmentClassHistoryRow {
  fromArm?: string | null;
}

export default function EnrollmentDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const { hasPermission } = useAuth();
  const queryClient = useQueryClient();
  const canManage = hasPermission('students.manage');

  const [placeOpen, setPlaceOpen] = useState(false);
  const [moveOpen, setMoveOpen] = useState(false);
  const [targetClassId, setTargetClassId] = useState('');
  const [moveReason, setMoveReason] = useState('');
  const [withdrawOpen, setWithdrawOpen] = useState(false);
  const [completeOpen, setCompleteOpen] = useState(false);
  const [endReason, setEndReason] = useState<string>('WITHDRAWN');
  const [completeReason, setCompleteReason] = useState<string>('PROMOTED');
  const [endDate, setEndDate] = useState('');

  const enrollmentQuery = useQuery({ queryKey: qk.enrollment(id), queryFn: () => enrollmentsApi.get(id) });
  const historyQuery = useQuery({ queryKey: ['enrollment', id, 'class-history'], queryFn: () => enrollmentsApi.classHistory(id) });
  const subjectsQuery = useQuery({ queryKey: ['enrollment', id, 'subjects'], queryFn: () => enrollmentsApi.subjects(id) });
  const classesQuery = useQuery({
    queryKey: qk.classes({ sessionId: enrollmentQuery.data?.sessionId }),
    queryFn: () => academicsApi.listClasses({ sessionId: enrollmentQuery.data?.sessionId }),
    enabled: Boolean(enrollmentQuery.data?.sessionId),
  });

  const invalidate = () => {
    queryClient.invalidateQueries({ queryKey: ['enrollment', id] });
    queryClient.invalidateQueries({ queryKey: ['enrollments'] });
    queryClient.invalidateQueries({ queryKey: ['classes'] });
    queryClient.invalidateQueries({ queryKey: ['students'] });
  };

  const classLabel = (c: { levelName?: string | null; arm: string }) => `${c.levelName ?? ''} ${c.arm}`.trim();

  const placeMutation = useMutation({
    mutationFn: () => enrollmentsApi.place(id, targetClassId),
    onSuccess: () => {
      toast.success('Student placed into class');
      setPlaceOpen(false);
      setTargetClassId('');
      invalidate();
    },
    onError: (e) => toast.error(e instanceof ApiClientError ? e.message : 'Could not place the student.'),
  });

  const moveMutation = useMutation({
    mutationFn: () => enrollmentsApi.changeClass(id, { toClassId: targetClassId, reason: moveReason || undefined }),
    onSuccess: () => {
      toast.success('Student moved to the new class');
      setMoveOpen(false);
      setTargetClassId('');
      setMoveReason('');
      invalidate();
    },
    onError: (e) => toast.error(e instanceof ApiClientError ? e.message : 'Could not move the student.'),
  });

  const withdrawMutation = useMutation({
    mutationFn: () => enrollmentsApi.withdraw(id, { endReason: endReason as 'WITHDRAWN' | 'TRANSFERRED', endedAt: endDate || undefined }),
    onSuccess: () => {
      toast.success('Enrollment withdrawn');
      setWithdrawOpen(false);
      invalidate();
    },
    onError: (e) => toast.error(e instanceof ApiClientError ? e.message : 'Could not withdraw the enrollment.'),
  });

  const completeMutation = useMutation({
    mutationFn: () => enrollmentsApi.complete(id, { endReason: completeReason as 'GRADUATED' | 'PROMOTED' | 'REPEATED', endedAt: endDate || undefined }),
    onSuccess: () => {
      toast.success('Enrollment completed');
      setCompleteOpen(false);
      invalidate();
    },
    onError: (e) => toast.error(e instanceof ApiClientError ? e.message : 'Could not complete the enrollment.'),
  });

  if (enrollmentQuery.isLoading) return <LoadingCards count={3} />;
  if (enrollmentQuery.isError || !enrollmentQuery.data) return <ErrorStateWithRetry onRetry={() => enrollmentQuery.refetch()} />;

  const e = enrollmentQuery.data as EnrollmentRow;
  const studentName = [e.firstName, e.lastName].filter(Boolean).join(' ') || 'Student';
  const otherClasses = (classesQuery.data ?? []).filter((c) => c.id !== e.classId);
  const canPlace = canManage && e.status === 'PENDING_PLACEMENT' && !e.classId;
  const canMove = canManage && e.status === 'ACTIVE' && Boolean(e.classId);

  const historyColumns: Column<HistoryRow>[] = [
    { key: 'from', header: 'From', render: (h) => (h.fromClassId ? (h.fromArm ?? h.fromClassId) : 'Initial placement') },
    { key: 'to', header: 'To', render: (h) => h.toClassArm ?? h.toClassId ?? '—' },
    { key: 'reason', header: 'Reason', render: (h) => h.reason ?? '—' },
    { key: 'changedAt', header: 'Date', render: (h) => (h.changedAt ? new Date(h.changedAt).toLocaleDateString() : '—') },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title={studentName}
        description={`${e.sessionName ?? 'Session'} · ${e.classLevelName ?? 'No class level'}${e.classArm ? ` ${e.classArm}` : ''}`}
        actions={
          <div className="flex items-center gap-2">
            <StatusBadge status={e.status} />
            {canPlace ? (
              <Button size="sm" onClick={() => { setTargetClassId(''); setPlaceOpen(true); }}>Place into class</Button>
            ) : null}
            {canMove ? (
              <>
                <Button size="sm" variant="outline" onClick={() => { setTargetClassId(''); setMoveReason(''); setMoveOpen(true); }}>Move class</Button>
                <Button size="sm" variant="outline" onClick={() => { setEndReason('WITHDRAWN'); setEndDate(''); setWithdrawOpen(true); }}>Withdraw</Button>
                <Button size="sm" variant="outline" onClick={() => { setCompleteReason('PROMOTED'); setEndDate(''); setCompleteOpen(true); }}>Complete</Button>
              </>
            ) : null}
          </div>
        }
      />

      <div className="flex flex-wrap gap-3">
        <Link href={`/staff/students/${e.studentId}`} className="text-sm text-primary hover:underline">
          View student profile
        </Link>
        {e.regNo ? <span className="text-sm text-muted-foreground">Reg. no. {e.regNo}</span> : null}
      </div>

      <Tabs defaultValue="overview">
        <TabsList>
          <TabsTrigger value="overview">Overview</TabsTrigger>
          <TabsTrigger value="subjects">Subjects</TabsTrigger>
          <TabsTrigger value="history">Class movement</TabsTrigger>
        </TabsList>

        <TabsContent value="overview" className="mt-4">
          <Card>
            <CardHeader><CardTitle className="text-base">Enrollment details</CardTitle></CardHeader>
            <CardContent className="grid gap-4 sm:grid-cols-2">
              <div>
                <p className="text-xs text-muted-foreground">Academic session</p>
                <p className="text-sm font-medium">{e.sessionName ?? '—'}</p>
              </div>
              <div>
                <p className="text-xs text-muted-foreground">Class level</p>
                <p className="text-sm font-medium">{e.classLevelName ?? '—'}</p>
              </div>
              <div>
                <p className="text-xs text-muted-foreground">Class arm</p>
                <p className="text-sm font-medium">{e.classArm ? `${e.classLevelName ?? ''} ${e.classArm}`.trim() : 'Not placed yet'}</p>
              </div>
              <div>
                <p className="text-xs text-muted-foreground">Status</p>
                <p className="text-sm font-medium">{e.status.replace(/_/g, ' ').toLowerCase()}</p>
              </div>
              <div>
                <p className="text-xs text-muted-foreground">Started</p>
                <p className="text-sm font-medium">{e.startedAt ? new Date(e.startedAt).toLocaleDateString() : '—'}</p>
              </div>
              <div>
                <p className="text-xs text-muted-foreground">Ended</p>
                <p className="text-sm font-medium">
                  {e.endedAt ? `${new Date(e.endedAt).toLocaleDateString()}${e.endReason ? ` (${e.endReason.toLowerCase()})` : ''}` : '—'}
                </p>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="subjects" className="mt-4">
          <Card>
            <CardHeader><CardTitle className="text-base">Registered subjects</CardTitle></CardHeader>
            <CardContent>
              {subjectsQuery.isLoading ? (
                <LoadingCards count={1} />
              ) : (subjectsQuery.data ?? []).length === 0 ? (
                <EmptyState title="No registered subjects" description="Subjects can be registered for this enrollment from the class level configuration." />
              ) : (
                <ul className="flex flex-wrap gap-2">
                  {(subjectsQuery.data ?? []).map((s) => (
                    <li key={s.id} className="rounded-md border px-2.5 py-1 text-sm">{s.subjectName ?? s.subjectId}</li>
                  ))}
                </ul>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="history" className="mt-4">
          <Card>
            <CardHeader><CardTitle className="text-base">Class movement history</CardTitle></CardHeader>
            <CardContent className="p-0">
              {historyQuery.isLoading ? (
                <LoadingCards count={1} />
              ) : historyQuery.isError ? (
                <ErrorStateWithRetry onRetry={() => historyQuery.refetch()} />
              ) : (historyQuery.data ?? []).length === 0 ? (
                <EmptyState title="No class movements" description="This student has not changed class arms within this enrollment." />
              ) : (
                <DataTable columns={historyColumns} rows={historyQuery.data as HistoryRow[]} getRowKey={(h) => h.id} emptyTitle="No movements" />
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      <Dialog open={placeOpen || moveOpen} onOpenChange={(o) => { if (!o) { setPlaceOpen(false); setMoveOpen(false); } }}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{placeOpen ? 'Place student into a class' : 'Move student to another class'}</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            {moveOpen ? (
              <div className="rounded-md bg-muted/50 p-3 text-sm">
                <p>Current class: <span className="font-medium">{e.classArm ? `${e.classLevelName ?? ''} ${e.classArm}`.trim() : '—'}</span></p>
                <p className="mt-1 text-muted-foreground">
                  Moving a student between class arms does not create a new enrollment. The enrollment stays in the same session and level.
                </p>
              </div>
            ) : null}
            <Field label="Destination class" required>
              <select
                className="h-9 w-full rounded-md border bg-background px-3 text-sm"
                value={targetClassId}
                onChange={(ev) => setTargetClassId(ev.target.value)}
              >
                <option value="">Select class…</option>
                {otherClasses.map((c) => (
                  <option key={c.id} value={c.id}>{classLabel(c)} ({c.sessionName})</option>
                ))}
              </select>
            </Field>
            {moveOpen ? (
              <Field label="Reason" hint="Optional, up to 500 characters">
                <Input value={moveReason} maxLength={500} onChange={(ev) => setMoveReason(ev.target.value)} placeholder="Why is this student moving?" />
              </Field>
            ) : null}
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => { setPlaceOpen(false); setMoveOpen(false); }}>Cancel</Button>
            <Button
              disabled={!targetClassId || placeMutation.isPending || moveMutation.isPending}
              onClick={() => (placeOpen ? placeMutation.mutate() : moveMutation.mutate())}
            >
              {placeMutation.isPending || moveMutation.isPending ? 'Saving…' : placeOpen ? 'Place student' : 'Move student'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <ConfirmDialog
        open={withdrawOpen}
        onClose={() => setWithdrawOpen(false)}
        onConfirm={() => withdrawMutation.mutate()}
        title="Withdraw this enrollment?"
        description="The enrollment will be marked as ended. This does not delete any records; the student's history remains intact."
        confirmLabel="Withdraw"
        destructive
        loading={withdrawMutation.isPending}
      >
        <div className="space-y-3">
          <Field label="Reason" required>
            <select
              className="h-9 w-full rounded-md border bg-background px-3 text-sm"
              value={endReason}
              onChange={(ev) => setEndReason(ev.target.value)}
            >
              <option value="WITHDRAWN">Withdrawn</option>
              <option value="TRANSFERRED">Transferred</option>
            </select>
          </Field>
          <Field label="End date" hint="Optional; defaults to today if left empty">
            <Input type="date" value={endDate} onChange={(ev) => setEndDate(ev.target.value)} />
          </Field>
        </div>
      </ConfirmDialog>

      <ConfirmDialog
        open={completeOpen}
        onClose={() => setCompleteOpen(false)}
        onConfirm={() => completeMutation.mutate()}
        title="Complete this enrollment?"
        description="The enrollment will be marked as ended with the selected outcome. This does not delete any records."
        confirmLabel="Complete"
        loading={completeMutation.isPending}
      >
        <div className="space-y-3">
          <Field label="Outcome" required>
            <select
              className="h-9 w-full rounded-md border bg-background px-3 text-sm"
              value={completeReason}
              onChange={(ev) => setCompleteReason(ev.target.value)}
            >
              <option value="PROMOTED">Promoted</option>
              <option value="GRADUATED">Graduated</option>
              <option value="REPEATED">Repeated</option>
            </select>
          </Field>
          <Field label="End date" hint="Optional; defaults to today if left empty">
            <Input type="date" value={endDate} onChange={(ev) => setEndDate(ev.target.value)} />
          </Field>
        </div>
      </ConfirmDialog>
    </div>
  );
}
