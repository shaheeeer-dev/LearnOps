'use client';

import { useEffect } from 'react';
import { createPortal } from 'react-dom';
import {
  CheckCircle2,
  XCircle,
  AlertTriangle,
  ChevronDown,
  Terminal,
  X,
} from 'lucide-react';

import type { ValidationTask } from '@/lib/types';

interface ValidationPanelProps {
  output: string | null;
  tasks: ValidationTask[];
  passed: boolean | null;
  onClose: () => void;
}

export function ValidationPanel({
  output,
  tasks,
  passed,
  onClose,
}: ValidationPanelProps) {
  // Close on Escape, like every other modal in a real product.
  useEffect(() => {
    if (!output) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [output, onClose]);

  if (!output) return null;

  const passedCount = tasks.filter((task) => task.passed).length;

  // document doesn't exist during SSR — this component only ever mounts
  // after a client-side validation run, but guard anyway.
  if (typeof document === 'undefined') return null;

  return createPortal(
    <div className="fixed inset-0 z-50 flex items-center justify-center p-6">
      {/* ================================================= */}
      {/* Scrim — sits over the whole lab (objectives + terminal), */}
      {/* not just the terminal panel.                              */}
      {/* ================================================= */}
      <div
        className="absolute inset-0 bg-zinc-900/50 backdrop-blur-sm"
        onClick={onClose}
        aria-hidden="true"
      />

      {/* ================================================= */}
      {/* Modal card */}
      {/* ================================================= */}
      <div
        role="dialog"
        aria-modal="true"
        className="relative flex max-h-[85vh] w-full max-w-xl flex-col overflow-hidden rounded-[32px] border border-white/20 bg-white/85 shadow-2xl backdrop-blur-3xl"
      >
        {/* Status header */}
        <div
          className={`relative shrink-0 px-8 pb-6 pt-8 ${
            passed ? 'bg-emerald-50/60' : 'bg-amber-50/60'
          }`}
        >
          <button
            onClick={onClose}
            aria-label="Close"
            className="absolute right-5 top-5 rounded-full p-1.5 text-zinc-400 transition hover:bg-white/70 hover:text-zinc-700"
          >
            <X className="h-4 w-4" />
          </button>

          <div className="flex flex-col items-center text-center">
            <div
              className={`flex h-16 w-16 items-center justify-center rounded-full ${
                passed ? 'bg-emerald-100' : 'bg-amber-100'
              }`}
            >
              {passed ? (
                <CheckCircle2 className="h-8 w-8 text-emerald-600" />
              ) : (
                <AlertTriangle className="h-8 w-8 text-amber-600" />
              )}
            </div>

            <h2 className="mt-4 text-xl font-bold text-zinc-900">
              {passed ? 'Lab Completed' : 'Not Quite Yet'}
            </h2>

            <p className="mt-1 text-sm text-zinc-600">
              {passedCount} of {tasks.length} checks passed
            </p>
          </div>
        </div>

        {/* ================================================= */}
        {/* Task checklist */}
        {/* ================================================= */}
        <div className="min-h-0 flex-1 overflow-y-auto px-6 py-5">
          <div className="space-y-2">
            {tasks.map((task) => (
              <div
                key={task.id}
                className="flex items-start gap-3 rounded-2xl border border-zinc-200/70 bg-white/60 px-4 py-3"
              >
                {task.passed ? (
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
                ) : (
                  <XCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-500" />
                )}

                <div className="min-w-0">
                  <p className="text-sm font-medium text-zinc-900">
                    {task.description}
                  </p>
                  {task.message && (
                    <p className="mt-0.5 text-xs leading-5 text-zinc-500">
                      {task.message}
                    </p>
                  )}
                </div>
              </div>
            ))}
          </div>

          {/* Raw logs — collapsed by default, dark to echo the terminal */}
          <details className="group mt-4 overflow-hidden rounded-2xl border border-zinc-200/70">
            <summary className="flex cursor-pointer list-none items-center justify-between gap-2 px-4 py-3 text-xs font-medium text-zinc-500 transition hover:text-zinc-700">
              <span className="flex items-center gap-2">
                <Terminal className="h-3.5 w-3.5" />
                Raw validator output
              </span>
              <ChevronDown className="h-3.5 w-3.5 transition-transform duration-200 group-open:rotate-180" />
            </summary>
            <pre className="max-h-48 overflow-auto border-t border-zinc-200/70 bg-zinc-950 p-4 text-[11px] leading-5 text-zinc-300">
              {output}
            </pre>
          </details>
        </div>

        {/* ================================================= */}
        {/* Footer */}
        {/* ================================================= */}
        <div className="shrink-0 border-t border-zinc-200/70 bg-white/50 px-6 py-4">
          <button
            onClick={onClose}
            className="w-full rounded-2xl bg-primary-main py-3 text-sm font-semibold text-white transition hover:scale-[1.01]"
          >
            {passed ? 'Continue' : 'Back to Lab'}
          </button>
        </div>
      </div>
    </div>,
    document.body
  );
}