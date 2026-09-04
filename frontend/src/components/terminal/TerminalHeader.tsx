'use client';

import { Timer } from './Timer';
import {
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
    <div className="flex flex-wrap items-center justify-between gap-3 border-b border-zinc-800 bg-zinc-900 px-3 py-3 sm:flex-nowrap sm:px-5">

      <div className="flex min-w-0 items-center gap-2 sm:gap-4">

        <div className="flex gap-2">
          <div className="h-3 w-3 rounded-full bg-red-500" />
          <div className="h-3 w-3 rounded-full bg-yellow-500" />
          <div className="h-3 w-3 rounded-full bg-green-500" />
        </div>

        <div className="hidden rounded-full bg-emerald-500/10 px-3 py-1 text-xs font-semibold text-emerald-400 sm:block">
          Ubuntu 24.04
        </div>

        <div className="flex items-center gap-2 rounded-full bg-emerald-500/10 px-2 py-1 text-xs text-emerald-400 sm:px-3">
          <CircleDot size={12} />
          Running
        </div>

        <Timer running />

      </div>

      <div className="flex items-center gap-2 sm:gap-3">

        <button
          onClick={onValidate}
          disabled={validating}
          className="rounded-lg bg-emerald-600 px-3 py-2 text-xs font-medium text-white hover:bg-emerald-500 disabled:opacity-50 sm:px-4 sm:text-sm"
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