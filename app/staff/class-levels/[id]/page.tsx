'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { use, useState } from 'react';
import { toast } from 'sonner';
import { ArrowRight } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Badge } from '@/components/ui/badge';
import { PageHeader } from '@/components/shared/page-header';
import { ErrorStateWithRetry, EmptyState, LoadingCards } from '@/components/shared/states';
import { StatusBadge } from '@/components/shared/status-badge';
import { useAuth } from '@/components/auth-provider';
import { academicsApi, type Subject } from '@/lib/api/academics';
import { ApiClientError } from '@/lib/api/client';
import { qk } from '@/lib/query-keys';

export default function ClassLevelDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const { hasPermission } = useAuth();
  const queryClient = useQueryClient();
  const canManage = hasPermission('academics.manage');

  const [selectedSubjectIds, setSelectedSubjectIds] = useState<string[]>([]);
  const [nextLevelChoice, setNextLevelChoice] = useState<string>('__none__');

  const levelQuery = useQuery({ queryKey: qk.classLevel(id), queryFn: () => academicsApi.getClassLevel(id) });
  const levelsQuery = useQuery({ queryKey: qk.classLevels, queryFn: () => academicsApi.listClassLevels() });
  const subjectsQuery = useQuery({ queryKey: qk.levelSubjects(id), queryFn: () => academicsApi.levelSubjects(id) });
  const allSubjectsQuery = useQuery({ queryKey: ['subjects', { includeInactive: true }], queryFn: () => academicsApi.listSubjects({ includeInactive: true }) });

  const level = levelQuery.data;
  const subjectIds = new Set<string>((subjectsQuery.data ?? []).map((s) => s.id));

  const saveSubjects = useMutation({
    mutationFn: () => academicsApi.setLevelSubjects(id, selectedSubjectIds),
    onSuccess: () => {
      toast.success('Subjects updated for this level');
      queryClient.invalidateQueries({ queryKey: qk.levelSubjects(id) });
      queryClient.invalidateQueries({ queryKey: qk.classLevels });
      queryClient.invalidateQueries({ queryKey: qk.classLevel(id) });
    },
    onError: (e) => toast.error(e instanceof ApiClientError ? e.message : 'Could not update subjects.'),
  });

  const saveNextLevel = useMutation({
    mutationFn: () => academicsApi.setNextLevel(id, nextLevelChoice === '__none__' ? null : nextLevelChoice),
    onSuccess: () => {
      toast.success('Progression updated');
      queryClient.invalidateQueries({ queryKey: qk.classLevel(id) });
      queryClient.invalidateQueries({ queryKey: qk.classLevels });
    },
    onError: (e) => toast.error(e instanceof ApiClientError ? e.message : 'Could not update progression.'),
  });

  if (levelQuery.isLoading) return <LoadingCards count={3} />;
  if (levelQuery.isError || !level) return <ErrorStateWithRetry onRetry={() => levelQuery.refetch()} />;

  return (
    <div className="space-y-6">
      <PageHeader
        title={level.name}
        description={`Section: ${level.section.replace(/_/g, ' ').toLowerCase()} · Level order ${level.rank}`}
        actions={<StatusBadge status={level.isActive === false ? 'CLOSED' : 'CURRENT'} />}
      />

      <Tabs defaultValue="overview">
        <TabsList>
          <TabsTrigger value="overview">Overview</TabsTrigger>
          <TabsTrigger value="subjects">Subjects</TabsTrigger>
          <TabsTrigger value="progression">Progression</TabsTrigger>
        </TabsList>

        <TabsContent value="overview" className="mt-4 space-y-4">
          <Card>
            <CardHeader><CardTitle className="text-base">Details</CardTitle></CardHeader>
            <CardContent className="grid gap-4 sm:grid-cols-2">
              <div>
                <p className="text-xs text-muted-foreground">Level name</p>
                <p className="text-sm font-medium">{level.name}</p>
              </div>
              <div>
                <p className="text-xs text-muted-foreground">Section</p>
                <p className="text-sm font-medium">{level.section.replace(/_/g, ' ')}</p>
              </div>
              <div>
                <p className="text-xs text-muted-foreground">Level order</p>
                <p className="text-sm font-medium">{level.rank}</p>
              </div>
              <div>
                <p className="text-xs text-muted-foreground">Subjects configured</p>
                <p className="text-sm font-medium">{level.subjectCount ?? (subjectsQuery.data?.length ?? 0)}</p>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="subjects" className="mt-4 space-y-4">
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Subjects for this level</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              {subjectsQuery.isLoading ? (
                <LoadingCards count={2} />
              ) : (subjectsQuery.data ?? []).length === 0 ? (
                <EmptyState title="No subjects configured" description="Add subjects below to make them available for classes in this level." />
              ) : (
                <div className="flex flex-wrap gap-2">
                  {(subjectsQuery.data ?? []).map((s: Subject) => (
                    <Badge key={s.id} variant="secondary">{s.name}{s.code ? ` (${s.code})` : ''}</Badge>
                  ))}
                </div>
              )}

              {canManage ? (
                <div className="space-y-3 border-t pt-4">
                  <p className="text-sm font-medium">Edit subjects</p>
                  <div className="grid max-h-64 gap-2 overflow-y-auto sm:grid-cols-2 lg:grid-cols-3">
                    {(allSubjectsQuery.data ?? []).map((s) => {
                      const current = selectedSubjectIds.length > 0
                        ? selectedSubjectIds.includes(s.id)
                        : subjectIds.has(s.id);
                      return (
                        <label key={s.id} className="flex items-center gap-2 rounded-md border p-2 text-sm">
                          <input
                            type="checkbox"
                            checked={current}
                            onChange={(e) => {
                              setSelectedSubjectIds((prev) => {
                                const base = prev.length > 0 ? prev : Array.from(subjectIds);
                                return e.target.checked ? [...base, s.id] : base.filter((x) => x !== s.id);
                              });
                            }}
                          />
                          {s.name}
                        </label>
                      );
                    })}
                  </div>
                  <Button
                    size="sm"
                    disabled={saveSubjects.isPending}
                    onClick={() => {
                      const base = selectedSubjectIds.length > 0 ? selectedSubjectIds : Array.from(subjectIds);
                      setSelectedSubjectIds(base);
                      saveSubjects.mutate();
                    }}
                  >
                    {saveSubjects.isPending ? 'Saving…' : 'Save subjects'}
                  </Button>
                </div>
              ) : null}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="progression" className="mt-4 space-y-4">
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Next class level</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <p className="text-sm text-muted-foreground">
                Where students in <span className="font-medium text-foreground">{level.name}</span> move next.
                Leaving this unset means students have no automatic next level — it does not mean they graduate.
              </p>
              <div className="flex items-center gap-3 text-sm">
                <span className="rounded-md border px-3 py-1.5 font-medium">{level.name}</span>
                <ArrowRight className="h-4 w-4 text-muted-foreground" aria-hidden />
                <span className="rounded-md border border-primary/40 bg-primary/5 px-3 py-1.5 font-medium">
                  {level.nextLevelName ?? 'Not set'}
                </span>
              </div>
              {canManage ? (
                <div className="flex flex-col gap-2 border-t pt-4 sm:flex-row sm:items-center">
                  <select
                    className="h-9 rounded-md border bg-background px-3 text-sm"
                    value={nextLevelChoice === '__none__' && level.nextClassLevelId ? level.nextClassLevelId : nextLevelChoice}
                    onChange={(e) => setNextLevelChoice(e.target.value)}
                    aria-label="Next class level"
                  >
                    <option value="__none__">Not set</option>
                    {(levelsQuery.data ?? []).filter((l) => l.id !== id).map((l) => (
                      <option key={l.id} value={l.id}>{l.name}</option>
                    ))}
                  </select>
                  <Button size="sm" disabled={saveNextLevel.isPending} onClick={() => saveNextLevel.mutate()}>
                    {saveNextLevel.isPending ? 'Saving…' : 'Save progression'}
                  </Button>
                </div>
              ) : null}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
