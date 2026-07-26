'use client';

import type { ReactNode } from 'react';

interface SettingCardProps {
  title: string;
  description?: string;
  children: ReactNode;
  action?: ReactNode;
}

export function SettingCard({
  title,
  description,
  children,
  action,
}: SettingCardProps) {
  return (
    <section className="overflow-hidden rounded-3xl border border-zinc-200 bg-white shadow-sm transition-all duration-300 hover:-translate-y-1 hover:shadow-md">

      {/* Header */}

      <div className="flex flex-col gap-4 border-b border-zinc-200 px-8 py-6 sm:flex-row sm:items-center sm:justify-between">

        <div>

          <h2 className="text-xl font-bold text-zinc-900">
            {title}
          </h2>

          {description && (
            <p className="mt-2 text-sm leading-6 text-zinc-500">
              {description}
            </p>
          )}

        </div>

        {action && (
          <div className="shrink-0">
            {action}
          </div>
        )}

      </div>

      {/* Content */}

      <div className="p-8">
        {children}
      </div>

    </section>
  );
}