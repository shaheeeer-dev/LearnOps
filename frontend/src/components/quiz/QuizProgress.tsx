'use client';

interface QuizProgressProps {
  current: number;
  total: number;
}

export function QuizProgress({
  current,
  total,
}: QuizProgressProps) {
  const percentage = total === 0 ? 0 : (current / total) * 100;

  return (
    <div className="space-y-3">

      <div className="flex items-center justify-between">

        <p className="text-sm font-medium text-zinc-500">
          Question {current} of {total}
        </p>

        <p className="text-sm font-semibold text-primary-main">
          {Math.round(percentage)}%
        </p>

      </div>

      <div className="h-2 overflow-hidden rounded-full bg-zinc-200">

        <div
          className="h-full rounded-full bg-primary-main transition-all duration-500"
          style={{
            width: `${percentage}%`,
          }}
        />

      </div>

    </div>
  );
}