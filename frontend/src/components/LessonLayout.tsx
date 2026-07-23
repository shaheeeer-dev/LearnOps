'use client';

import { ReactNode } from 'react';

interface LessonLayoutProps {
  children: ReactNode;
  sidebar: ReactNode;
}

export function LessonLayout({
  children,
  sidebar,
}: LessonLayoutProps) {
  return (
    <div className="grid gap-8 xl:grid-cols-[minmax(0,1fr)_320px]">
      {/* Main Content */}
      <div className="min-w-0">
        {children}
      </div>

      {/* Right Sidebar */}
      <aside className="sticky top-8 h-fit">
        {sidebar}
      </aside>
    </div>
  );
}