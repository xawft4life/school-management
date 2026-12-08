'use client';

import { Loader2, Inbox } from 'lucide-react';
import Link from 'next/link';

import { Button } from '@/components/ui/button';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { Skeleton } from '@/components/ui/skeleton';
import { cn } from '@/lib/utils';

export interface Column<T> {
  key: string;
  header: string;
  className?: string;
  sortable?: boolean;
  align?: 'left' | 'right' | 'center';
  render: (row: T) => React.ReactNode;
}

interface DataTableProps<T> {
  columns: Array<Column<T>>;
  rows: T[] | undefined;
  loading?: boolean;
  error?: string | null;
  emptyTitle?: string;
  emptyDescription?: string;
  emptyAction?: { label: string; href?: string; onClick?: () => void };
  onRetry?: () => void;
  getRowKey: (row: T, index: number) => string;
  className?: string;
}

export function DataTable<T>({
  columns,
  rows,
  loading,
  error,
  emptyTitle = 'Nothing here yet',
  emptyDescription,
  emptyAction,
  onRetry,
  getRowKey,
  className,
}: DataTableProps<T>) {
  if (error) {
    return (
      <div className="flex flex-col items-center justify-center gap-3 rounded-lg border border-destructive/30 bg-destructive/5 px-6 py-12 text-center">
        <p className="text-sm font-medium text-destructive">Something went wrong loading this data.</p>
        {onRetry ? (
          <Button variant="outline" size="sm" onClick={onRetry}>
            Try again
          </Button>
        ) : null}
      </div>
    );
  }

  return (
    <div className={cn('w-full overflow-x-auto', className)}>
      <Table className="min-w-[640px]">
        <TableHeader>
          <TableRow className="hover:bg-transparent">
            {columns.map((col) => (
              <TableHead
                key={col.key}
                className={cn(
                  'h-10 text-xs font-medium text-muted-foreground',
                  col.align === 'right' && 'text-right',
                  col.align === 'center' && 'text-center',
                )}
              >
                {col.header}
              </TableHead>
            ))}
          </TableRow>
        </TableHeader>
        <TableBody>
          {loading ? (
            Array.from({ length: 5 }).map((_, i) => (
              <TableRow key={`skeleton-${i}`}>
                {columns.map((col) => (
                  <TableCell key={col.key}>
                    <Skeleton className="h-4 w-full max-w-[140px]" />
                  </TableCell>
                ))}
              </TableRow>
            ))
          ) : !rows || rows.length === 0 ? (
            <TableRow>
              <TableCell colSpan={columns.length}>
                <div className="flex flex-col items-center justify-center gap-2 px-6 py-12 text-center">
                  <Inbox className="h-8 w-8 text-muted-foreground/50" aria-hidden />
                  <p className="text-sm font-medium">{emptyTitle}</p>
                  {emptyDescription ? (
                    <p className="max-w-sm text-sm text-muted-foreground">{emptyDescription}</p>
                  ) : null}
                  {emptyAction ? (
                    <Button asChild={Boolean(emptyAction.href)} size="sm" className="mt-2" onClick={emptyAction.onClick}>
                      {emptyAction.href ? (
                        <Link href={emptyAction.href}>{emptyAction.label}</Link>
                      ) : (
                        <span>{emptyAction.label}</span>
                      )}
                    </Button>
                  ) : null}
                </div>
              </TableCell>
            </TableRow>
          ) : (
            rows.map((row, index) => (
              <TableRow key={getRowKey(row, index)} className="hover:bg-muted/50">
                {columns.map((col) => (
                  <TableCell
                    key={col.key}
                    className={cn(
                      'py-2.5 text-[13.5px]',
                      col.align === 'right' && 'text-right',
                      col.align === 'center' && 'text-center',
                      col.className,
                    )}
                  >
                    {col.render(row)}
                  </TableCell>
                ))}
              </TableRow>
            ))
          )}
        </TableBody>
      </Table>
      {loading ? (
        <div className="flex items-center justify-center gap-2 py-2 text-xs text-muted-foreground">
          <Loader2 className="h-3 w-3 animate-spin" aria-hidden /> Loading…
        </div>
      ) : null}
    </div>
  );
}
