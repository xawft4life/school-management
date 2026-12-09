'use client';

import { useQuery } from '@tanstack/react-query';
import {
  Bell,
  Calendar,
  FileText,
  GraduationCap,
  LayoutDashboard,
  MessageSquare,
  Receipt,
  TrendingUp,
  User,
  Wallet,
} from 'lucide-react';
import { AppShell, type NavSection } from '@/components/layout/app-shell';
import { PortalGuard } from '@/components/layout/portal-guard';
import { ChildSwitcher } from '@/components/layout/child-switcher';
import { SelectedChildProvider } from '@/components/layout/selected-child';

export function ParentPortalLayout({ children }: { children: React.ReactNode }) {
  const sections: NavSection[] = [
    {
      label: 'Overview',
      items: [{ label: 'Dashboard', href: '/parent/dashboard', icon: LayoutDashboard }],
    },
    {
      label: 'My children',
      items: [
        { label: 'Children', href: '/parent/children', icon: GraduationCap },
        { label: 'Attendance', href: '/parent/attendance', icon: TrendingUp },
        { label: 'Results', href: '/parent/results', icon: TrendingUp },
        { label: 'Documents', href: '/parent/documents', icon: FileText },
      ],
    },
    {
      label: 'School fees',
      items: [
        { label: 'Fees', href: '/parent/fees', icon: Receipt },
        { label: 'Invoices', href: '/parent/invoices', icon: FileText },
        { label: 'Payments', href: '/parent/payments', icon: Wallet },
      ],
    },
    {
      label: 'School life',
      items: [
        { label: 'Communications', href: '/parent/communications', icon: MessageSquare },
        { label: 'Notifications', href: '/parent/notifications', icon: Bell },
        { label: 'Calendar', href: '/parent/calendar', icon: Calendar },
        { label: 'My profile', href: '/parent/profile', icon: User },
      ],
    },
  ];

  return (
    <PortalGuard allow={['parent']}>
      <SelectedChildProvider>
        <AppShell navSections={sections} portalName="Parent portal" topbarExtra={<ChildSwitcher />}>
          {children}
        </AppShell>
      </SelectedChildProvider>
    </PortalGuard>
  );
}
