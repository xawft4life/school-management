'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useRouter } from 'next/navigation';
import { createContext, useCallback, useContext, useMemo } from 'react';

import { authApi } from '@/lib/api';
import type { LoginResponse, MeResponse } from '@/lib/api/types';
import { qk } from '@/lib/query-keys';

interface AuthContextValue {
  me?: MeResponse;
  isLoading: boolean;
  user: MeResponse['user'] | null;
  roles: MeResponse['roles'];
  permissions: string[];
  hasPermission: (code: string | string[], opts?: { requireAll?: boolean }) => boolean;
  hasRole: (...codes: string[]) => boolean;
  isStaff: boolean;
  isParent: boolean;
  isStudent: boolean;
  homePath: string;
  login: (identifier: string, password: string) => Promise<LoginResponse['user']>;
  logout: () => Promise<void>;
  refresh: () => Promise<void>;
  switchRole: (roleId: string) => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

function portalHome(me: MeResponse): string {
  const codes = me.roles.map((r) => r.code);
  if (codes.some((c) => ['SUPER_ADMIN', 'ADMIN', 'PRINCIPAL', 'VICE_PRINCIPAL', 'BURSAR', 'REGISTRAR', 'EXAM_OFFICER', 'TEACHER', 'CLASS_TEACHER', 'STAFF'].includes(c))) {
    return '/staff/dashboard';
  }
  if (codes.includes('PARENT')) return '/parent/dashboard';
  if (codes.includes('STUDENT')) return '/student/dashboard';
  return '/staff/dashboard';
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const queryClient = useQueryClient();

  const { data, isLoading } = useQuery({
    queryKey: qk.auth,
    queryFn: async () => {
      try {
        return await authApi.me();
      } catch {
        return null;
      }
    },
    staleTime: 5 * 60_000,
    retry: false,
  });

  const login = useCallback(
    async (identifier: string, password: string) => {
      const result = await authApi.login(identifier, password);
      await queryClient.invalidateQueries({ queryKey: qk.auth });
      return result.user;
    },
    [queryClient],
  );

  const logout = useCallback(async () => {
    try {
      await authApi.logout();
    } finally {
      queryClient.setQueryData(qk.auth, null);
      queryClient.clear();
      router.replace('/login');
    }
  }, [queryClient, router]);

  const refresh = useCallback(async () => {
    await queryClient.invalidateQueries({ queryKey: qk.auth });
  }, [queryClient]);

  const switchRole = useCallback(
    async (roleId: string) => {
      await authApi.switchRole(roleId);
      await queryClient.invalidateQueries();
    },
    [queryClient],
  );

  const value = useMemo<AuthContextValue>(() => {
    const me = data ?? undefined;
    const permissions = me?.permissions ?? [];
    const roles = me?.roles ?? [];

    const hasPermission = (code: string | string[], opts?: { requireAll?: boolean }) => {
      const codes = Array.isArray(code) ? code : [code];
      if (codes.length === 0) return true;
      return opts?.requireAll
        ? codes.every((c) => permissions.includes(c))
        : codes.some((c) => permissions.includes(c));
    };

    return {
      me,
      isLoading,
      user: me?.user ?? null,
      roles,
      permissions,
      hasPermission,
      hasRole: (...codes: string[]) => roles.some((r) => codes.includes(r.code)),
      isStaff: roles.some((r) => r.code !== 'PARENT' && r.code !== 'STUDENT'),
      isParent: roles.some((r) => r.code === 'PARENT'),
      isStudent: roles.some((r) => r.code === 'STUDENT'),
      homePath: me ? portalHome(me) : '/login',
      login,
      logout,
      refresh,
      switchRole,
    };
  }, [data, isLoading, login, logout, refresh, switchRole]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}

/** Convenience wrapper for PermissionGate-style checks. */
export function usePermissions() {
  const { hasPermission, permissions } = useAuth();
  return { hasPermission, permissions };
}
