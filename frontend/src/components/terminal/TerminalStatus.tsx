'use client';

import { Activity } from 'lucide-react';

interface TerminalStatusProps {
  sessionId: string | null;
  containerId: string |null;
}

export function TerminalStatus({
  sessionId,
  containerId,
}: TerminalStatusProps) {
  return (
    <div className="grid gap-4 md:grid-cols-2">

      <div className="rounded-xl border border-zinc-800 bg-zinc-900 p-4">

        <div className="mb-2 flex items-center gap-2">

          <Activity
            size={16}
            className="text-emerald-400"
          />

          <span className="font-medium text-white">
            Session
          </span>

        </div>

        <p className="break-all text-sm text-zinc-400">
          {sessionId ?? 'Not running'}
        </p>

      </div>

      <div className="rounded-xl border border-zinc-800 bg-zinc-900 p-4">

        <div className="mb-2 flex items-center gap-2">

          <Activity
            size={16}
            className="text-blue-400"
          />

          <span className="font-medium text-white">
            Container
          </span>

        </div>

        <p className="break-all text-sm text-zinc-400">
          {containerId ?? 'Not created'}
        </p>

      </div>

    </div>
  );
}