'use client';

import { AuthProvider } from '@/contexts/auth-context';
import { Header } from '@/components/Header';

export function Providers({ children }: { children: React.ReactNode }) {
  return (
    <AuthProvider>
      <Header />
      <main className="flex flex-1 flex-col">{children}</main>
    </AuthProvider>
  );
}
