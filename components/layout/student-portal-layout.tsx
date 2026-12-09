'use client';

import {
  Bell,
  Calendar,
  FileText,
  GraduationCap,
  LayoutDashboard,
  Table2,
  TrendingUp,
  User,
  BookOpen,
} from 'lucide-react';
import { AppShell, type NavSection } from '@/components/layout/app-shell';
import { PortalGuard } from '@/components/layout/portal-guard';

const sections: NavSection[] = [
  {
    label: 'Overview',
    items: [{ label: 'Dashboard', href: '/student/dashboard', icon: LayoutDashboard }],
  },
  {
    label: 'My academics',
    items: [
      { label: 'My profile', href: '/student/profile', icon: User },
      { label: 'Academics', href: '/student/academics', icon: BookOpen },
      { label: 'Results', href: '/student/results', icon: TrendingUp },
      { label: 'Attendance', href: '/student/attendance', icon: GraduationCap },
      { label: 'Timetable', href: '/student/timetable', icon: Table2 },
    ],
  },
  {
    label: 'More',
    items: [
      { label: 'Documents', href: '/student/documents', icon: FileText },
      { label: 'Notifications', href: '/student/notifications', icon: Bell },
      { label: 'Calendar', href: '/student/calendar', icon: Calendar },
    ],
  },
];

export function StudentPortalLayout({ children }: { children: React.ReactNode }) {
  return (
    <PortalGuard allow={['student']}>
      <AppShell navSections={sections} portalName="Student portal">
        {children}
      </AppShell>
    </PortalGuard>
  );
}
