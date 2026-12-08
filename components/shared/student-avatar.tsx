import type { StudentRowLike } from '@/components/shared/student-avatar-types';
import { cn } from '@/lib/utils';
import { initials } from '@/lib/format';

const SIZES = {
  sm: 'h-8 w-8 text-xs',
  md: 'h-10 w-10 text-sm',
  lg: 'h-14 w-14 text-lg',
  xl: 'h-20 w-20 text-2xl',
} as const;

export function StudentAvatar({
  firstName,
  lastName,
  photoUrl,
  size = 'md',
  className,
}: {
  firstName?: string | null;
  lastName?: string | null;
  photoUrl?: string | null;
  size?: keyof typeof SIZES;
  className?: string;
}) {
  const label = `${firstName ?? ''} ${lastName ?? ''}`.trim() || '?';
  return (
    <span
      className={cn('inline-flex shrink-0 items-center justify-center overflow-hidden rounded-full bg-sidebar-accent font-medium text-primary ring-1 ring-sidebar-border', SIZES[size], className)}
      aria-hidden={false}
      title={label}
    >
      {photoUrl ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={photoUrl} alt="" className="h-full w-full object-cover" />
      ) : (
        initials(label)
      )}
    </span>
  );
}

export type { StudentRowLike };
