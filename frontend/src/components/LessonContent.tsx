'use client';

import { ReactNode } from 'react';

interface LessonContentProps {
  children: ReactNode;
}

export function LessonContent({
  children,
}: LessonContentProps) {
  return (
    <section className="rounded-3xl border border-zinc-200 bg-white shadow-sm">

      {/* Content */}

      <div className="p-8">
        {children}
      </div>

    </section>
  );
}