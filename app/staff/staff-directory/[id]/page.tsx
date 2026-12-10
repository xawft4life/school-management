'use client';

import { useQuery } from '@tanstack/react-query';
import Link from 'next/link';
import { use } from 'react';
import { ArrowLeft } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Badge } from '@/components/ui/badge';
import { PageHeader } from '@/components/shared/page-header';
import { StatusBadge } from '@/components/shared/status-badge';
import { LoadingPage, ErrorStateWithRetry, EmptyState, LoadingRows } from '@/components/shared/states';
import { PermissionGate } from '@/components/shared/permission-gate';
import { staffApi } from '@/lib/api/resources';
import { qk } from '@/lib/query-keys';
import { formatDate, initials, titleCase } from '@/lib/format';

export default function StaffDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);

  const profileQuery = useQuery({
    queryKey: qk.staffMember(id),
    queryFn: () => staffApi.profile(id),
  });

  if (profileQuery.isLoading) return <LoadingPage />;
  if (profileQuery.isError || !profileQuery.data) {
    return <div className="py-10"><ErrorStateWithRetry onRetry={() => profileQuery.refetch()} /></div>;
  }

  const s = profileQuery.data;

  return (
    <div className="space-y-6">
      <div>
        <Button variant="ghost" size="sm" asChild className="mb-3 -ml-2">
          <Link href="/staff/staff-directory"><ArrowLeft className="mr-1.5 h-4 w-4" aria-hidden /> Staff directory</Link>
        </Button>
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-3">
            <span className="flex h-12 w-12 items-center justify-center rounded-full bg-primary/10 text-sm font-semibold text-primary">
              {initials(s.firstName, s.lastName)}
            </span>
            <div>
              <PageHeader
                title={`${s.firstName} ${s.lastName}`}
                description={[s.staffNo, s.designation ? titleCase(s.designation) : null, s.departmentName]
                  .filter(Boolean)
                  .join(' · ')}
              />
            </div>
          </div>
          {s.status ? <StatusBadge status={s.status} /> : null}
        </div>
      </div>

      <Tabs defaultValue="overview">
        <TabsList>
          <TabsTrigger value="overview">Overview</TabsTrigger>
          <TabsTrigger value="employment">Employment</TabsTrigger>
          <TabsTrigger value="assignments">Assignments</TabsTrigger>
          <PermissionGate permission="roles.manage">
            <TabsTrigger value="roles">Roles</TabsTrigger>
          </PermissionGate>
        </TabsList>

        <TabsContent value="overview" className="space-y-4">
          <Card>
            <CardHeader><CardTitle className="text-base">Personal information</CardTitle></CardHeader>
            <CardContent className="grid gap-4 text-sm sm:grid-cols-2">
              <Detail label="Full name" value={`${s.firstName} ${s.lastName}`} />
              <Detail label="Staff number" value={s.staffNo ?? '—'} />
              <Detail label="Phone" value={s.phone ?? '—'} />
              <Detail label="Email" value={s.email ?? '—'} />
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="employment" className="space-y-4">
          <Card>
            <CardHeader><CardTitle className="text-base">Employment information</CardTitle></CardHeader>
            <CardContent className="grid gap-4 text-sm sm:grid-cols-2">
              <Detail label="Staff type" value={s.type ? titleCase(s.type) : '—'} />
              <Detail label="Designation" value={s.designation ? titleCase(s.designation) : '—'} />
              <Detail label="Job title" value={s.jobTitle ?? '—'} />
              <Detail label="Department" value={s.departmentName ?? '—'} />
              <Detail label="Date joined" value={formatDate(s.dateJoined)} />
              <Detail label="Account" value={s.userId ? 'Linked login account' : 'No login account'} />
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="assignments" className="space-y-4">
          {profileQuery.data.classAssignments?.length || profileQuery.data.subjectAssignments?.length ? (
            <div className="grid gap-4 lg:grid-cols-2">
              <Card>
                <CardHeader><CardTitle className="text-base">Class teacher assignments</CardTitle></CardHeader>
                <CardContent className="p-0">
                  {profileQuery.data.classAssignments.length === 0 ? (
                    <EmptyState title="None" description="No class teacher assignments recorded." />
                  ) : (
                    <ul className="divide-y">
                      {profileQuery.data.classAssignments.map((a) => (
                        <li key={a.id} className="flex items-center justify-between px-4 py-2.5 text-sm">
                          <div>
                            <p className="font-medium">
                              {a.className ?? 'Class'}
                              {a.arm ? ` ${a.arm}` : ''}
                            </p>
                            <p className="text-xs text-muted-foreground">
                              {formatDate(a.startDate)} – {a.endDate ? formatDate(a.endDate) : 'Present'}
                            </p>
                          </div>
                          {a.isPrimary ? <Badge variant="secondary">Primary</Badge> : <Badge variant="outline">Assistant</Badge>}
                        </li>
                      ))}
                    </ul>
                  )}
                </CardContent>
              </Card>

              <Card>
                <CardHeader><CardTitle className="text-base">Subject teaching assignments</CardTitle></CardHeader>
                <CardContent className="p-0">
                  {profileQuery.data.subjectAssignments.length === 0 ? (
                    <EmptyState title="None" description="No subject assignments recorded." />
                  ) : (
                    <ul className="divide-y">
                      {profileQuery.data.subjectAssignments.map((a) => (
                        <li key={a.id} className="flex items-center justify-between px-4 py-2.5 text-sm">
                          <div>
                            <p className="font-medium">{a.className ?? 'Class'}{a.arm ? ` ${a.arm}` : ''}</p>
                            <p className="text-xs text-muted-foreground">
                              {formatDate(a.startDate)} – {a.endDate ? formatDate(a.endDate) : 'Present'}
                            </p>
                          </div>
                        </li>
                      ))}
                    </ul>
                  )}
                </CardContent>
              </Card>
            </div>
          ) : (
            <LoadingRows rows={2} />
          )}
        </TabsContent>

        <PermissionGate permission="roles.manage">
          <TabsContent value="roles" className="space-y-4">
            {s.userId ? (
              <Card>
                <CardHeader><CardTitle className="text-base">Application roles</CardTitle></CardHeader>
                <CardContent className="text-sm text-muted-foreground">
                  Role assignment for this staff member's login is managed in the Users module.
                </CardContent>
              </Card>
            ) : (
              <EmptyState title="No login account" description="This staff member does not have a login, so no application roles apply." />
            )}
          </TabsContent>
        </PermissionGate>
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
