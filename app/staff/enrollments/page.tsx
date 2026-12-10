'use client';

import { useQuery } from '@tanstack/react-query';
import Link from 'next/link';
import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { PageHeader } from '@/components/shared/page-header';
import { FilterBar, FilterSelect } from '@/components/shared/filter-bar';
import { SearchInput } from '@/components/shared/search-input';
import { DataTable, type Column } from '@/components/shared/data-table';
import { ErrorStateWithRetry, EmptyState, LoadingCards } from '@/components/shared/states';
import { StatusBadge } from '@/components/shared/status-badge';
import { TablePagination } from '@/components/shared/table-pagination';
import { enrollmentsApi, academicsApi, type EnrollmentRow } from '@/lib/api/academics';
import { qk } from '@/lib/query-keys';

const PAGE_SIZE = 20;

export default function EnrollmentsPage() {
  const [page, setPage] = useState(1);
  const [sessionId, setSessionId] = useState('__all__');
  const [levelId, setLevelId] = useState('__all__');
  const [status, setStatus] = useState('__all__');
  const [search, setSearch] = useState('');

  const sessionsQuery = useQuery({ queryKey: qk.sessions, queryFn: () => academicsApi.listSessions() });
  const levelsQuery = useQuery({ queryKey: qk.classLevels, queryFn: () => academicsApi.listClassLevels() });

  const enrollmentsQuery = useQuery({
    queryKey: qk.enrollments({
      page,
      limit: PAGE_SIZE,
      sessionId: sessionId === '__all__' ? undefined : sessionId,
      classLevelId: levelId === '__all__' ? undefined : levelId,
      status: status === '__all__' ? undefined : status,
    }),
    queryFn: () =>
      enrollmentsApi.list({
        page,
        limit: PAGE_SIZE,
        sessionId: sessionId === '__all__' ? undefined : sessionId,
        classLevelId: levelId === '__all__' ? undefined : levelId,
        status: status === '__all__' ? undefined : status,
      }),
    placeholderData: (prev) => prev,
  });

  const rows = enrollmentsQuery.data?.items ?? [];

  const columns: Column<EnrollmentRow>[] = [
    {
      key: 'student',
      header: 'Student',
      render: (e) => (
        <Link href={`/staff/enrollments/${e.id}`} className="font-medium text-primary hover:underline">
          {[e.firstName, e.lastName].filter(Boolean).join(' ') || 'Unnamed'}
        </Link>
      ),
    },
    { key: 'regNo', header: 'Registration no.', render: (e) => e.regNo ?? '—' },
    { key: 'session', header: 'Session', render: (e) => e.sessionName ?? '—' },
    { key: 'level', header: 'Class level', render: (e) => e.classLevelName ?? '—' },
    { key: 'arm', header: 'Class arm', render: (e) => (e.classArm ? `${e.classLevelName ?? ''} ${e.classArm}`.trim() : 'Not placed') },
    { key: 'startedAt', header: 'Enrolled', render: (e) => (e.startedAt ? new Date(e.startedAt).toLocaleDateString() : '—') },
    { key: 'status', header: 'Status', render: (e) => <StatusBadge status={e.status} /> },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Enrollments"
        description="Each student's enrollment per academic session, including class placement and movement."
      />

      <FilterBar>
        <FilterSelect
          label="session"
          value={sessionId}
          onChange={(v) => { setSessionId(v); setPage(1); }}
          options={(sessionsQuery.data ?? []).map((s) => ({ label: s.name, value: s.id }))}
        />
        <FilterSelect
          label="class level"
          value={levelId}
          onChange={(v) => { setLevelId(v); setPage(1); }}
          options={(levelsQuery.data ?? []).map((l) => ({ label: l.name, value: l.id }))}
        />
        <FilterSelect
          label="status"
          value={status}
          onChange={(v) => { setStatus(v); setPage(1); }}
          options={[
            { label: 'Active', value: 'ACTIVE' },
            { label: 'Pending placement', value: 'PENDING_PLACEMENT' },
            { label: 'Ended', value: 'ENDED' },
          ]}
        />
        <SearchInput value={search} onChange={(v) => setSearch(v)} placeholder="Search student…" />
      </FilterBar>

      {enrollmentsQuery.isLoading ? (
        <LoadingCards count={4} />
      ) : enrollmentsQuery.isError ? (
        <ErrorStateWithRetry onRetry={() => enrollmentsQuery.refetch()} />
      ) : rows.length === 0 ? (
        <EmptyState
          title="No enrollments found"
          description="Enrollments are created when a student is admitted or moved into a new session."
        />
      ) : (
        <>
          <Card>
            <CardContent className="p-0">
              <DataTable columns={columns} rows={rows} getRowKey={(e) => e.id} emptyTitle="No enrollments found" />
            </CardContent>
          </Card>
          <TablePagination
            page={enrollmentsQuery.data?.page ?? 1}
            totalPages={enrollmentsQuery.data?.totalPages ?? 1}
            total={enrollmentsQuery.data?.total}
            onPageChange={setPage}
          />
        </>
      )}
    </div>
  );
}
