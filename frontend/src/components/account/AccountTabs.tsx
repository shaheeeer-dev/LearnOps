'use client';

import { motion } from 'framer-motion';
import {
  Bell,
  CircleHelp,
  Shield,
  User,
} from 'lucide-react';

type Tab = 'profile' | 'notifications' | 'security' | 'about';

interface AccountTabsProps {
  activeTab: Tab;
  onTabChange: (tab: Tab) => void;
}

const tabs = [
  {
    id: 'profile',
    label: 'Profile',
    icon: User,
  },
  {
    id: 'notifications',
    label: 'Notifications',
    icon: Bell,
  },
  {
    id: 'security',
    label: 'Security',
    icon: Shield,
  },
  {
    id: 'about',
    label: 'About',
    icon: CircleHelp,
  },
] satisfies {
  id: Tab;
  label: string;
  icon: React.ElementType;
}[];

export function AccountTabs({
  activeTab,
  onTabChange,
}: AccountTabsProps) {
  return (
    <div className="mt-8">

      <div className="flex flex-wrap gap-3 rounded-3xl border border-zinc-200 bg-white p-2 shadow-sm">

        {tabs.map((tab) => {
          const Icon = tab.icon;
          const active = activeTab === tab.id;

          return (
            <button
              key={tab.id}
              onClick={() => onTabChange(tab.id)}
              className="relative"
            >

              {active && (

                <motion.div
                  layoutId="account-tab"
                  transition={{
                    type: 'spring',
                    stiffness: 350,
                    damping: 28,
                  }}
                  className="absolute inset-0 rounded-2xl bg-primary-main"
                />

              )}

              <span
                className={`relative z-10 flex items-center gap-2 rounded-2xl px-5 py-3 font-medium transition-all ${
                  active
                    ? 'text-white'
                    : 'text-zinc-600 hover:bg-zinc-100 hover:text-zinc-900'
                }`}
              >

                <Icon className="h-4 w-4" />

                {tab.label}

              </span>

            </button>
          );
        })}

      </div>

    </div>
  );
}