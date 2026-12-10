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
import { dashboardsApi } from '@/lib/api/resources';
import { qk } from '@/lib/query-keys';
import { useSelectedChild } from '@/components/layout/selected-child';
import { Skeleton } from '@/components/ui/skeleton';

interface ParentChild {
  studentId: string;
  firstName: string;
  lastName: string;
  regNo?: string;
}

export function ChildSwitcher() {
  const { data, isLoading } = useQuery({
    queryKey: qk.dashboard('parent'),
    queryFn: () => dashboardsApi.get('parent'),
    staleTime: 5 * 60_000,
  });
  const { childId, setChildId } = useSelectedChild();
  const [open, setOpen] = useState(false);

  const children = ((data?.children as ParentChild[] | undefined) ?? []) as ParentChild[];
  const selected = children.find((c) => c.studentId === childId) ?? children[0];

  if (isLoading) return <Skeleton className="h-9 w-44" />;
  if (children.length === 0) return null;

  return (
    <DropdownMenu open={open} onOpenChange={setOpen}>
      <DropdownMenuTrigger asChild>
        <Button variant="outline" size="sm" className="gap-2" aria-label="Switch child">
          <GraduationCap className="h-4 w-4" aria-hidden />
          <span className="max-w-36 truncate">
            {selected ? `${selected.firstName} ${selected.lastName}`.trim() : 'Select child'}
          </span>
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
              <span className="text-sm font-medium">{`${c.firstName} ${c.lastName}`.trim()}</span>
              {c.regNo ? <span className="text-xs text-muted-foreground">{c.regNo}</span> : null}
            </span>
            {selected?.studentId === c.studentId ? <Check className="h-4 w-4 text-primary" aria-label="Selected" /> : null}
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
