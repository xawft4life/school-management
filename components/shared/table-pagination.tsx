'use client';

import { ChevronLeft, ChevronRight } from 'lucide-react';

import { Button } from '@/components/ui/button';

interface TablePaginationProps {
  page: number;
  totalPages: number;
  total?: number;
  onPageChange: (page: number) => void;
}

export function TablePagination({ page, totalPages, total, onPageChange }: TablePaginationProps) {
  if (totalPages <= 1 && !total) return null;

  return (
    <div className="flex items-center justify-between gap-4 border-t px-4 py-3">
      <p className="text-xs text-muted-foreground">
        {typeof total === 'number' ? `${total.toLocaleString()} record${total === 1 ? '' : 's'}` : `Page ${page} of ${totalPages}`}
      </p>
      <div className="flex items-center gap-2">
        <Button variant="outline" size="sm" disabled={page <= 1} onClick={() => onPageChange(page - 1)}>
          <ChevronLeft className="h-4 w-4" aria-hidden />
          Previous
        </Button>
        <span className="text-xs text-muted-foreground">
          Page {page} of {totalPages}
        </span>
        <Button variant="outline" size="sm" disabled={page >= totalPages} onClick={() => onPageChange(page + 1)}>
          Next
          <ChevronRight className="h-4 w-4" aria-hidden />
        </Button>
      </div>
    </div>
  );
}
