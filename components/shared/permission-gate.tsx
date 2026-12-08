'use client';

import { useAuth } from '@/components/auth-provider';
import { cn } from '@/lib/utils';

interface PermissionGateProps {
  permission: string | string[];
  requireAll?: boolean;
  children: React.ReactNode;
  fallback?: React.ReactNode;
  /** When true, renders children disabled instead of hidden. */
  disableInstead?: boolean;
  className?: string;
}

/**
 * Usability-layer gate only — the backend remains the authority.
 * Hides (or disables) children when the current user lacks permission.
 */
export function PermissionGate({
  permission,
  requireAll,
  children,
  fallback = null,
  disableInstead = false,
  className,
}: PermissionGateProps) {
  const { hasPermission } = useAuth();
  const allowed = hasPermission(permission, { requireAll });

  if (allowed) return <>{children}</>;
  if (disableInstead) {
    return (
      <div className={cn('pointer-events-none select-none opacity-50', className)} aria-disabled="true">
        {children}
      </div>
    );
  }
  return <>{fallback}</>;
}
