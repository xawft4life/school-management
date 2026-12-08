'use client';

import { cva, type VariantProps } from 'class-variance-authority';

import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';
import { titleCase } from '@/lib/format';

const toneByStatus: Record<string, 'success' | 'warning' | 'destructive' | 'info' | 'neutral' | 'primary'> = {
  // Students / enrollments
  ACTIVE: 'success',
  ENDED: 'neutral',
  PENDING_PLACEMENT: 'warning',
  WITHDRAWN: 'neutral',
  TRANSFERRED: 'neutral',
  GRADUATED: 'info',
  // Invoices
  UNPAID: 'destructive',
  PART_PAID: 'warning',
  PAID: 'success',
  // Payments
  SUCCESS: 'success',
  PENDING: 'warning',
  FAILED: 'destructive',
  PARTIALLY_REVERSED: 'warning',
  REVERSED: 'neutral',
  // Attendance
  PRESENT: 'success',
  ABSENT: 'destructive',
  LATE: 'warning',
  EXCUSED: 'info',
  // Sessions / terms / structures
  CURRENT: 'success',
  UPCOMING: 'info',
  CLOSED: 'neutral',
  DRAFT: 'neutral',
  PUBLISHED: 'success',
  ARCHIVED: 'neutral',
  // Results sheets
  SUBMITTED: 'info',
  APPROVED: 'success',
  RETURNED: 'warning',
  LOCKED: 'primary',
  // Staff
  ON_LEAVE: 'warning',
  RESIGNED: 'neutral',
  // Expenses
  PENDING_APPROVAL: 'warning',
  REJECTED: 'destructive',
  // Users
  DISABLED: 'neutral',
  // Communications
  SCHEDULED: 'info',
  SENT: 'success',
  CANCELLED: 'neutral',
  // Batches
  PROCESSING: 'info',
  COMPLETED: 'success',
  COMPLETED_WITH_ERRORS: 'warning',
  // Promotions
  CALCULATED: 'info',
  EXECUTED: 'success',
  // Selections
  SELECTED: 'success',
  CHARGED: 'primary',
  // Statuses for students guard
  MALE: 'neutral',
  FEMALE: 'neutral',
};

const badgeVariants = cva('', {
  variants: {
    tone: {
      success: 'border-transparent bg-emerald-50 text-emerald-800',
      warning: 'border-transparent bg-amber-50 text-amber-800',
      destructive: 'border-transparent bg-red-50 text-red-800',
      info: 'border-transparent bg-sky-50 text-sky-800',
      primary: 'border-transparent bg-primary/10 text-primary',
      neutral: 'border-border bg-muted text-muted-foreground',
    },
  },
  defaultVariants: { tone: 'neutral' },
});

type Tone = NonNullable<VariantProps<typeof badgeVariants>['tone']>;

export function StatusBadge({
  status,
  className,
  label,
}: {
  status?: string | null;
  className?: string;
  label?: string;
}) {
  if (!status) return <span className="text-muted-foreground">—</span>;
  const tone = (toneByStatus[status] ?? 'neutral') as Tone;
  return (
    <Badge variant="outline" className={cn(badgeVariants({ tone }), 'font-medium', className)}>
      {label ?? titleCase(status)}
    </Badge>
  );
}
