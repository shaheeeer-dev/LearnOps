'use client';

import { useEffect, useState } from 'react';
import { Clock3 } from 'lucide-react';

interface TimerProps {
  running: boolean;
}

export function Timer({ running }: TimerProps) {
  const [seconds, setSeconds] = useState(0);

  useEffect(() => {
    if (!running) return;

    const interval = setInterval(() => {
      setSeconds((prev) => prev + 1);
    }, 1000);

    return () => clearInterval(interval);
  }, [running]);

  const hrs = Math.floor(seconds / 3600)
    .toString()
    .padStart(2, '0');

  const mins = Math.floor((seconds % 3600) / 60)
    .toString()
    .padStart(2, '0');

  const secs = (seconds % 60)
    .toString()
    .padStart(2, '0');

  return (
    <div className="flex items-center gap-2 rounded-lg border border-zinc-700 bg-zinc-900 px-3 py-2 text-sm font-medium text-zinc-300">
      <Clock3 size={16} />
      {hrs}:{mins}:{secs}
    </div>
  );
}