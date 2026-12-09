'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useQuery } from '@tanstack/react-query';
import { toast } from 'sonner';
import { Loader2, ArrowLeft } from 'lucide-react';
import { PageHeader } from '@/components/shared/page-header';
import { FormSection } from '@/components/shared/form-section';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { studentsApi } from '@/lib/api';
import { academicsApi } from '@/lib/api/academics';
import { ApiClientError } from '@/lib/api/client';
import { qk } from '@/lib/query-keys';

const schema = z.object({
  firstName: z.string().min(1, 'First name is required').max(100),
  lastName: z.string().min(1, 'Last name is required').max(100),
  otherNames: z.string().max(100).optional(),
  gender: z.enum(['MALE', 'FEMALE']).optional(),
  dateOfBirth: z.string().optional(),
  previousSchool: z.string().max(200).optional(),
  medicalNotes: z.string().max(2000).optional(),
  admittedAt: z.string().optional(),
  sessionId: z.string().optional(),
  classLevelId: z.string().optional(),
});

type FormValues = z.infer<typeof schema>;

export default function NewStudentPage() {
  const router = useRouter();
  const [submitError, setSubmitError] = useState<string | null>(null);

  const sessions = useQuery({ queryKey: qk.sessions, queryFn: () => academicsApi.listSessions(), staleTime: 5 * 60_000 });
  const levels = useQuery({ queryKey: qk.classLevels, queryFn: () => academicsApi.listClassLevels(), staleTime: 5 * 60_000 });

  const form = useForm<FormValues>({ resolver: zodResolver(schema), defaultValues: {} });

  async function onSubmit(values: FormValues) {
    setSubmitError(null);
    try {
      const created = await studentsApi.create({
        firstName: values.firstName,
        lastName: values.lastName,
        otherNames: values.otherNames || undefined,
        gender: values.gender || undefined,
        dateOfBirth: values.dateOfBirth || undefined,
        previousSchool: values.previousSchool || undefined,
        medicalNotes: values.medicalNotes || undefined,
        admittedAt: values.admittedAt || undefined,
        sessionId: values.sessionId || undefined,
        classLevelId: values.classLevelId || undefined,
      });
      toast.success('Student created', { description: 'The student record has been saved.' });
      router.push(`/staff/students/${(created as { id: string }).id}`);
    } catch (err) {
      if (err instanceof ApiClientError) {
        setSubmitError(err.message);
      } else {
        setSubmitError('Unable to create the student. Please try again.');
      }
    }
  }

  const err = form.formState.errors;

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <PageHeader
        title="Add student"
        description="Register a new student. An enrollment can be added after saving if no session or class level applies yet."
        secondaryActions={
          <Button variant="ghost" onClick={() => router.back()}>
            <ArrowLeft className="mr-2 h-4 w-4" aria-hidden /> Back
          </Button>
        }
      />

      {submitError ? (
        <div role="alert" className="rounded-md border border-destructive/30 bg-destructive/5 px-3 py-2 text-sm text-destructive">
          {submitError}
        </div>
      ) : null}

      <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6" noValidate>
        <FormSection title="Personal information" description="Basic identity details of the student.">
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="firstName">First name *</Label>
              <Input id="firstName" {...form.register('firstName')} aria-invalid={Boolean(err.firstName)} />
              {err.firstName && <p className="text-xs text-destructive" role="alert">{err.firstName.message}</p>}
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="lastName">Last name *</Label>
              <Input id="lastName" {...form.register('lastName')} aria-invalid={Boolean(err.lastName)} />
              {err.lastName && <p className="text-xs text-destructive" role="alert">{err.lastName.message}</p>}
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="otherNames">Other names</Label>
              <Input id="otherNames" {...form.register('otherNames')} />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="gender">Gender</Label>
              <Select value={form.watch('gender') ?? ''} onValueChange={(v) => form.setValue('gender', v as 'MALE' | 'FEMALE')}>
                <SelectTrigger id="gender"><SelectValue placeholder="Select gender" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="MALE">Male</SelectItem>
                  <SelectItem value="FEMALE">Female</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="dateOfBirth">Date of birth</Label>
              <Input id="dateOfBirth" type="date" {...form.register('dateOfBirth')} />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="admittedAt">Admission date</Label>
              <Input id="admittedAt" type="date" {...form.register('admittedAt')} />
            </div>
          </div>
        </FormSection>

        <FormSection title="Background" description="Previous school and medical notes, if any.">
          <div className="space-y-1.5">
            <Label htmlFor="previousSchool">Previous school</Label>
            <Input id="previousSchool" placeholder="Name of previous school" {...form.register('previousSchool')} />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="medicalNotes">Medical notes</Label>
            <Textarea id="medicalNotes" rows={3} placeholder="Allergies, conditions or medications staff should know about" {...form.register('medicalNotes')} />
          </div>
        </FormSection>

        <FormSection title="Initial academic enrollment" description="Optional now — a class arm can be assigned later from the Enrollments workspace.">
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="sessionId">Academic session</Label>
              <Select value={form.watch('sessionId') ?? ''} onValueChange={(v) => form.setValue('sessionId', v)}>
                <SelectTrigger id="sessionId"><SelectValue placeholder="Select session (optional)" /></SelectTrigger>
                <SelectContent>
                  {(sessions.data ?? []).map((s) => (
                    <SelectItem key={s.id} value={s.id}>{s.name}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="classLevelId">Class level</Label>
              <Select value={form.watch('classLevelId') ?? ''} onValueChange={(v) => form.setValue('classLevelId', v)}>
                <SelectTrigger id="classLevelId"><SelectValue placeholder="Select class level (optional)" /></SelectTrigger>
                <SelectContent>
                  {(levels.data ?? []).map((l) => (
                    <SelectItem key={l.id} value={l.id}>{l.name}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
        </FormSection>

        <div className="flex justify-end gap-3">
          <Button type="button" variant="outline" onClick={() => router.back()}>Cancel</Button>
          <Button type="submit" disabled={form.formState.isSubmitting}>
            {form.formState.isSubmitting ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" aria-hidden /> Saving…
              </>
            ) : (
              'Save student'
            )}
          </Button>
        </div>
      </form>
    </div>
  );
}
