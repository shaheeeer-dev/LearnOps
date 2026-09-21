import type { Lesson } from '@/lib/types';

export function LabCredentialsNotice({ credentials }: { credentials: Lesson['labCredentials'] }) {
  if (!credentials) return null;
  return (
    <aside className="mb-5 rounded-2xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-950" aria-label="Lab terminal credentials">
      <p className="font-semibold">Lab sudo password</p>
      <p className="mt-2">User: <code>{credentials.username}</code></p>
      <p>Password: <code className="select-all font-bold">{credentials.password}</code></p>
      <p className="mt-2 leading-6">
        When sudo asks for your password, type it and press Enter. No characters
        appear while you type. This password is only for this practice lab.
      </p>
    </aside>
  );
}
