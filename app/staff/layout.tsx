import type { Metadata } from 'next';

import { StaffPortalLayout } from '@/components/layout/staff-portal-layout';

export const metadata: Metadata = {
  title: 'Staff portal — SchoolSuite',
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return <StaffPortalLayout>{children}</StaffPortalLayout>;
}
