'use client';

import type { ReactNode } from 'react';
import { AlertCircle, Inbox } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';

interface StateLayoutProps {
  icon?: ReactNode;
  title: string;
  description?: string;
  action?: ReactNode;
  className?: string;
}

function StateLayout({ icon, title, description, action, className }: StateLayoutProps) {
  return (
    <div className={`flex flex-col items-center justify-center gap-3 rounded-lg border border-dashed py-14 px-6 text-center ${className ?? ''}`}>
      {icon}
      <div className="space-y-1">
        <p className="text-sm font-semibold text-foreground">{title}</p>
        {description ? <p className="mx-auto max-w-sm text-sm text-muted-foreground">{description}</p> : null}
      </div>
      {action}
    </div>
  );
}

export function EmptyState({ title, description, action }: Omit<StateLayoutProps, 'icon' | 'className'>) {
  return (
    <StateLayout
      icon={<Inbox className="h-8 w-8 text-muted-foreground/60" aria-hidden />}
      title={title}
      description={description}
      action={action}
    />
  );
}

export function ErrorState({ title = 'Something went wrong', description, action }: Omit<StateLayoutProps, 'icon' | 'className'>) {
  return (
    <StateLayout
      icon={<AlertCircle className="h-8 w-8 text-destructive/70" aria-hidden />}
      title={title}
      description={description}
      action={action}
    />
  );
}

export function ErrorStateWithRetry({ onRetry, description }: { onRetry: () => void; description?: string }) {
  return <ErrorState description={description ?? 'We could not load this information. Please try again.'} action={<Button variant="outline" onClick={onRetry}>Try again</Button>} />;
}

export function LoadingCards({ count = 4 }: { count?: number }) {
  return (
    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
      {Array.from({ length: count }).map((_, i) => (
        <div key={i} className="rounded-lg border bg-card p-5 space-y-3">
          <Skeleton className="h-4 w-24" />
          <Skeleton className="h-8 w-32" />
        </div>
      ))}
    </div>
  );
}

export function LoadingRows({ rows = 6, className }: { rows?: number; className?: string }) {
  return (
    <div className={`space-y-2 ${className ?? ''}`} aria-busy="true" aria-label="Loading">
      {Array.from({ length: rows }).map((_, i) => (
        <Skeleton key={i} className="h-11 w-full" />
      ))}
    </div>
  );
}

export function LoadingPage() {
  return (
    <div className="space-y-6" aria-busy="true" aria-label="Loading page">
      <div className="space-y-2">
        <Skeleton className="h-8 w-56" />
        <Skeleton className="h-4 w-80" />
      </div>
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {Array.from({ length: 4 }).map((_, i) => (
          <Skeleton key={i} className="h-28 rounded-lg" />
        ))}
      </div>
      <Skeleton className="h-72 rounded-lg" />
    </div>
  );
}
