'use client';

import type { LucideIcon } from 'lucide-react';
import { Skeleton } from '@/components/ui/skeleton';
import { Card, CardContent } from '@/components/ui/card';
import { cn } from '@/lib/utils';

interface StatCardProps {
  label: string;
  value: string | number | undefined | null;
  icon?: LucideIcon;
  hint?: string;
  loading?: boolean;
  tone?: 'default' | 'success' | 'warning' | 'destructive';
  className?: string;
}

export function StatCard({ label, value, icon: Icon, hint, loading, tone = 'default', className }: StatCardProps) {
  const toneClasses = {
    default: 'bg-primary/10 text-primary',
    success: 'bg-emerald-50 text-emerald-700',
    warning: 'bg-amber-50 text-amber-700',
    destructive: 'bg-red-50 text-red-700',
  }[tone];

  return (
    <Card className={cn('shadow-sm', className)}>
      <CardContent className="flex items-start justify-between gap-3 p-5">
        <div className="min-w-0">
          <p className="text-[13px] font-medium text-muted-foreground">{label}</p>
          {loading ? (
            <Skeleton className="mt-2 h-7 w-24" />
          ) : (
            <p className="mt-1 truncate text-2xl font-semibold tracking-tight text-foreground">{value ?? '—'}</p>
          )}
          {hint && !loading ? <p className="mt-1 text-xs text-muted-foreground">{hint}</p> : null}
        </div>
        {Icon ? (
          <span className={cn('flex h-9 w-9 shrink-0 items-center justify-center rounded-lg', toneClasses)}>
            <Icon className="h-4.5 w-4.5 h-[18px] w-[18px]" aria-hidden />
          </span>
        ) : null}
      </CardContent>
    </Card>
  );
}
