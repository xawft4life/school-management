'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/components/auth-provider';
import { LoadingPage } from '@/components/shared/states';

/**
 * Guards a portal: redirects unauthenticated users to login and staff-only
 * visitors to their own portal home. Usability layer — the backend remains
 * the authority for every data access.
 */
export function PortalGuard({
  allow,
  children,
}: {
  /** role codes allowed in this portal */
  allow: Array<'staff' | 'parent' | 'student'>;
  children: React.ReactNode;
}) {
  const { me, isLoading, isStaff, isParent, isStudent, homePath } = useAuth();
  const router = useRouter();

  const allowed =
    (allow.includes('staff') && isStaff) ||
    (allow.includes('parent') && isParent) ||
    (allow.includes('student') && isStudent);

  useEffect(() => {
    if (isLoading) return;
    if (!me) {
      router.replace('/login');
      return;
    }
    if (!allowed) router.replace(homePath);
  }, [isLoading, me, allowed, homePath, router]);

  if (isLoading || !me || !allowed) return <LoadingPage />;

  return <>{children}</>;
}
