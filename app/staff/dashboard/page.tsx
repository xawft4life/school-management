'use client';

import { useQuery } from '@tanstack/react-query';
import { useRouter } from 'next/navigation';
import {
  ClipboardCheck,
  ClipboardList,
  GraduationCap,
  Receipt,
  TrendingUp,
  Users,
  Wallet,
  FileText,
} from 'lucide-react';
import { useAuth } from '@/components/auth-provider';
import { PageHeader } from '@/components/shared/page-header';
import { StatCard } from '@/components/dashboard/stat-card';
import { LoadingPage, ErrorStateWithRetry } from '@/components/shared/states';
import { dashboardsApi } from '@/lib/api';
import { qk } from '@/lib/query-keys';
import { greeting } from '@/lib/format';

function useDashboard(role: string | undefined, enabled: boolean) {
  return useQuery({
    queryKey: qk.dashboard(role ?? 'none'),
    queryFn: () => dashboardsApi.get(role!),
    enabled: Boolean(role) && enabled,
    staleTime: 60_000,
  });
}

interface PrincipalData {
  session: { id: string; name: string } | null;
  term: { id: string; name: string; number?: number } | null;
  counts: { students: number; staff: number; activeEnrollments: number };
  unreadNotifications: number;
}

export default function StaffDashboardPage() {
  const { me, user, hasPermission } = useAuth();
  const router = useRouter();

  const role =
    me?.roles
      .filter((r) => !['PARENT', 'STUDENT'].includes(r.code))
      .sort((a, b) => b.rank - a.rank)[0]?.code ?? 'STAFF';

  const isPrincipalLevel = ['SUPER_ADMIN', 'ADMIN', 'PRINCIPAL'].includes(role);
  const isBursar = role === 'BURSAR';
  const isTeacher = ['TEACHER', 'CLASS_TEACHER'].includes(role);

  const dashQuery = useDashboard(role, true);
  const dash = dashQuery.data as Record<string, unknown> | undefined;

  if (dashQuery.isLoading) return <LoadingPage />;

  if (dashQuery.isError) {
    return (
      <div className="py-10">
        <ErrorStateWithRetry onRetry={() => dashQuery.refetch()} />
      </div>
    );
  }

  const principal = isPrincipalLevel ? (dash as unknown as PrincipalData | undefined) : undefined;
  const bursar = isBursar
    ? (dash as unknown as { term: { id: string; name: string } | null; invoices: { unpaid: number; partPaid: number; paid: number; byStatus: Array<{ status: string; count: number }> } | undefined })
    : undefined;
  const teacher = isTeacher
    ? (dash as unknown as { session: { id: string; name: string } | null; assignedClasses: Array<{ assignmentId: string; classId: string; isPrimary: boolean }> } | undefined)
    : undefined;

  const quickActions = [
    ...(hasPermission('students.read') ? [{ label: 'Students', href: '/staff/students', icon: GraduationCap }] : []),
    ...(hasPermission('attendance.manage') ? [{ label: 'Attendance', href: '/staff/attendance', icon: ClipboardCheck }] : []),
    ...(hasPermission('results.entry') ? [{ label: 'Results', href: '/staff/results', icon: TrendingUp }] : []),
    ...(hasPermission('payments.manage') ? [{ label: 'Record payment', href: '/staff/payments/new', icon: Wallet }] : []),
    ...(hasPermission('invoices.generate') ? [{ label: 'Invoices', href: '/staff/invoices', icon: FileText }] : []),
    ...(hasPermission('academics.manage') ? [{ label: 'Lesson notes', href: '/staff/lesson-notes', icon: ClipboardList }] : []),
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title={`${greeting()}, ${user?.email?.split('@')[0] ?? 'welcome'}`}
        description={
          principal?.session
            ? `${principal.session.name}${principal.term ? ` · ${principal.term.name}` : ''} — ${new Date().toLocaleDateString('en-NG', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}`
            : 'Your school overview.'
        }
      />

      {/* Principal-level */}
      {principal ? (
        <>
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <StatCard label="Active students" value={principal.counts.students} icon={GraduationCap} loading={dashQuery.isLoading} />
            <StatCard label="Active staff" value={principal.counts.staff} icon={Users} loading={dashQuery.isLoading} />
            <StatCard label="Active enrollments" value={principal.counts.activeEnrollments} icon={ClipboardCheck} loading={dashQuery.isLoading} hint={principal.term ? principal.term.name : undefined} />
            <StatCard label="Unread notifications" value={principal.unreadNotifications} icon={FileText} loading={dashQuery.isLoading} />
          </div>
        </>
      ) : null}

      {/* Bursar */}
      {bursar ? (
        <>
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <StatCard label="Unpaid invoices" value={bursar.invoices.unpaid} icon={Receipt} tone="destructive" loading={dashQuery.isLoading} hint={bursar.term?.name} />
            <StatCard label="Part-paid invoices" value={bursar.invoices.partPaid} icon={Receipt} tone="warning" loading={dashQuery.isLoading} />
            <StatCard label="Paid invoices" value={bursar.invoices.paid} icon={Receipt} tone="success" loading={dashQuery.isLoading} />
            <StatCard
              label="Total invoices this term"
              value={bursar.invoices.byStatus.reduce((sum, s) => sum + s.count, 0)}
              icon={FileText}
              loading={dashQuery.isLoading}
            />
          </div>
        </>
      ) : null}

      {/* Teacher */}
      {teacher ? (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <StatCard label="Assigned classes" value={teacher.assignedClasses.length} icon={Users} loading={dashQuery.isLoading} hint={teacher.session?.name} />
          <StatCard label="Primary class teacher of" value={teacher.assignedClasses.filter((c) => c.isPrimary).length} icon={GraduationCap} loading={dashQuery.isLoading} />
        </div>
      ) : null}

      {/* Other staff (generic, only what's real) */}
      {!principal && !bursar && !teacher ? (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <StatCard label="Unread notifications" value={(dash as { unreadNotifications?: number } | undefined)?.unreadNotifications ?? 0} icon={FileText} loading={dashQuery.isLoading} />
          <StatCard label="Staff record" value={(dash as { isStaff?: boolean } | undefined)?.isStaff ? 'Linked' : 'Not linked'} icon={Users} loading={dashQuery.isLoading} />
        </div>
      ) : null}

      {/* Quick actions */}
      {quickActions.length > 0 ? (
        <section className="space-y-2">
          <h2 className="text-base font-semibold">Quick actions</h2>
          <div className="grid gap-3 sm:grid-cols-3 lg:grid-cols-6">
            {quickActions.map((a) => (
              <button
                key={a.href}
                onClick={() => router.push(a.href)}
                className="flex flex-col items-center gap-2 rounded-lg border bg-card p-4 text-sm font-medium transition-colors hover:bg-muted/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                <a.icon className="h-5 w-5 text-primary" aria-hidden />
                {a.label}
              </button>
            ))}
          </div>
        </section>
      ) : null}
    </div>
  );
}
