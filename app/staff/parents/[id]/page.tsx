'use client';

import { useQuery } from '@tanstack/react-query';
import { use } from 'react';
import Link from 'next/link';
import { ArrowLeft } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { PageHeader } from '@/components/shared/page-header';
import { LoadingPage, ErrorStateWithRetry, EmptyState, LoadingRows } from '@/components/shared/states';
import { StatusBadge } from '@/components/shared/status-badge';
import { parentsApi } from '@/lib/api/resources';
import { titleCase } from '@/lib/format';

export default function ParentDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);

  const parent = useQuery({ queryKey: ['parent', id], queryFn: () => parentsApi.get(id) });
  const children = useQuery({ queryKey: ['parent', id, 'children'], queryFn: () => parentsApi.children(id) });

  if (parent.isLoading) return <LoadingPage />;
  if (parent.isError || !parent.data) {
    return <div className="py-10"><ErrorStateWithRetry onRetry={() => parent.refetch()} /></div>;
  }

  const p = parent.data;

  return (
    <div className="space-y-6">
      <div>
        <Button variant="ghost" size="sm" asChild className="mb-3 -ml-2">
          <Link href="/staff/parents"><ArrowLeft className="mr-1.5 h-4 w-4" aria-hidden /> Parents</Link>
        </Button>
        <PageHeader
          title={`${p.firstName} ${p.lastName}`}
          description={p.email ?? undefined}
        />
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader><CardTitle className="text-base">Contact information</CardTitle></CardHeader>
          <CardContent className="space-y-3 text-sm">
            <Detail label="Phone" value={p.phone ?? '—'} />
            <Detail label="Email" value={p.email ?? '—'} />
            <Detail label="Address" value={p.address ?? '—'} />
            <div>
              <p className="text-xs text-muted-foreground">Account status</p>
              <div className="mt-1">{p.status ? <StatusBadge status={p.status} /> : '—'}</div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader><CardTitle className="text-base">Linked children</CardTitle></CardHeader>
          <CardContent>
            {children.isLoading ? (
              <LoadingRows rows={2} />
            ) : !children.data || children.data.length === 0 ? (
              <EmptyState title="No children linked" description="This parent is not yet linked to any student." />
            ) : (
              <ul className="divide-y">
                {children.data.map((c) => (
                  <li key={c.studentId} className="flex items-center justify-between py-2.5 text-sm">
                    <div>
                      <Link href={`/staff/students/${c.studentId}`} className="font-medium hover:underline">
                        {`${c.firstName} ${c.lastName}`}
                      </Link>
                      <p className="text-xs text-muted-foreground">
                        {c.regNo}
                        {c.relationship ? ` · ${titleCase(c.relationship)}` : ''}
                        {c.isPrimary ? ' · Primary guardian' : ''}
                      </p>
                    </div>
                    {c.isPrimary ? <span className="rounded-full bg-primary/10 px-2 py-0.5 text-xs font-medium text-primary">Primary</span> : null}
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

function Detail({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <p className="text-xs text-muted-foreground">{label}</p>
      <p className="mt-0.5 font-medium">{value}</p>
    </div>
  );
}
