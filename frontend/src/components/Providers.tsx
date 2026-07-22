'use client';

import { usePathname } from 'next/navigation';

import { AuthProvider } from '@/contexts/auth-context';
import { Header } from '@/components/Header';

export function Providers({
  children,
}: {
  children: React.ReactNode;
}) {
  const pathname = usePathname();

  const showHeader = pathname === '/';

  return (
    <AuthProvider>
      {showHeader && <Header />}

      <main className="flex flex-1 flex-col">
        {children}
      </main>
    </AuthProvider>
  );
}