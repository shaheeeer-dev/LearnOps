'use client';

import { Suspense, useEffect } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { storeToken } from '@/lib/api';
import { useAuth } from '@/contexts/auth-context';

function CallbackHandler() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const { refreshUser } = useAuth();

  useEffect(() => {
    const token = searchParams.get('token');
    const status = searchParams.get('status');

    if (token) {
      storeToken(token);
      refreshUser().then(() => {
        if (status === 'github_linked') {
          router.replace('/settings?tab=profile&status=github_linked');
        } else {
          router.replace('/dashboard');
        }
      });
    } else {
      router.replace('/login?error=oauth_failed');
    }
  }, [searchParams, router, refreshUser]);

  return (
    <div className="flex flex-1 items-center justify-center">
      <p className="text-zinc-400">Completing sign in...</p>
    </div>
  );
}

export default function AuthCallbackPage() {
  return (
    <Suspense
      fallback={
        <div className="flex flex-1 items-center justify-center">
          <p className="text-zinc-400">Loading...</p>
        </div>
      }
    >
      <CallbackHandler />
    </Suspense>
  );
}
