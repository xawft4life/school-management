'use client';

import { useQuery } from '@tanstack/react-query';
import {
  Check,
  ChevronsUpDown,
  GraduationCap,
} from 'lucide-react';
import { useState } from 'react';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { parentsApi } from '@/lib/api';
import { qk } from '@/lib/query-keys';
import { useSelectedChild } from '@/components/layout/selected-child';
import { Skeleton } from '@/components/ui/skeleton';

export function ChildSwitcher() {
  const { data, isLoading } = useQuery({
    queryKey: qk.meChildren(),
    queryFn: () => parentsApi.children('me'),
    staleTime: 5 * 60_000,
  });
  const { childId, setChildId } = useSelectedChild();
  const [open, setOpen] = useState(false);

  const children = data ?? [];
  const selected = children.find((c) => c.studentId === childId) ?? children[0];

  if (isLoading) return <Skeleton className="h-9 w-44" />;
  if (children.length === 0) return null;

  return (
    <DropdownMenu open={open} onOpenChange={setOpen}>
      <DropdownMenuTrigger asChild>
        <Button variant="outline" size="sm" className="gap-2" aria-label="Switch child">
          <GraduationCap className="h-4 w-4" aria-hidden />
          <span className="max-w-36 truncate">
            {selected ? `${selected.firstName} ${selected.lastName ?? ''}`.trim() : 'Select child'}
          </span>
          {selected?.classLevelName ? (
            <span className="hidden text-xs text-muted-foreground sm:inline">{selected.classLevelName}{selected.classArm ? ` ${selected.classArm}` : ''}</span>
          ) : null}
          <ChevronsUpDown className="h-3.5 w-3.5 text-muted-foreground" aria-hidden />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="start" className="w-64">
        <DropdownMenuLabel>Select child</DropdownMenuLabel>
        <DropdownMenuSeparator />
        {children.map((c) => (
          <DropdownMenuItem
            key={c.studentId}
            onClick={() => {
              setChildId(c.studentId);
              setOpen(false);
            }}
            className="flex items-center justify-between"
          >
            <span className="flex flex-col">
              <span className="text-sm font-medium">{`${c.firstName} ${c.lastName ?? ''}`.trim()}</span>
              {c.classLevelName ? (
                <span className="text-xs text-muted-foreground">{c.classLevelName}{c.classArm ? ` ${c.classArm}` : ''}</span>
              ) : null}
            </span>
            {selected?.studentId === c.studentId ? <Check className="h-4 w-4 text-primary" aria-label="Selected" /> : null}
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
