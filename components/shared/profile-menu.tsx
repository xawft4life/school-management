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
import { titleCase } from '@/lib/format';

export function ProfileMenu() {
  const { me, logout, activeRoleLabel } = useAuth();
  const router = useRouter();

  const user = me?.user;
  const name = user?.firstName
    ? `${user.firstName} ${user.lastName ?? ''}`.trim()
    : user?.email ?? 'Account';
  const portalBase = me?.isParent ? '/parent' : me?.isStudent ? '/student' : '/staff';

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" className="h-9 gap-2 px-2" aria-label="Account menu">
          <Avatar className="h-8 w-8">
            <AvatarFallback className="bg-primary text-primary-foreground text-xs">
              {initials(name)}
            </AvatarFallback>
          </Avatar>
          <span className="hidden min-w-0 flex-col items-start leading-tight md:flex">
            <span className="max-w-40 truncate text-sm font-medium">{name}</span>
            {activeRoleLabel ? (
              <span className="max-w-40 truncate text-[11px] text-muted-foreground">{activeRoleLabel}</span>
            ) : null}
          </span>
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-56">
        <DropdownMenuLabel>
          <p className="text-sm font-medium">{name}</p>
          <p className="text-xs font-normal text-muted-foreground">{user?.email}</p>
        </DropdownMenuLabel>
        <DropdownMenuSeparator />
        <DropdownMenuItem onClick={() => router.push(`${portalBase}/profile`)}>
          <UserCircle className="mr-2 h-4 w-4" /> My profile
        </DropdownMenuItem>
        {portalBase === '/staff' ? (
          <DropdownMenuItem onClick={() => router.push('/staff/school-settings')}>
            <Settings className="mr-2 h-4 w-4" /> School settings
          </DropdownMenuItem>
        ) : null}
        <DropdownMenuSeparator />
        <DropdownMenuItem
          className="text-destructive focus:text-destructive"
          onClick={() => logout.mutate()}
          disabled={logout.isPending}
        >
          <LogOut className="mr-2 h-4 w-4" /> {logout.isPending ? 'Signing out…' : 'Sign out'}
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
