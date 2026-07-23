'use client';

type Tab = 'learn' | 'quiz' | 'lab' | 'scenarios';

interface LessonTabsProps {
  activeTab: Tab;
  locked: boolean;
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
  onChange,
}: LessonTabsProps) {
  return (
    <nav className="mt-8 border-b border-zinc-200">

      <div className="flex gap-8">

        {tabs.map((tab) => {

          const disabled = locked && tab.id !== 'learn';
          const active = activeTab === tab.id;

          return (

            <button
              key={tab.id}
              disabled={disabled}
              onClick={() => onChange(tab.id)}
              className={`relative pb-4 text-sm font-semibold transition-all duration-200

              ${
                active
                  ? 'text-primary-main'
                  : 'text-zinc-500 hover:text-zinc-900'
              }

              ${
                disabled
                  ? 'cursor-not-allowed opacity-40'
                  : ''
              }`}
            >

              {tab.label}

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