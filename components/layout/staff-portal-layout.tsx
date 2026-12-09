'use client';

import { useQuery } from '@tanstack/react-query';
import {
  BarChart3,
  Bell,
  Calendar,
  CalendarDays,
  ClipboardList,
  FileText,
  FolderOpen,
  GraduationCap,
  LayoutDashboard,
  Layers,
  ListChecks,
  MessageSquare,
  Receipt,
  Settings,
  Shield,
  TrendingUp,
  Users,
  UsersRound,
  Wallet,
  ClipboardCheck,
  School,
  Award,
} from 'lucide-react';
import { useAuth } from '@/components/auth-provider';
import { AppShell, type NavSection } from '@/components/layout/app-shell';
import { PortalGuard } from '@/components/layout/portal-guard';
import { academicsApi } from '@/lib/api/academics';

export function StaffPortalLayout({ children }: { children: React.ReactNode }) {
  const { hasPermission } = useAuth();

  const currentQuery = useQuery({
    queryKey: ['academic-sessions', 'current'],
    queryFn: () => academicsApi.listSessions(),
    staleTime: 5 * 60_000,
    select: (data) => data.find((s) => s.status === 'CURRENT') ?? null,
  });

  const session = currentQuery.data;
  const sessionTermLabel = session ? `${session.name}` : undefined;

  const sections: NavSection[] = [
    {
      label: 'Overview',
      items: [{ label: 'Dashboard', href: '/staff/dashboard', icon: LayoutDashboard }],
    },
    {
      label: 'People',
      items: [
        { label: 'Students', href: '/staff/students', icon: GraduationCap, permission: ['students.read', 'students.manage'] },
        { label: 'Parents', href: '/staff/parents', icon: Users, permission: ['users.read', 'students.read'] },
        { label: 'Staff directory', href: '/staff/staff-directory', icon: UsersRound, permission: ['staff.read', 'staff.manage'] },
      ],
    },
    {
      label: 'Academics',
      items: [
        { label: 'Sessions', href: '/staff/academic-sessions', icon: CalendarDays, permission: 'academics.manage' },
        { label: 'Terms', href: '/staff/terms', icon: CalendarDays, permission: 'academics.manage' },
        { label: 'Class levels', href: '/staff/class-levels', icon: Layers, permission: 'academics.manage' },
        { label: 'Classes', href: '/staff/classes', icon: School, permission: ['students.read', 'academics.manage', 'attendance.manage'] },
        { label: 'Departments', href: '/staff/departments', icon: FolderOpen, permission: 'academics.manage' },
        { label: 'Subjects', href: '/staff/subjects', icon: FileText, permission: 'academics.manage' },
        { label: 'Enrollments', href: '/staff/enrollments', icon: ListChecks, permission: 'enrollments.manage' },
        { label: 'Attendance', href: '/staff/attendance', icon: ClipboardCheck, permission: 'attendance.manage' },
        { label: 'Lesson notes', href: '/staff/lesson-notes', icon: ClipboardList, permission: ['results.entry', 'students.read', 'lesson_notes.manage'] },
        { label: 'Grading', href: '/staff/grading', icon: Award, permission: 'grading.manage' },
        { label: 'Results', href: '/staff/results', icon: TrendingUp, permission: ['results.entry', 'results.submit', 'results.approve'] },
        { label: 'Report cards', href: '/staff/reports', icon: BarChart3, permission: 'reports.read' },
        { label: 'Promotions', href: '/staff/promotions', icon: TrendingUp, permission: 'academics.manage' },
      ],
    },
    {
      label: 'Finance',
      items: [
        { label: 'Fee items', href: '/staff/fees/items', icon: Receipt, permission: 'fees.manage' },
        { label: 'Fee structures', href: '/staff/fees/structures', icon: Receipt, permission: 'fees.manage' },
        { label: 'Invoices', href: '/staff/invoices', icon: FileText, permission: ['invoices.generate', 'students.finances.read_all'] },
        { label: 'Payments', href: '/staff/payments', icon: Wallet, permission: ['payments.manage', 'students.finances.read_all'] },
        { label: 'Expenses', href: '/staff/expenses', icon: Wallet, permission: ['expenses.manage', 'expenses.approve'] },
      ],
    },
    {
      label: 'Communication',
      items: [
        { label: 'Communications', href: '/staff/communications', icon: MessageSquare, permission: 'communications.manage' },
        { label: 'Notifications', href: '/staff/notifications', icon: Bell },
        { label: 'Calendar', href: '/staff/calendar', icon: Calendar, permission: ['calendar.manage', 'communications.manage'] },
      ],
    },
    {
      label: 'Administration',
      items: [
        { label: 'Roles & permissions', href: '/staff/roles', icon: Shield, permission: 'roles.manage' },
        { label: 'Users', href: '/staff/users', icon: Users, permission: ['users.read', 'users.manage'] },
        { label: 'School settings', href: '/staff/school-settings', icon: Settings, permission: ['school_settings.manage', 'school_settings.payment_details.manage'] },
      ],
    },
  ];

  const visible = sections
    .map((s) => ({ ...s, items: s.items.filter((i) => !i.permission || hasPermission(i.permission)) }))
    .filter((s) => s.items.length > 0);

  return (
    <PortalGuard allow={['staff']}>
      <AppShell navSections={visible} portalName="Staff portal" sessionTermLabel={sessionTermLabel}>
        {children}
      </AppShell>
    </PortalGuard>
  );
}
