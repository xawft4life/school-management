'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useQuery, keepPreviousData } from '@tanstack/react-query';
import { MoreHorizontal, Eye } from 'lucide-react';
import { PageHeader } from '@/components/shared/page-header';
import { DataTable, type Column } from '@/components/shared/data-table';
import { SearchInput } from '@/components/shared/search-input';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { parentsApi, type ParentRow } from '@/lib/api/resources';
import { titleCase } from '@/lib/format';

export default function ParentsPage() {
  const router = useRouter();
  const [search, setSearch] = useState('');

  const query = useMemo(() => ({ search: search || undefined }), [search]);

  const parents = useQuery({
    queryKey: ['parents', query],
    queryFn: () => parentsApi.list(query),
    placeholderData: keepPreviousData,
  });

  const columns: Array<Column<ParentRow>> = [
    { key: 'name', header: 'Parent', render: (p) => <Link href={`/staff/parents/${p.id}`} className="font-medium hover:underline">{`${p.firstName} ${p.lastName}`}</Link> },
    { key: 'phone', header: 'Phone', render: (p) => p.phone ?? '—' },
    { key: 'email', header: 'Email', render: (p) => <span className="break-all">{p.email ?? '—'}</span> },
    {
      key: 'status',
      header: 'Account',
      render: (p) => (p.status ? <StatusBadgeMini status={p.status} /> : '—'),
    },
    {
      key: 'actions',
      header: '',
      align: 'right',
      render: (p) => (
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="ghost" size="icon" aria-label={`Actions for ${p.firstName} ${p.lastName}`}>
              <MoreHorizontal className="h-4 w-4" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            <DropdownMenuItem onClick={() => router.push(`/staff/parents/${p.id}`)}>
              <Eye className="mr-2 h-4 w-4" /> View details
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      ),
    },
  ];

  return (
    <div>
      <PageHeader title="Parents" description="Directory of parents and guardians linked to students." />
      <SearchInput value={search} onChange={setSearch} placeholder="Search by name, phone or email…" className="mb-4 sm:max-w-sm" />
      <div className="rounded-lg border bg-card">
        <DataTable
          columns={columns}
          rows={parents.data ?? []}
          loading={parents.isLoading}
          error={parents.isError ? 'Unable to load parents.' : null}
          onRetry={() => parents.refetch()}
          getRowKey={(p) => p.id}
          emptyTitle="No parents found"
          emptyDescription="Parents appear here once they are linked to a student as a guardian."
        />
      </div>
    </div>
  );
}

function StatusBadgeMini({ status }: { status: string }) {
  return (
    <span className={`inline-flex rounded-full px-2 py-0.5 text-xs font-medium ${status === 'ACTIVE' ? 'bg-emerald-50 text-emerald-700' : 'bg-muted text-muted-foreground'}`}>
      {titleCase(status)}
    </span>
  );
}
