'use client';

import { useMutation, useQuery } from '@tanstack/react-query';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { zodResolver } from '@hookform/resolvers/zod';
import { ArrowLeft } from 'lucide-react';
import { toast } from 'sonner';
import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Checkbox } from '@/components/ui/checkbox';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { PageHeader } from '@/components/shared/page-header';
import { Field } from '@/components/shared/field';
import { ApiClientError } from '@/lib/api/client';
import { academicsApi } from '@/lib/api/academics';
import { staffApi, rolesApi } from '@/lib/api/resources';
import { qk } from '@/lib/query-keys';

import type { Department } from '@/lib/api/academics';

const DESIGNATIONS = [
  'PRINCIPAL', 'VICE_PRINCIPAL', 'TEACHER', 'HEAD_OF_DEPARTMENT', 'BURSAR',
  'ACCOUNTANT', 'FINANCE_OFFICER', 'CASHIER', 'SECRETARY', 'REGISTRAR',
  'ADMINISTRATIVE_OFFICER', 'ADMINISTRATOR', 'EXAM_OFFICER', 'ADMISSIONS_OFFICER',
  'LAB_TECHNICIAN', 'MAINTENANCE', 'LIBRARIAN', 'SCHOOL_COUNSELLOR', 'SCHOOL_NURSE',
  'IT_SUPPORT', 'SECURITY', 'DRIVER', 'CLEANER', 'OTHER',
] as const;

const schema = z.object({
  firstName: z.string().trim().min(1, 'First name is required').max(100),
  lastName: z.string().trim().min(1, 'Last name is required').max(100),
  type: z.enum(['TEACHING', 'NON_TEACHING']),
  designation: z.enum(DESIGNATIONS),
  jobTitle: z.string().trim().max(120).optional(),
  departmentId: z.string().optional(),
  phone: z.string().trim().optional(),
  email: z.string().trim().email('Enter a valid email').optional().or(z.literal('')),
  dateJoined: z.string().optional(),
  createLogin: z.boolean(),
  roleIds: z.array(z.string()),
});

type FormValues = z.infer<typeof schema>;

export default function NewStaffPage() {
  const router = useRouter();
  const [tempPassword, setTempPassword] = useState<string | null>(null);

  const departmentsQuery = useQuery({ queryKey: qk.departments, queryFn: () => academicsApi.listDepartments() });
  const rolesQuery = useQuery({ queryKey: qk.roles, queryFn: () => rolesApi.list() });

  const form = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: {
      type: 'TEACHING',
      designation: 'TEACHER',
      createLogin: false,
      roleIds: [],
    },
  });

  const createLogin = form.watch('createLogin');

  const mutation = useMutation({
    mutationFn: (values: FormValues) =>
      staffApi.create({
        firstName: values.firstName,
        lastName: values.lastName,
        type: values.type,
        designation: values.designation,
        jobTitle: values.jobTitle || undefined,
        departmentId: values.departmentId || undefined,
        phone: values.phone || undefined,
        email: values.email || undefined,
        dateJoined: values.dateJoined || undefined,
        createLogin: values.createLogin,
        roleIds: values.createLogin && values.roleIds.length > 0 ? values.roleIds : undefined,
      }),
    onSuccess: (created) => {
      toast.success('Staff member created');
      if (created.temporaryPassword) setTempPassword(created.temporaryPassword);
      else router.push(`/staff/staff-directory/${created.id}`);
    },
    onError: (error) => {
      toast.error(error instanceof ApiClientError ? error.message : 'Could not create the staff member.');
    },
  });

  if (tempPassword) {
    return (
      <div className="mx-auto max-w-lg space-y-6 py-10">
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Staff member created</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4 text-sm">
            <p>Share this one-time temporary password with the staff member. They will be asked to change it at first sign-in.</p>
            <p className="rounded-md bg-muted px-3 py-2 font-mono text-base font-semibold">{tempPassword}</p>
            <div className="flex gap-2">
              <Button
                onClick={() => {
                  const createdId = form.formState.defaultValues?.firstName;
                  router.push('/staff/staff-directory');
                  void createdId;
                }}
              >
                Go to staff directory
              </Button>
              <Button variant="outline" onClick={() => setTempPassword(null)}>Back</Button>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div>
        <Button variant="ghost" size="sm" asChild className="mb-3 -ml-2">
          <Link href="/staff/staff-directory"><ArrowLeft className="mr-1.5 h-4 w-4" aria-hidden /> Staff directory</Link>
        </Button>
        <PageHeader title="Add staff" description="Register a new staff member and optionally create their login." />
      </div>

      <form onSubmit={form.handleSubmit((v) => mutation.mutate(v))} className="space-y-6">
        <Card>
          <CardHeader><CardTitle className="text-base">Personal information</CardTitle></CardHeader>
          <CardContent className="grid gap-4 sm:grid-cols-2">
            <Field label="First name" required error={form.formState.errors.firstName?.message}>
              <Input {...form.register('firstName')} aria-invalid={Boolean(form.formState.errors.firstName)} />
            </Field>
            <Field label="Last name" required error={form.formState.errors.lastName?.message}>
              <Input {...form.register('lastName')} aria-invalid={Boolean(form.formState.errors.lastName)} />
            </Field>
            <Field label="Phone">
              <Input type="tel" {...form.register('phone')} />
            </Field>
            <Field label="Email">
              <Input type="email" {...form.register('email')} />
            </Field>
          </CardContent>
        </Card>

        <Card>
          <CardHeader><CardTitle className="text-base">Employment</CardTitle></CardHeader>
          <CardContent className="grid gap-4 sm:grid-cols-2">
            <Field label="Staff type" required>
              <Select value={form.watch('type')} onValueChange={(v) => form.setValue('type', v as FormValues['type'])}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="TEACHING">Teaching</SelectItem>
                  <SelectItem value="NON_TEACHING">Non-teaching</SelectItem>
                </SelectContent>
              </Select>
            </Field>
            <Field label="Designation" required>
              <Select value={form.watch('designation')} onValueChange={(v) => form.setValue('designation', v as FormValues['designation'])}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  {DESIGNATIONS.map((d) => (
                    <SelectItem key={d} value={d}>{titleCase(d)}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </Field>
            <Field label="Job title">
              <Input {...form.register('jobTitle')} />
            </Field>
            <Field label="Department">
              <Select value={form.watch('departmentId') || '__none__'} onValueChange={(v) => form.setValue('departmentId', v === '__none__' ? undefined : v)}>
                <SelectTrigger><SelectValue placeholder="Select department" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="__none__">No department</SelectItem>
                  {(departmentsQuery.data ?? []).map((d: Department) => (
                    <SelectItem key={d.id} value={d.id}>{d.name}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </Field>
            <Field label="Date joined">
              <Input type="date" {...form.register('dateJoined')} />
            </Field>
          </CardContent>
        </Card>

        <Card>
          <CardHeader><CardTitle className="text-base">Account access</CardTitle></CardHeader>
          <CardContent className="space-y-4">
            <label className="flex items-center gap-2 text-sm">
              <Checkbox
                checked={createLogin}
                onCheckedChange={(c) => form.setValue('createLogin', c === true)}
                aria-label="Create a login account"
              />
              Create a login account (requires email or phone)
            </label>

            {createLogin ? (
              <div className="space-y-2">
                <Label>Application roles</Label>
                <div className="grid gap-2 sm:grid-cols-2">
                  {(rolesQuery.data ?? []).map((r) => (
                    <label key={r.id} className="flex items-center gap-2 rounded-md border p-2.5 text-sm">
                      <input
                        type="checkbox"
                        checked={form.watch('roleIds').includes(r.id)}
                        onChange={(e) => {
                          const current = form.getValues('roleIds');
                          form.setValue('roleIds', e.target.checked ? [...current, r.id] : current.filter((id) => id !== r.id));
                        }}
                        aria-label={`Assign ${r.name} role`}
                      />
                      {r.name}
                    </label>
                  ))}
                </div>
                <p className="text-xs text-muted-foreground">Select at least one role when creating a login.</p>
              </div>
            ) : null}
          </CardContent>
        </Card>

        <div className="flex gap-3">
          <Button type="submit" disabled={mutation.isPending}>
            {mutation.isPending ? 'Creating…' : 'Create staff member'}
          </Button>
          <Button type="button" variant="outline" onClick={() => router.push('/staff/staff-directory')}>
            Cancel
          </Button>
        </div>
      </form>
    </div>
  );
}

function titleCase(value: string): string {
  return value
    .toLowerCase()
    .split('_')
    .map((p) => p.charAt(0).toUpperCase() + p.slice(1))
    .join(' ');
}
