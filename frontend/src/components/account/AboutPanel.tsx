'use client';

import { useEffect, useState } from 'react';
import Image from 'next/image';
import {
  Code2,
  Database,
  Heart,
  Layers3,
  Rocket,
} from 'lucide-react';

import { fetchAppInfo } from '@/lib/api';
import { SettingCard } from './SettingCard';

function Github({ className = 'h-4 w-4' }: { className?: string }) {
  return (
    <svg
      className={className}
      viewBox="0 0 24 24"
      fill="currentColor"
      aria-hidden="true"
    >
      <path
        fillRule="evenodd"
        clipRule="evenodd"
        d="M12 2C6.477 2 2 6.484 2 12.017c0 4.425 2.865 8.18 6.839 9.504.5.092.682-.217.682-.483 0-.237-.008-.868-.013-1.703-2.782.605-3.369-1.343-3.369-1.343-.454-1.158-1.11-1.466-1.11-1.466-.908-.62.069-.608.069-.608 1.003.07 1.53 1.032 1.53 1.032.892 1.53 2.341 1.088 2.91.832.092-.647.35-1.088.636-1.338-2.22-.253-4.555-1.113-4.555-4.951 0-1.093.39-1.988 1.029-2.688-.103-.253-.446-1.272.098-2.65 0 0 .84-.27 2.75 1.026A9.564 9.564 0 0112 6.844c.85.004 1.705.115 2.504.337 1.909-1.296 2.747-1.027 2.747-1.027.546 1.379.202 2.398.1 2.651.64.7 1.028 1.595 1.028 2.688 0 3.848-2.339 4.695-4.566 4.943.359.309.678.92.678 1.855 0 1.338-.012 2.419-.012 2.747 0 .268.18.58.688.482A10.019 10.019 0 0022 12.017C22 6.484 17.522 2 12 2z"
      />
    </svg>
  );
}

const technologies = [
  {
    name: 'Next.js',
    icon: 'nextjs',
  },
  {
    name: 'TypeScript',
    icon: 'typescript',
  },
  {
    name: 'Tailwind CSS',
    icon: 'tailwind',
  },
  {
    name: 'Express',
    icon: 'express',
  },
  {
    name: 'PostgreSQL',
    icon: 'postgres',
  },
  {
    name: 'Docker',
    icon: 'docker',
  },
];

export function AboutPanel() {
  const [appInfo, setAppInfo] = useState<{
    version: string;
    releaseDate: string;
    repository: string;
    documentation: string;
    backend: string;
  } | null>(null);

  useEffect(() => {
    fetchAppInfo()
      .then((info) => setAppInfo(info))
      .catch(() => {
        // Fallback default
        setAppInfo({
          version: '1.0.0',
          releaseDate: '2026-08-20',
          repository: 'https://github.com/shaheeeer-dev/LearnOps',
          documentation: 'https://github.com/shaheeeer-dev/LearnOps#readme',
          backend: 'Express.js + PostgreSQL',
        });
      });
  }, []);

  return (
    <div className="space-y-6">

      {/* ====================================================== */}
      {/* About LearnOps */}
      {/* ====================================================== */}

      <SettingCard
        title="About LearnOps"
        description="LearnOps is more than a learning platform—it's designed to help aspiring DevOps engineers gain practical, real-world experience."
      >

        <div className="rounded-3xl border border-primary-main/10 bg-gradient-to-br from-primary-main/5 via-white to-violet-100/40 p-8">

          <div className="flex items-start gap-5">

            <div className="flex h-16 w-16 items-center justify-center rounded-3xl bg-primary-main/10">

              <Rocket className="h-8 w-8 text-primary-main" />

            </div>

            <div>

              <h3 className="text-2xl font-bold text-zinc-900">
                Learn by Doing.
              </h3>

              <p className="mt-4 max-w-3xl leading-8 text-zinc-600">
                LearnOps combines structured lessons, interactive quizzes,
                real Linux terminals and production-inspired scenarios into
                one platform so learners can understand concepts and apply
                them immediately in a practical environment.
              </p>

            </div>

          </div>

        </div>

      </SettingCard>

      {/* ====================================================== */}
      {/* Features */}
      {/* ====================================================== */}

      <SettingCard
        title="Platform Features"
        description="Everything available inside LearnOps."
      >

        <div className="grid gap-5 md:grid-cols-2">

          {[
            'Structured Learning Paths',
            'Interactive Linux Terminal',
            'Hands-on Labs',
            'Production Scenarios',
            'Progress Tracking',
            'Achievements & XP',
            'Leaderboards',
            'Quiz System',
          ].map((feature) => (

            <div
              key={feature}
              className="flex items-center gap-4 rounded-2xl border border-zinc-200 bg-zinc-50 p-5"
            >

              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary-main/10">

                <Layers3 className="h-5 w-5 text-primary-main" />

              </div>

              <span className="font-medium text-zinc-800">
                {feature}
              </span>

            </div>

          ))}

        </div>

      </SettingCard>

      {/* ====================================================== */}
      {/* Technologies */}
      {/* ====================================================== */}

      <SettingCard
        title="Built With"
        description="Technologies powering LearnOps."
      >

        <div className="grid grid-cols-2 gap-6 md:grid-cols-3">

          {technologies.map((tech) => (

            <div
              key={tech.name}
              className="flex flex-col items-center gap-4 rounded-3xl border border-zinc-200 bg-white p-6 transition hover:-translate-y-1 hover:shadow-md"
            >

              <Image
                src={`https://skillicons.dev/icons?i=${tech.icon}`}
                alt={tech.name}
                width={52}
                height={52}
                unoptimized
              />

              <p className="font-semibold text-zinc-800">
                {tech.name}
              </p>

            </div>

          ))}

        </div>

      </SettingCard>

      {/* ====================================================== */}
      {/* Project */}
      {/* ====================================================== */}

      <SettingCard
        title="Project Information"
        description="General information about this application."
      >

        <div className="grid gap-6 lg:grid-cols-2">

          <div className="rounded-3xl border border-zinc-200 bg-zinc-50 p-6">

            <div className="flex items-center gap-3">

              <Code2 className="h-6 w-6 text-primary-main" />

              <h3 className="font-bold text-zinc-900">
                Version
              </h3>

            </div>

            <p className="mt-4 text-zinc-600">
              v{appInfo?.version ?? '1.0.0'}
            </p>

          </div>

          <div className="rounded-3xl border border-zinc-200 bg-zinc-50 p-6">

            <div className="flex items-center gap-3">

              <Database className="h-6 w-6 text-primary-main" />

              <h3 className="font-bold text-zinc-900">
                Backend
              </h3>

            </div>

            <p className="mt-4 text-zinc-600">
              {appInfo?.backend ?? 'Express.js + PostgreSQL'}
            </p>

          </div>

        </div>

      </SettingCard>

      {/* ====================================================== */}
      {/* Footer */}
      {/* ====================================================== */}

      <div className="rounded-3xl border border-zinc-200 bg-white p-8 text-center shadow-sm">

        <div className="flex justify-center">

          <div className="flex h-16 w-16 items-center justify-center rounded-3xl bg-primary-main/10">

            <Heart className="h-8 w-8 text-primary-main" />

          </div>

        </div>

        <h2 className="mt-5 text-2xl font-bold text-zinc-900">
          Built for Future DevOps Engineers
        </h2>

        <p className="mx-auto mt-4 max-w-2xl leading-7 text-zinc-600">
          LearnOps was created to bridge the gap between learning theory
          and gaining real practical experience through hands-on,
          interactive training.
        </p>

        <a
          href={appInfo?.repository ?? 'https://github.com/shaheeeer-dev/LearnOps'}
          target="_blank"
          rel="noopener noreferrer"
          className="mt-8 inline-flex items-center gap-2 rounded-2xl border border-zinc-200 px-6 py-3 font-medium transition hover:bg-zinc-50"
        >

          <Github className="h-5 w-5" />

          View Project

        </a>

      </div>

    </div>
  );
}