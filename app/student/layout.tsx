import type { Metadata } from 'next';

import { StudentPortalLayout } from '@/components/layout/student-portal-layout';

export const metadata: Metadata = {
  title: 'Student portal — SchoolSuite',
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return <StudentPortalLayout>{children}</StudentPortalLayout>;
}
