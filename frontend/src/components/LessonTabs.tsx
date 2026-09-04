'use client';

import { Lock } from 'lucide-react';

type Tab = 'learn' | 'quiz' | 'lab' | 'scenarios';

interface LessonTabsProps {
  activeTab: Tab;
  locked: boolean;
  isGuest?: boolean;
  onChange: (tab: Tab) => void;
}

const tabs: { id: Tab; label: string }[] = [
  { id: 'learn', label: 'Learn' },
  { id: 'quiz', label: 'Quiz' },
  { id: 'lab', label: 'Lab' },
  { id: 'scenarios', label: 'Scenarios' },
];

export function LessonTabs({
  activeTab,
  locked,
  isGuest = false,
  onChange,
}: LessonTabsProps) {
  return (
    <nav className="mt-8 overflow-x-auto border-b border-zinc-200">
      <div className="flex min-w-max gap-6 sm:gap-8">
        {tabs.map((tab) => {
          const isInteractiveTab = tab.id !== 'learn';
          const isTabLocked = (locked || isGuest) && isInteractiveTab;
          const active = activeTab === tab.id;

          return (
            <button
              key={tab.id}
              onClick={() => onChange(tab.id)}
              className={`relative flex items-center gap-1.5 pb-4 text-sm font-semibold transition-all duration-200 ${active
                  ? 'text-primary-main'
                  : 'text-zinc-500 hover:text-zinc-900'
                }`}
            >
              <span>{tab.label}</span>
              {isTabLocked && (
                <span className="inline-flex items-center rounded-full bg-amber-50 px-1.5 py-0.5 text-xs text-amber-600 border border-amber-200">
                  <Lock className="h-3 w-3" />
                </span>
              )}

              {active && (
                <span className="absolute bottom-0 left-0 h-[3px] w-full rounded-full bg-primary-main" />
              )}
            </button>
          );
        })}
      </div>
    </nav>
  );
}