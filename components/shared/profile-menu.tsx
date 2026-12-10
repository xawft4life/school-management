'use client';

import { useRouter } from 'next/navigation';
import { LogOut, Settings, UserCircle } from 'lucide-react';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { useAuth } from '@/components/auth-provider';
import { initials } from '@/lib/format';

function titleCase(value: string): string {
  return value
    .toLowerCase()
    .split('_')
    .map((p) => p.charAt(0).toUpperCase() + p.slice(1))
    .join(' ');
}

export function ProfileMenu() {
  const { me, user, roles, logout } = useAuth();
  const router = useRouter();

  const displayName = user?.regNo ?? user?.email ?? 'Account';
  const roleLabel = roles.length > 0
    ? roles.map((r) => titleCase(r.name)).join(', ')
    : undefined;
  const portalBase = roles.some((r) => r.code === 'PARENT')
    ? '/parent'
    : roles.some((r) => r.code === 'STUDENT')
      ? '/student'
      : '/staff';

  const handleLogout = async () => {
    await logout();
    router.replace('/login');
  };

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" className="h-9 gap-2 px-2" aria-label="Account menu">
          <Avatar className="h-8 w-8">
            <AvatarFallback className="bg-primary text-primary-foreground text-xs">
              {initials(displayName)}
            </AvatarFallback>
          </Avatar>
          <span className="hidden min-w-0 flex-col items-start leading-tight md:flex">
            <span className="max-w-40 truncate text-sm font-medium">{displayName}</span>
            {roleLabel ? (
              <span className="max-w-40 truncate text-[11px] text-muted-foreground">{roleLabel}</span>
            ) : null}
          </span>
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-56">
        <DropdownMenuLabel>
          <p className="text-sm font-medium">{displayName}</p>
          <p className="text-xs font-normal text-muted-foreground">{user?.email ?? 'No email on file'}</p>
        </DropdownMenuLabel>
        <DropdownMenuSeparator />
        <DropdownMenuItem onClick={() => router.push(`${portalBase}/profile`)}>
          <UserCircle className="mr-2 h-4 w-4" /> My profile
        </DropdownMenuItem>
        {portalBase === '/staff' && me?.permissions?.includes('school_settings.manage') ? (
          <DropdownMenuItem onClick={() => router.push('/staff/school-settings')}>
            <Settings className="mr-2 h-4 w-4" /> School settings
          </DropdownMenuItem>
        ) : null}
        <DropdownMenuSeparator />
        <DropdownMenuItem className="text-destructive focus:text-destructive" onClick={handleLogout}>
          <LogOut className="mr-2 h-4 w-4" /> Sign out
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
