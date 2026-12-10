'use client';

import { useQuery } from '@tanstack/react-query';
import Link from 'next/link';
import { useState } from 'react';
import { Plus, UsersRound } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { PageHeader } from '@/components/shared/page-header';
import { DataTable, type Column } from '@/components/shared/data-table';
import { TablePagination } from '@/components/shared/table-pagination';
import { StatusBadge } from '@/components/shared/status-badge';
import { SearchInput } from '@/components/shared/search-input';
import { FilterSelect, FilterBar } from '@/components/shared/filter-bar';
import { LoadingCards, ErrorStateWithRetry, EmptyState } from '@/components/shared/states';
import { PermissionGate } from '@/components/shared/permission-gate';
import { useAuth } from '@/components/auth-provider';
import { staffApi, academicsApi } from '@/lib/api/academics';
import type { StaffRow } from '@/lib/api/resources';
import { qk } from '@/lib/query-keys';
import { titleCase } from '@/lib/format';

const DESIGNATIONS = [
  'PRINCIPAL', 'VICE_PRINCIPAL', 'TEACHER', 'HEAD_OF_DEPARTMENT', 'BURSAR',
  'ACCOUNTANT', 'FINANCE_OFFICER', 'CASHIER', 'SECRETARY', 'REGISTRAR',
  'ADMINISTRATIVE_OFFICER', 'ADMINISTRATOR', 'EXAM_OFFICER', 'ADMISSIONS_OFFICER',
  'LAB_TECHNICIAN', 'MAINTENANCE', 'LIBRARIAN', 'SCHOOL_COUNSELLOR', 'SCHOOL_NURSE',
  'IT_SUPPORT', 'SECURITY', 'DRIVER', 'CLEANER', 'OTHER',
];

const PAGE_SIZE = 20;

export default function StaffDirectoryPage() {
  const { hasPermission } = useAuth();
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('__all__');
  const [type, setType] = useState('__all__');
  const [designation, setDesignation] = useState('__all__');
  const [departmentId, setDepartmentId] = useState('__all__');
  const [page, setPage] = useState(1);

  const departmentsQuery = useQuery({
    queryKey: qk.departments,
    queryFn: () => academicsApi.listDepartments(),
    staleTime: 5 * 60_000,
  });

  const listQuery = useQuery({
    queryKey: qk.staff({ search, status, type, designation, departmentId, page }),
    queryFn: () =>
      staffApi.list({
        search: search || undefined,
        status: status === '__all__' ? undefined : status,
        type: type === '__all__' ? undefined : type,
        designation: designation === '__all__' ? undefined : designation,
        departmentId: departmentId === '__all__' ? undefined : departmentId,
        page,
        limit: PAGE_SIZE,
      }),
    placeholderData: (prev) => prev,
  });

  const rows = listQuery.data?.items ?? [];
  const total = listQuery.data?.total ?? 0;
  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));

  const columns: Column<StaffRow>[] = [
    {
      key: 'name',
      header: 'Name',
      render: (s) => (
        <Link href={`/staff/staff-directory/${s.id}`} className="font-medium text-primary hover:underline">
          {`${s.firstName} ${s.lastName}`}
        </Link>
      ),
    },
    { key: 'staffNo', header: 'Staff no.', render: (s) => s.staffNo ?? '—' },
    { key: 'designation', header: 'Designation', render: (s) => (s.designation ? titleCase(s.designation) : '—') },
    { key: 'department', header: 'Department', render: (s) => s.departmentName ?? '—' },
    { key: 'type', header: 'Type', render: (s) => (s.type ? titleCase(s.type) : '—') },
    { key: 'phone', header: 'Phone', render: (s) => s.phone ?? '—' },
    { key: 'status', header: 'Status', render: (s) => (s.status ? <StatusBadge status={s.status} /> : '—') },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Staff directory"
        description="All staff members, their designations and contact details."
        actions={
          <PermissionGate permission="staff.manage">
            <Button asChild>
              <Link href="/staff/staff-directory/new">
                <Plus className="mr-1.5 h-4 w-4" aria-hidden /> Add staff
              </Link>
            </Button>
          </PermissionGate>
        }
      />

      <FilterBar>
        <div className="flex flex-col gap-1">
          <label className="text-xs font-medium text-muted-foreground">Search</label>
          <SearchInput
            value={search}
            onChange={(v) => {
              setSearch(v);
              setPage(1);
            }}
            placeholder="Name, staff no. or email…"
            className="sm:w-64"
          />
        </div>
        <FilterSelect
          label="Status"
          value={status}
          onChange={(v) => { setStatus(v); setPage(1); }}
          options={[
            { label: 'Active', value: 'ACTIVE' },
            { label: 'On leave', value: 'ON_LEAVE' },
            { label: 'Resigned', value: 'RESIGNED' },
          ]}
        />
        <FilterSelect
          label="Type"
          value={type}
          onChange={(v) => { setType(v); setPage(1); }}
          options={[
            { label: 'Teaching', value: 'TEACHING' },
            { label: 'Non-teaching', value: 'NON_TEACHING' },
          ]}
        />
        <FilterSelect
          label="Designation"
          value={designation}
          onChange={(v) => { setDesignation(v); setPage(1); }}
          options={DESIGNATIONS.map((d) => ({ label: titleCase(d), value: d }))}
        />
        <FilterSelect
          label="Department"
          value={departmentId}
          onChange={(v) => { setDepartmentId(v); setPage(1); }}
          options={(departmentsQuery.data ?? []).map((d) => ({ label: d.name, value: d.id }))}
        />
      </FilterBar>

      {listQuery.isLoading ? (
        <LoadingCards count={4} />
      ) : listQuery.isError ? (
        <ErrorStateWithRetry onRetry={() => listQuery.refetch()} />
      ) : rows.length === 0 ? (
        <EmptyState
          icon={<UsersRound className="h-8 w-8 text-muted-foreground/60" aria-hidden />}
          title="No staff found"
          description="No staff members match the current search or filters."
        />
      ) : (
        <Card>
          <CardContent className="p-0">
            <DataTable
              columns={columns}
              rows={rows}
              getRowKey={(s) => s.id}
              emptyTitle="No staff found"
            />
            <div className="border-t px-4 py-3">
              <TablePagination
                page={page}
                totalPages={totalPages}
                total={total}
                onPageChange={setPage}
              />
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
