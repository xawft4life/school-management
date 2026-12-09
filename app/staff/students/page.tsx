'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { useQuery, keepPreviousData } from '@tanstack/react-query';
import { Plus, MoreHorizontal, Eye, GraduationCap, UserCheck } from 'lucide-react';
import { PageHeader } from '@/components/shared/page-header';
import { DataTable, type Column } from '@/components/shared/data-table';
import { TablePagination } from '@/components/shared/table-pagination';
import { SearchInput } from '@/components/shared/search-input';
import { FilterBar, FilterSelect } from '@/components/shared/filter-bar';
import { StatusBadge } from '@/components/shared/status-badge';
import { StudentAvatar } from '@/components/shared/student-avatar';
import { PermissionGate } from '@/components/shared/permission-gate';
import { StatCard } from '@/components/dashboard/stat-card';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { studentsApi } from '@/lib/api';
import { academicsApi } from '@/lib/api/academics';
import { qk } from '@/lib/query-keys';
import type { StudentRow } from '@/lib/api/types';

const PAGE_SIZE = 20;

export default function StudentsPage() {
  const router = useRouter();
  const params = useSearchParams();

  const [search, setSearch] = useState(params.get('search') ?? '');
  const [status, setStatus] = useState(params.get('status') ?? '__all__');
  const [classLevelId, setClassLevelId] = useState(params.get('classLevelId') ?? '__all__');
  const [page, setPage] = useState(1);

  const query = useMemo(
    () => ({
      search: search || undefined,
      status: status === '__all__' ? undefined : status,
      classLevelId: classLevelId === '__all__' ? undefined : classLevelId,
      page,
      limit: PAGE_SIZE,
    }),
    [search, status, classLevelId, page],
  );

  const students = useQuery({
    queryKey: qk.students(query),
    queryFn: () => studentsApi.list(query),
    placeholderData: keepPreviousData,
  });

  const levels = useQuery({
    queryKey: qk.classLevels,
    queryFn: () => academicsApi.listClassLevels(),
    staleTime: 5 * 60_000,
  });

  const items = students.data?.items ?? [];
  const total = students.data?.total ?? 0;
  const activeCount = items.filter((s) => s.status === 'ACTIVE').length;
  const unplaced = items.filter((s) => !s.classArm).length;

  const columns: Array<Column<StudentRow>> = [
    {
      key: 'student',
      header: 'Student',
      render: (s) => (
        <Link href={`/staff/students/${s.id}`} className="flex items-center gap-2.5 hover:underline">
          <StudentAvatar firstName={s.firstName} lastName={s.lastName} size="sm" />
          <span className="font-medium">{`${s.firstName} ${s.lastName}`}</span>
        </Link>
      ),
    },
    { key: 'regNo', header: 'Reg. number', render: (s) => <span className="tabular-nums">{s.regNo}</span> },
    { key: 'gender', header: 'Gender', render: (s) => (s.gender ? s.gender.charAt(0) + s.gender.slice(1).toLowerCase() : '—') },
    { key: 'classLevel', header: 'Class level', render: (s) => s.classLevelName ?? '—' },
    { key: 'classArm', header: 'Class arm', render: (s) => s.classArm ?? 'Unplaced' },
    { key: 'status', header: 'Status', render: (s) => <StatusBadge status={s.status} /> },
    {
      key: 'actions',
      header: '',
      align: 'right',
      render: (s) => (
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="ghost" size="icon" aria-label={`Actions for ${s.firstName} ${s.lastName}`}>
              <MoreHorizontal className="h-4 w-4" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            <DropdownMenuItem onClick={() => router.push(`/staff/students/${s.id}`)}>
              <Eye className="mr-2 h-4 w-4" /> View profile
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      ),
    },
  ];

  return (
    <div>
      <PageHeader
        title="Students"
        description="Search, filter and manage student records across sessions."
        actions={
          <PermissionGate permission="students.manage">
            <Button asChild>
              <Link href="/staff/students/new">
                <Plus className="mr-2 h-4 w-4" aria-hidden /> Add student
              </Link>
            </Button>
          </PermissionGate>
        }
      />

      <div className="mb-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Total (this filter)" value={total} icon={GraduationCap} />
        <StatCard label="Active (this page)" value={activeCount} icon={UserCheck} />
        <StatCard label="Without class arm (this page)" value={unplaced} icon={GraduationCap} />
      </div>

      <FilterBar className="mb-4">
        <SearchInput value={search} onChange={(v) => { setSearch(v); setPage(1); }} placeholder="Search name or reg. number…" className="sm:w-72" />
        <FilterSelect
          label="Status"
          value={status}
          onChange={(v) => { setStatus(v); setPage(1); }}
          options={[
            { label: 'Active', value: 'ACTIVE' },
            { label: 'Withdrawn', value: 'WITHDRAWN' },
            { label: 'Transferred', value: 'TRANSFERRED' },
            { label: 'Graduated', value: 'GRADUATED' },
          ]}
        />
        <FilterSelect
          label="Class level"
          value={classLevelId}
          onChange={(v) => { setClassLevelId(v); setPage(1); }}
          options={(levels.data ?? []).map((l) => ({ label: l.name, value: l.id }))}
        />
      </FilterBar>

      <div className="rounded-lg border bg-card">
        <DataTable
          columns={columns}
          rows={items}
          loading={students.isLoading}
          error={students.isError ? 'Unable to load students.' : null}
          onRetry={() => students.refetch()}
          getRowKey={(s) => s.id}
          emptyTitle="No students found"
          emptyDescription="No students match the current filters. Try adjusting your search or add a new student."
          emptyAction={{ label: 'Add student', href: '/staff/students/new' }}
        />
        <div className="border-t px-4 py-3">
          <TablePagination
            page={page}
            totalPages={students.data?.totalPages ?? 1}
            total={total}
            onPageChange={setPage}
          />
        </div>
      </div>
    </div>
  );
}
