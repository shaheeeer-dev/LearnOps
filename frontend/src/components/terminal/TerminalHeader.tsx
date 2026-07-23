'use client';

import { Timer } from './Timer';
import {
  CheckCircle2,
  Square,
  CircleDot,
} from 'lucide-react';

interface TerminalHeaderProps {
  validating: boolean;
  onValidate: () => void;
  onStop: () => void;
}

export function TerminalHeader({
  validating,
  onValidate,
  onStop,
}: TerminalHeaderProps) {
  return (
    <div className="flex items-center justify-between border-b border-zinc-800 bg-zinc-900 px-5 py-3">

      <div className="flex items-center gap-4">

        <div className="flex gap-2">
          <div className="h-3 w-3 rounded-full bg-red-500" />
          <div className="h-3 w-3 rounded-full bg-yellow-500" />
          <div className="h-3 w-3 rounded-full bg-green-500" />
        </div>

        <div className="rounded-full bg-emerald-500/10 px-3 py-1 text-xs font-semibold text-emerald-400">
          Ubuntu 24.04
        </div>

        <div className="flex items-center gap-2 rounded-full bg-emerald-500/10 px-3 py-1 text-xs text-emerald-400">
          <CircleDot size={12} />
          Running
        </div>

        <Timer running />

      </div>

      <div className="flex items-center gap-3">

        <button
          onClick={onValidate}
          disabled={validating}
          className="rounded-lg bg-emerald-600 px-4 py-2 text-sm font-medium text-white hover:bg-emerald-500 disabled:opacity-50"
        >
          {validating ? 'Checking...' : 'Check Solution'}
        </button>

        <button
          onClick={onStop}
          className="rounded-lg bg-red-600 p-2 text-white hover:bg-red-500"
        >
          <Square size={18} />
        </button>

      </div>

    </div>
  );
}