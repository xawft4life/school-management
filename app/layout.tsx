import './globals.css';
import type { Metadata } from 'next';
import { Inter } from 'next/font/google';

import { AppProviders } from '@/components/providers';
import { AuthProvider } from '@/components/auth-provider';
import { Toaster } from '@/components/ui/sonner';

const inter = Inter({ subsets: ['latin'] });

export const metadata: Metadata = {
  title: 'SchoolSuite — School Management',
  description: 'Complete school administration: students, academics, finance and communication.',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body className={inter.className}>
        <AppProviders>
          <AuthProvider>{children}</AuthProvider>
          <Toaster position="top-right" richColors />
        </AppProviders>
      </body>
    </html>
  );
}
