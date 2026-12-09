import type { Metadata } from 'next';

import { ParentPortalLayout } from '@/components/layout/parent-portal-layout';

export const metadata: Metadata = {
  title: 'Parent portal — SchoolSuite',
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return <ParentPortalLayout>{children}</ParentPortalLayout>;
}
