'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { GraduationCap, Eye, EyeOff, Loader2 } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useAuth } from '@/components/auth-provider';
import { ApiClientError } from '@/lib/api/client';

const schema = z.object({
  identifier: z.string().min(1, 'Enter your email, staff ID or registration number'),
  password: z.string().min(1, 'Enter your password'),
});

type FormValues = z.infer<typeof schema>;

export default function LoginPage() {
  const { login } = useAuth();
  const router = useRouter();
  const [showPassword, setShowPassword] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);

  const form = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: { identifier: '', password: '' },
  });

  async function onSubmit(values: FormValues) {
    setSubmitError(null);
    try {
      const user = await login(values.identifier, values.password);
      toast.success('Signed in', { description: 'Welcome back.' });
      const roleCodes = user.roles ?? [];
      const codes = roleCodes.map((r) => (typeof r === 'string' ? r : (r as { code: string }).code));
      const isStaff = codes.some((c) => !['PARENT', 'STUDENT'].includes(c));
      if (codes.includes('PARENT') && !isStaff) router.replace('/parent/dashboard');
      else if (codes.includes('STUDENT') && !isStaff && !codes.includes('PARENT')) router.replace('/student/dashboard');
      else router.replace('/staff/dashboard');
    } catch (err) {
      const message = err instanceof ApiClientError ? err.message : 'Unable to sign in. Please check your details and try again.';
      setSubmitError(message);
    }
  }

  return (
    <div className="flex min-h-screen">
      {/* Decorative panel */}
      <div className="relative hidden w-1/2 flex-col justify-between bg-primary p-10 text-primary-foreground lg:flex">
        <div className="flex items-center gap-2">
          <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-white/15">
            <GraduationCap className="h-6 w-6" aria-hidden />
          </span>
          <span className="text-lg font-semibold">SchoolSuite</span>
        </div>
        <div className="space-y-4">
          <h2 className="text-3xl font-semibold leading-tight">
            One platform for your whole school.
          </h2>
          <p className="max-w-md text-primary-foreground/80">
            Admissions, attendance, results, fees and communication — managed in one place, with the
            right information reaching the right people.
          </p>
        </div>
        <p className="text-xs text-primary-foreground/60">© {new Date().getFullYear()} SchoolSuite</p>
      </div>

      {/* Form panel */}
      <div className="flex w-full items-center justify-center bg-background px-4 py-12 lg:w-1/2">
        <div className="w-full max-w-sm space-y-6">
          <div className="space-y-1.5 text-center lg:text-left">
            <span className="mx-auto mb-4 flex h-10 w-10 items-center justify-center rounded-lg bg-primary text-primary-foreground lg:hidden">
              <GraduationCap className="h-6 w-6" aria-hidden />
            </span>
            <h1 className="text-2xl font-semibold">Welcome back</h1>
            <p className="text-sm text-muted-foreground">
              Sign in with your school account details.
            </p>
          </div>

          {submitError ? (
            <div role="alert" className="rounded-md border border-destructive/30 bg-destructive/5 px-3 py-2 text-sm text-destructive">
              {submitError}
            </div>
          ) : null}

          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4" noValidate>
            <div className="space-y-1.5">
              <Label htmlFor="identifier">Email or ID</Label>
              <Input
                id="identifier"
                autoComplete="username"
                placeholder="you@school.ng · staff ID · reg number"
                aria-invalid={Boolean(form.formState.errors.identifier)}
                {...form.register('identifier')}
              />
              {form.formState.errors.identifier ? (
                <p className="text-xs text-destructive" role="alert">{form.formState.errors.identifier.message}</p>
              ) : null}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="password">Password</Label>
              <div className="relative">
                <Input
                  id="password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="current-password"
                  className="pr-10"
                  aria-invalid={Boolean(form.formState.errors.password)}
                  {...form.register('password')}
                />
                <button
                  type="button"
                  className="absolute right-2 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                  onClick={() => setShowPassword((s) => !s)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
              {form.formState.errors.password ? (
                <p className="text-xs text-destructive" role="alert">{form.formState.errors.password.message}</p>
              ) : null}
            </div>

            <Button type="submit" className="w-full" disabled={form.formState.isSubmitting}>
              {form.formState.isSubmitting ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" aria-hidden /> Signing in…
                </>
              ) : (
                'Sign in'
              )}
            </Button>
          </form>

          <div className="text-center">
            <Link href="/forgot-password" className="text-sm font-medium text-primary hover:underline">
              Forgot your password?
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
