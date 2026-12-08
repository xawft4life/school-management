import { formatNaira } from '@/lib/format';
import { cn } from '@/lib/utils';

export function CurrencyDisplay({ kobo, className }: { kobo: number | null | undefined; className?: string }) {
  if (kobo === null || kobo === undefined) {
    return <span className={cn('tabular-nums', className)}>—</span>;
  }
  return <span className={cn('tabular-nums', className)}>{formatNaira(kobo)}</span>;
}
