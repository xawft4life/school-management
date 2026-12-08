'use client';

import { ReactNode } from 'react';
import Link from 'next/link';

import { cn } from '@/lib/utils';

interface PageHeaderProps {
  title: string;
  description?: string;
  actions?: ReactNode;
  secondaryActions?: ReactNode;
  className?: string;
}

export function PageHeader({ title, description, actions, secondaryActions, className }: PageHeaderProps) {
  return (
    <div className={cn('mb-6 flex flex-col gap-4 md:flex-row md:items-start md:justify-between', className)}>
      <div className="min-w-0">
        <h1 className="text-2xl font-semibold text-foreground">{title}</h1>
        {description ? <p className="mt-1 max-w-2xl text-sm text-muted-foreground">{description}</p> : null}
      </div>
      {actions || secondaryActions ? (
        <div className="flex flex-wrap items-center gap-2">
          {secondaryActions}
          {actions}
        </div>
      ) : null}
    </div>
  );
}

export { Link };
