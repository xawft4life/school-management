'use client';

import { use } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import Link from 'next/link';
import { toast } from 'sonner';
import { ArrowLeft, Download, Trash2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { PageHeader } from '@/components/shared/page-header';
import { StatusBadge } from '@/components/shared/status-badge';
import { StudentAvatar } from '@/components/shared/student-avatar';
import { LoadingPage, ErrorStateWithRetry, EmptyState, LoadingRows } from '@/components/shared/states';
import { StatCard } from '@/components/dashboard/stat-card';
import { FileUpload } from '@/components/shared/file-upload';
import { CurrencyDisplay } from '@/components/shared/currency-display';
import { PermissionGate } from '@/components/shared/permission-gate';
import { useAuth } from '@/components/auth-provider';
import { studentsApi } from '@/lib/api';
import { qk } from '@/lib/query-keys';
import { formatDate, formatDateTime, titleCase } from '@/lib/format';

type TabKey = 'overview' | 'history' | 'attendance' | 'results' | 'finance' | 'guardians' | 'documents';

export default function StudentDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const queryClient = useQueryClient();
  const { hasPermission } = useAuth();

  const profile = useQuery({
    queryKey: qk.studentProfile(id),
    queryFn: () => studentsApi.profile(id),
  });

  const history = useQuery({
    queryKey: qk.studentHistory(id),
    queryFn: () => studentsApi.academicHistory(id),
  });
  const attendance = useQuery({ queryKey: qk.studentAttendance(id), queryFn: () => studentsApi.attendance(id) });
  const results = useQuery({ queryKey: qk.studentResults(id), queryFn: () => studentsApi.results(id) });
  const finance = useQuery({ queryKey: qk.studentFinance(id), queryFn: () => studentsApi.financialHistory(id) });
  const guardians = useQuery({ queryKey: qk.studentGuardians(id), queryFn: () => studentsApi.guardians(id) });
  const documents = useQuery({ queryKey: qk.studentDocuments(id), queryFn: () => studentsApi.documents(id) });

  if (profile.isLoading) return <LoadingPage />;
  if (profile.isError || !profile.data) {
    return <div className="py-10"><ErrorStateWithRetry onRetry={() => profile.refetch()} /></div>;
  }

  const { student, enrollments } = profile.data;
  const active = enrollments.find((e) => e.status === 'ACTIVE') ?? enrollments[0];
  const name = `${student.firstName} ${student.lastName}`;

  async function handleDownload(docId: string) {
    try {
      const res = await studentsApi.downloadDocument(docId);
      window.open(res.url, '_blank', 'noopener');
    } catch {
      toast.error('Could not start the download. Please try again.');
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <Button variant="ghost" size="sm" asChild className="mb-3 -ml-2">
          <Link href="/staff/students"><ArrowLeft className="mr-1.5 h-4 w-4" aria-hidden /> Students</Link>
        </Button>
        <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
          <div className="flex items-center gap-4">
            <StudentAvatar firstName={student.firstName} lastName={student.lastName} size="lg" />
            <div>
              <h1 className="text-2xl font-semibold">{name}</h1>
              <p className="text-sm text-muted-foreground">
                {student.regNo}
                {active ? ` · ${[active.classLevelName, active.classArm].filter(Boolean).join(' ') || 'Unplaced'}` : ' · No active enrollment'}
              </p>
            </div>
            <StatusBadge status={student.status} />
          </div>
        </div>
      </div>

      <Tabs defaultValue="overview">
        <TabsList className="flex-wrap">
          <TabsTrigger value="overview">Overview</TabsTrigger>
          <TabsTrigger value="history">Academic history</TabsTrigger>
          <TabsTrigger value="attendance">Attendance</TabsTrigger>
          <TabsTrigger value="results">Results</TabsTrigger>
          <TabsTrigger value="finance">Financial history</TabsTrigger>
          <TabsTrigger value="guardians">Guardians</TabsTrigger>
          <TabsTrigger value="documents">Documents</TabsTrigger>
        </TabsList>

        {/* Overview */}
        <TabsContent value="overview" className="space-y-4">
          <div className="grid gap-4 lg:grid-cols-2">
            <Card>
              <CardHeader><CardTitle className="text-base">Personal information</CardTitle></CardHeader>
              <CardContent className="grid grid-cols-2 gap-3 text-sm">
                <Detail label="Full name" value={name} />
                <Detail label="Registration number" value={student.regNo} />
                <Detail label="Gender" value={student.gender ? titleCase(student.gender) : '—'} />
                <Detail label="Date of birth" value={student.dateOfBirth ? formatDate(student.dateOfBirth) : '—'} />
                <Detail label="Admitted" value={student.admittedAt ? formatDate(student.admittedAt) : '—'} />
                <Detail label="Status" value={titleCase(student.status)} />
              </CardContent>
            </Card>
            <Card>
              <CardHeader><CardTitle className="text-base">Current enrollment</CardTitle></CardHeader>
              <CardContent className="grid grid-cols-2 gap-3 text-sm">
                <Detail label="Session" value={active?.sessionName ?? '—'} />
                <Detail label="Class level" value={active?.classLevelName ?? '—'} />
                <Detail label="Class arm" value={active?.classArm ?? 'Unplaced'} />
                <Detail label="Enrollment status" value={active ? titleCase(active.status) : '—'} />
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        {/* Academic history */}
        <TabsContent value="history" className="space-y-4">
          {!history.data ? (
            <LoadingRows rows={3} />
          ) : history.data.enrollments.length === 0 ? (
            <EmptyState title="No enrollments yet" description="This student has not been enrolled in any academic session." />
          ) : (
            <Card>
              <CardContent className="p-0">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b text-left text-xs text-muted-foreground">
                      <th className="px-4 py-2.5 font-medium">Session</th>
                      <th className="px-4 py-2.5 font-medium">Class level</th>
                      <th className="px-4 py-2.5 font-medium">Status</th>
                      <th className="px-4 py-2.5 font-medium">End reason</th>
                    </tr>
                  </thead>
                  <tbody>
                    {history.data.enrollments.map((e) => (
                      <tr key={e.enrollmentId} className="border-b last:border-0">
                        <td className="px-4 py-2.5">{e.sessionName}</td>
                        <td className="px-4 py-2.5">{e.classLevelName}</td>
                        <td className="px-4 py-2.5"><StatusBadge status={e.status} /></td>
                        <td className="px-4 py-2.5">{e.endReason ? titleCase(e.endReason) : '—'}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </CardContent>
            </Card>
          )}
        </TabsContent>

        {/* Attendance */}
        <TabsContent value="attendance" className="space-y-4">
          {attendance.isLoading ? (
            <LoadingRows rows={4} />
          ) : attendance.data ? (
            <>
              <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
                <StatCard label="Present" value={attendance.data.summary.PRESENT} tone="success" />
                <StatCard label="Absent" value={attendance.data.summary.ABSENT} tone="destructive" />
                <StatCard label="Late" value={attendance.data.summary.LATE} tone="warning" />
                <StatCard label="Excused" value={attendance.data.summary.EXCUSED} />
              </div>
              {attendance.data.entries.length === 0 ? (
                <EmptyState title="No attendance records" description="Attendance has not been recorded for this student yet." />
              ) : (
                <Card>
                  <CardContent className="p-0">
                    <table className="w-full text-sm">
                      <thead>
                        <tr className="border-b text-left text-xs text-muted-foreground">
                          <th className="px-4 py-2.5 font-medium">Date</th>
                          <th className="px-4 py-2.5 font-medium">Class</th>
                          <th className="px-4 py-2.5 font-medium">Status</th>
                          <th className="px-4 py-2.5 font-medium">Reason</th>
                        </tr>
                      </thead>
                      <tbody>
                        {attendance.data.entries.slice(0, 50).map((a) => (
                          <tr key={a.id} className="border-b last:border-0">
                            <td className="px-4 py-2.5">{formatDate(a.date)}</td>
                            <td className="px-4 py-2.5">{[a.classLevelName, a.arm].filter(Boolean).join(' ') || '—'}</td>
                            <td className="px-4 py-2.5"><StatusBadge status={a.status} /></td>
                            <td className="px-4 py-2.5">{a.reason ?? '—'}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </CardContent>
                </Card>
              )}
            </>
          ) : null}
        </TabsContent>

        {/* Results */}
        <TabsContent value="results" className="space-y-4">
          {results.isLoading ? (
            <LoadingRows rows={4} />
          ) : !results.data || results.data.length === 0 ? (
            <EmptyState title="No results available" description="Published results for this student will appear here." />
          ) : (
            <Card>
              <CardContent className="p-0">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b text-left text-xs text-muted-foreground">
                      <th className="px-4 py-2.5 font-medium">Session</th>
                      <th className="px-4 py-2.5 font-medium">Term</th>
                      <th className="px-4 py-2.5 font-medium">Subject</th>
                      <th className="px-4 py-2.5 text-right font-medium">Score</th>
                      <th className="px-4 py-2.5 font-medium">Grade</th>
                      <th className="px-4 py-2.5 font-medium">Remark</th>
                    </tr>
                  </thead>
                  <tbody>
                    {results.data.map((r) => (
                      <tr key={`${r.sheetId}-${r.subjectName}`} className="border-b last:border-0">
                        <td className="px-4 py-2.5">{r.sessionName}</td>
                        <td className="px-4 py-2.5">{r.termName}</td>
                        <td className="px-4 py-2.5">{r.subjectName}</td>
                        <td className="px-4 py-2.5 text-right tabular-nums">{r.total ?? '—'}</td>
                        <td className="px-4 py-2.5">{r.grade ?? '—'}</td>
                        <td className="px-4 py-2.5">{r.remark ?? '—'}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </CardContent>
            </Card>
          )}
        </TabsContent>

        {/* Financial history */}
        <TabsContent value="finance" className="space-y-4">
          <PermissionGate permission={['students.finances.read_all', 'students.finances.read_assigned_class']}>
            {finance.isLoading || !finance.data ? (
              <LoadingRows rows={4} />
            ) : (
              <>
                <div className="grid gap-4 sm:grid-cols-3">
                  <StatCard label="Total billed (all sessions)" value={<CurrencyDisplay kobo={finance.data.totals.chargedKobo} />} />
                  <StatCard label="Total paid" value={<CurrencyDisplay kobo={finance.data.totals.paidKobo} />} tone="success" />
                  <StatCard label="Outstanding balance" value={<CurrencyDisplay kobo={finance.data.totals.outstandingKobo} />} tone={finance.data.totals.outstandingKobo > 0 ? 'destructive' : 'default'} />
                </div>
                {finance.data.invoices.length === 0 ? (
                  <EmptyState title="No invoices" description="No invoices have been generated for this student." />
                ) : (
                  <Card>
                    <CardHeader><CardTitle className="text-base">Invoices across sessions</CardTitle></CardHeader>
                    <CardContent className="p-0">
                      <table className="w-full text-sm">
                        <thead>
                          <tr className="border-b text-left text-xs text-muted-foreground">
                            <th className="px-4 py-2.5 font-medium">Invoice</th>
                            <th className="px-4 py-2.5 font-medium">Session / term</th>
                            <th className="px-4 py-2.5 text-right font-medium">Charged</th>
                            <th className="px-4 py-2.5 text-right font-medium">Paid</th>
                            <th className="px-4 py-2.5 text-right font-medium">Balance</th>
                            <th className="px-4 py-2.5 font-medium">Status</th>
                          </tr>
                        </thead>
                        <tbody>
                          {finance.data.invoices.map((inv) => (
                            <tr key={inv.id} className="border-b last:border-0">
                              <td className="px-4 py-2.5"><Link href={`/staff/invoices/${inv.id}`} className="font-medium text-primary hover:underline">{inv.invoiceNo}</Link></td>
                              <td className="px-4 py-2.5">{[inv.sessionName, inv.termName].filter(Boolean).join(' · ')}</td>
                              <td className="px-4 py-2.5 text-right tabular-nums"><CurrencyDisplay kobo={inv.chargedKobo} /></td>
                              <td className="px-4 py-2.5 text-right tabular-nums"><CurrencyDisplay kobo={inv.allocatedKobo} /></td>
                              <td className="px-4 py-2.5 text-right tabular-nums"><CurrencyDisplay kobo={inv.balanceKobo ?? inv.chargedKobo - inv.allocatedKobo} /></td>
                              <td className="px-4 py-2.5"><StatusBadge status={inv.status} /></td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </CardContent>
                  </Card>
                )}
                {finance.data.payments.length > 0 ? (
                  <Card>
                    <CardHeader><CardTitle className="text-base">Payment history</CardTitle></CardHeader>
                    <CardContent className="p-0">
                      <table className="w-full text-sm">
                        <thead>
                          <tr className="border-b text-left text-xs text-muted-foreground">
                            <th className="px-4 py-2.5 font-medium">Date</th>
                            <th className="px-4 py-2.5 font-medium">Reference</th>
                            <th className="px-4 py-2.5 font-medium">Method</th>
                            <th className="px-4 py-2.5 text-right font-medium">Amount</th>
                            <th className="px-4 py-2.5 font-medium">Status</th>
                          </tr>
                        </thead>
                        <tbody>
                          {finance.data.payments.map((p) => (
                            <tr key={p.id} className="border-b last:border-0">
                              <td className="px-4 py-2.5">{p.paidAt ? formatDateTime(p.paidAt) : '—'}</td>
                              <td className="px-4 py-2.5">{p.reference}</td>
                              <td className="px-4 py-2.5">{titleCase(p.method)}</td>
                              <td className="px-4 py-2.5 text-right tabular-nums"><CurrencyDisplay kobo={p.amountKobo} /></td>
                              <td className="px-4 py-2.5"><StatusBadge status={p.status} /></td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </CardContent>
                  </Card>
                ) : null}
              </>
            )}
          </PermissionGate>
        </TabsContent>

        {/* Guardians */}
        <TabsContent value="guardians" className="space-y-4">
          {guardians.isLoading ? (
            <LoadingRows rows={3} />
          ) : !guardians.data || guardians.data.length === 0 ? (
            <EmptyState title="No guardians linked" description="Guardians linked to this student will appear here." />
          ) : (
            <div className="grid gap-4 md:grid-cols-2">
              {guardians.data.map((g) => (
                <Card key={g.parentId}>
                  <CardContent className="space-y-2 p-5 text-sm">
                    <div className="flex items-center justify-between">
                      <p className="font-medium">{`${g.firstName} ${g.lastName}`}</p>
                      {g.isPrimary ? <span className="rounded-full bg-primary/10 px-2 py-0.5 text-xs font-medium text-primary">Primary</span> : null}
                    </div>
                    <p className="text-muted-foreground">{titleCase(g.relationship ?? 'Guardian')}</p>
                    <p>{g.phone ?? '—'}</p>
                    <p className="break-all text-muted-foreground">{g.email ?? '—'}</p>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </TabsContent>

        {/* Documents */}
        <TabsContent value="documents" className="space-y-4">
          <PermissionGate permission="documents.manage">
            <Card>
              <CardHeader><CardTitle className="text-base">Upload document</CardTitle></CardHeader>
              <CardContent>
                <FileUpload
                  onFileSelected={(file) => {
                    if (!file) return;
                    const form = new FormData();
                    form.set('file', file);
                    form.set('title', file.name.replace(/\.[^.]+$/, ''));
                    studentsApi
                      .uploadDocument(id, form)
                      .then(() => {
                        toast.success('Document uploaded');
                        queryClient.invalidateQueries({ queryKey: qk.studentDocuments(id) });
                      })
                      .catch(() => toast.error('Upload failed. Please try again.'));
                  }}
                />
              </CardContent>
            </Card>
          </PermissionGate>

          {documents.isLoading ? (
            <LoadingRows rows={3} />
          ) : !documents.data || documents.data.length === 0 ? (
            <EmptyState title="No documents" description="Documents uploaded for this student will appear here." />
          ) : (
            <div className="divide-y rounded-lg border bg-card">
              {documents.data.map((d) => (
                <div key={d.id} className="flex items-center justify-between gap-3 px-4 py-3">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium">{d.title}</p>
                    <p className="text-xs text-muted-foreground">{titleCase(d.documentType)} · {formatDateTime(d.createdAt)}</p>
                  </div>
                  <div className="flex items-center gap-1">
                    <Button variant="ghost" size="icon" onClick={() => handleDownload(d.id)} aria-label={`Download ${d.title}`}>
                      <Download className="h-4 w-4" />
                    </Button>
                    <PermissionGate permission="documents.manage">
                      <Button
                        variant="ghost"
                        size="icon"
                        aria-label={`Delete ${d.title}`}
                        className="text-destructive"
                        onClick={async () => {
                          try {
                            await studentsApi.deleteDocument(d.id);
                            toast.success('Document deleted');
                            queryClient.invalidateQueries({ queryKey: qk.studentDocuments(id) });
                          } catch {
                            toast.error('Could not delete the document.');
                          }
                        }}
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </PermissionGate>
                  </div>
                </div>
              ))}
            </div>
          )}
        </TabsContent>
      </Tabs>
    </div>
  );
}

function Detail({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <p className="text-xs text-muted-foreground">{label}</p>
      <p className="mt-0.5 font-medium">{value}</p>
    </div>
  );
}
