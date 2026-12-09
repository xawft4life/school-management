'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { usePathname, useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { Bell, CheckCheck } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { notificationsApi } from '@/lib/api';
import { qk } from '@/lib/query-keys';
import { formatDateTime } from '@/lib/format';

export function NotificationMenu() {
  const router = useRouter();
  const pathname = usePathname();
  const [open, setOpen] = useState(false);

  const countQuery = useQuery({
    queryKey: qk.notifications.unreadCount(),
    queryFn: () => notificationsApi.unreadCount(),
    refetchInterval: 60_000,
  });

  const listQuery = useQuery({
    queryKey: qk.notifications(false),
    queryFn: () => notificationsApi.list(false, 8),
    enabled: open,
  });

  const queryClient = useQueryClient();
  const markAll = useMutation({
    mutationFn: () => notificationsApi.markAllRead(),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['notifications'] }),
  });
  const markRead = useMutation({
    mutationFn: (id: string) => notificationsApi.markRead(id),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['notifications'] }),
  });

  // Refresh count after returning from the notifications page.
  useEffect(() => {
    countQuery.refetch();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pathname]);

  const unread = countQuery.data?.count ?? 0;
  const items = listQuery.data?.items ?? [];

  return (
    <DropdownMenu open={open} onOpenChange={setOpen}>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" size="icon" className="relative" aria-label={`Notifications${unread > 0 ? `, ${unread} unread` : ''}`}>
          <Bell className="h-5 w-5" />
          {unread > 0 ? (
            <span className="absolute right-1 top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-destructive px-1 text-[10px] font-semibold text-destructive-foreground">
              {unread > 99 ? '99+' : unread}
            </span>
          ) : null}
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-96 max-w-[calc(100vw-2rem)]">
        <div className="flex items-center justify-between px-2 py-1.5">
          <DropdownMenuLabel className="p-0">Notifications</DropdownMenuLabel>
          <Button
            variant="ghost"
            size="sm"
            className="h-7 gap-1 text-xs"
            disabled={markAll.isPending || unread === 0}
            onClick={() => markAll.mutate()}
          >
            <CheckCheck className="h-3.5 w-3.5" /> Mark all read
          </Button>
        </div>
        <DropdownMenuSeparator />
        {listQuery.isLoading ? (
          <div className="space-y-2 p-3" aria-busy="true">
            {[0, 1, 2].map((i) => (
              <div key={i} className="h-10 animate-pulse rounded bg-muted" />
            ))}
          </div>
        ) : items.length === 0 ? (
          <p className="px-3 py-6 text-center text-sm text-muted-foreground">No notifications yet.</p>
        ) : (
          <div className="max-h-80 overflow-y-auto">
            {items.map((n) => (
              <DropdownMenuItem
                key={n.id}
                className="flex cursor-pointer flex-col items-start gap-0.5 px-3 py-2.5"
                onClick={() => {
                  if (!n.readAt) markRead.mutate(n.id);
                  setOpen(false);
                }}
              >
                <span className="flex w-full items-center gap-2">
                  {!n.readAt ? <span className="h-2 w-2 shrink-0 rounded-full bg-primary" aria-label="Unread" /> : <span className="h-2 w-2 shrink-0" />}
                  <span className="truncate text-sm font-medium">{n.title}</span>
                </span>
                {n.body ? <p className="line-clamp-2 pl-4 text-xs text-muted-foreground">{n.body}</p> : null}
                {n.createdAt ? <span className="pl-4 text-[11px] text-muted-foreground">{formatDateTime(n.createdAt)}</span> : null}
              </DropdownMenuItem>
            ))}
          </div>
        )}
        <DropdownMenuSeparator />
        <DropdownMenuItem className="justify-center text-sm font-medium text-primary" onClick={() => router.push(`${pathname.startsWith('/parent') ? '/parent' : pathname.startsWith('/student') ? '/student' : '/staff'}/notifications`)}>
          View all notifications
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
