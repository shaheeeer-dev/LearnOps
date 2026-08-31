import { Suspense } from 'react';
import { AuthForm } from '@/components/AuthForm';

export default function RegisterPage() {
  return (
    <Suspense fallback={<div className="flex h-screen items-center justify-center text-zinc-400">Loading...</div>}>
      <AuthForm mode="register" />
    </Suspense>
  );
}
