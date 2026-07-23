'use client';

import { CheckCircle2, XCircle, Trophy, RotateCcw } from 'lucide-react';

interface QuizResultProps {
  score: number;
  total: number;
  passed: boolean;
  xp: number;
  onRetry: () => void;
}

export function QuizResult({
  score,
  total,
  passed,
  xp,
  onRetry,
}: QuizResultProps) {
  const percentage = Math.round((score / total) * 100);

  return (
    <div className="rounded-2xl border border-zinc-200 bg-white p-8 shadow-sm">
      <div className="flex flex-col items-center text-center">
        {passed ? (
          <div className="mb-6 flex h-20 w-20 items-center justify-center rounded-full bg-emerald-100">
            <Trophy className="h-10 w-10 text-emerald-600" />
          </div>
        ) : (
          <div className="mb-6 flex h-20 w-20 items-center justify-center rounded-full bg-red-100">
            <XCircle className="h-10 w-10 text-red-600" />
          </div>
        )}

        <h2 className="text-3xl font-bold text-zinc-900">
          {passed ? 'Quiz Passed!' : 'Quiz Failed'}
        </h2>

        <p className="mt-2 text-zinc-500">
          You scored{" "}
          <span className="font-semibold text-zinc-900">
            {score}/{total}
          </span>{" "}
          ({percentage}%)
        </p>

        {passed ? (
          <div className="mt-6 rounded-xl border border-emerald-200 bg-emerald-50 px-6 py-4">
            <div className="flex items-center justify-center gap-2 text-emerald-700">
              <CheckCircle2 className="h-5 w-5" />
              <span className="font-semibold">
                +{xp} XP Earned
              </span>
            </div>
          </div>
        ) : (
          <div className="mt-6 rounded-xl border border-red-200 bg-red-50 px-6 py-4">
            <p className="text-red-600">
              Score at least 70% to pass this quiz.
            </p>
          </div>
        )}

        <button
          onClick={onRetry}
          className="mt-8 flex items-center gap-2 rounded-xl bg-primary-main px-6 py-3 font-medium text-white transition hover:opacity-90"
        >
          <RotateCcw className="h-4 w-4" />
          Retry Quiz
        </button>
      </div>
    </div>
  );
}