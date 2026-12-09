'use client';

import Link from 'next/link';
import { ArrowLeft, Info } from 'lucide-react';
import { Button } from '@/components/ui/button';

export default function ResetPasswordPage() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4">
      <div className="w-full max-w-sm space-y-4 text-center">
        <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-sky-50">
          <Info className="h-6 w-6 text-sky-600" aria-hidden />
        </span>
        <h1 className="text-2xl font-semibold">Password resets are handled by the school</h1>
        <div className="space-y-2 text-sm text-muted-foreground">
          <p>
            This school does not use self-service reset links. Instead:
          </p>
          <ul className="list-disc space-y-1 text-left">
            <li>
              <span className="font-medium text-foreground">Parents and guardians:</span> submit a password
              request on the forgot-password page. The school administrator will review it and set a new
              password for you.
            </li>
            <li>
              <span className="font-medium text-foreground">Staff and students:</span> contact the school
              administrator directly for password assistance.
            </li>
          </ul>
        </div>
        <Button asChild variant="outline" className="w-full">
          <Link href="/forgot-password"><ArrowLeft className="mr-2 h-4 w-4" aria-hidden /> Go to password request</Link>
        </Button>
      </div>
    </div>
  );
}
