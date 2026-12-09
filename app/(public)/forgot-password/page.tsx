'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Loader2, MailCheck, ArrowLeft } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { authApi } from '@/lib/api';
import { ApiClientError } from '@/lib/api/client';

const schema = z.object({
  identifier: z.string().min(1, 'Enter your email or registration number'),
  childRegNo: z.string().optional(),
});

type FormValues = z.infer<typeof schema>;

export default function ForgotPasswordPage() {
  const [submitted, setSubmitted] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const form = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: { identifier: '', childRegNo: '' },
  });

  async function onSubmit(values: FormValues) {
    setError(null);
    try {
      await authApi.forgotPassword(values.identifier, values.childRegNo);
      setSubmitted(true);
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : 'Unable to submit the request. Please try again.');
    }
  }

  if (submitted) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background px-4">
        <div className="w-full max-w-sm space-y-4 text-center">
          <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-emerald-50">
            <MailCheck className="h-6 w-6 text-emerald-600" aria-hidden />
          </span>
          <h1 className="text-2xl font-semibold">Request received</h1>
          <p className="text-sm text-muted-foreground">
            If this account matches a parent/guardian record, a password reset link will be sent to the
            email address on file. Please check your inbox — including the spam folder.
          </p>
          <p className="text-sm text-muted-foreground">
            Staff and students: password changes are handled by the school administrator. Please contact
            the school office for assistance.
          </p>
          <Button asChild variant="outline" className="w-full">
            <Link href="/login"><ArrowLeft className="mr-2 h-4 w-4" aria-hidden /> Back to sign in</Link>
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4">
      <div className="w-full max-w-sm space-y-6">
        <div className="space-y-1.5 text-center">
          <h1 className="text-2xl font-semibold">Reset your password</h1>
          <p className="text-sm text-muted-foreground">
            Parents and guardians can request a reset link below. Staff and students should contact the
            school administrator for password assistance.
          </p>
        </div>

        {error ? (
          <div role="alert" className="rounded-md border border-destructive/30 bg-destructive/5 px-3 py-2 text-sm text-destructive">
            {error}
          </div>
        ) : null}

        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4" noValidate>
          <div className="space-y-1.5">
            <Label htmlFor="identifier">Email or registration number</Label>
            <Input
              id="identifier"
              autoComplete="username"
              placeholder="you@example.com or reg number"
              {...form.register('identifier')}
            />
            {form.formState.errors.identifier ? (
              <p className="text-xs text-destructive" role="alert">{form.formState.errors.identifier.message}</p>
            ) : null}
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="childRegNo">
              Child&apos;s registration number <span className="font-normal text-muted-foreground">(optional, helps verification)</span>
            </Label>
            <Input id="childRegNo" placeholder="e.g. SMS/2024/0123" {...form.register('childRegNo')} />
          </div>
          <Button type="submit" className="w-full" disabled={form.formState.isSubmitting}>
            {form.formState.isSubmitting ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" aria-hidden /> Submitting…
              </>
            ) : (
              'Send reset link'
            )}
          </Button>
        </form>

        <div className="text-center">
          <Link href="/login" className="inline-flex items-center gap-1 text-sm font-medium text-primary hover:underline">
            <ArrowLeft className="h-4 w-4" aria-hidden /> Back to sign in
          </Link>
        </div>
      </div>
    </div>
  );
}
