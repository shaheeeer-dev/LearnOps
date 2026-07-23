'use client';

import Link from 'next/link';

import { useEffect, useMemo, useState } from 'react';
import { AuthGuard } from '@/components/AuthGuard';
import { Sidebar } from '@/components/Sidebar';
import { fetchLessons } from '@/lib/api';
import type { Lesson } from '@/lib/types';
import { Roadmap } from '@/components/Roadmap';

import {
  ArrowRight,
  PlayCircle,
  BookOpen,
  CheckCircle2,
  Lock,
  Clock3,
} from 'lucide-react';


export default function DashboardPage() {
  const [lessons, setLessons] = useState<Lesson[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    fetchLessons()
      .then(setLessons)
      .catch(() => setError('Failed to load lessons'))
      .finally(() => setLoading(false));
  }, []);

  const lockedSlugs = useMemo(() => {
    const completed = new Set(
      lessons
        .filter((l) => l.progress?.status === 'completed')
        .map((l) => l.slug)
    );

    const locked = new Set<string>();

    for (const lesson of lessons) {
      for (const prereq of lesson.prerequisites) {
        if (!completed.has(prereq)) {
          locked.add(lesson.slug);
        }
      }
    }

    return locked;
  }, [lessons]);

  const completedCount = lessons.filter(
    (l) => l.progress?.status === 'completed'
  ).length;

  const progressCount = lessons.filter(
    (l) => l.progress?.status === 'in_progress'
  ).length;

  const lockedCount = lockedSlugs.size;

  const completionPercentage =
    lessons.length > 0
      ? Math.round((completedCount / lessons.length) * 100)
      : 0;

  const stats = [
    {
      title: 'Completed',
      value: completedCount,
      icon: CheckCircle2,
      color: 'bg-emerald-100 text-emerald-600',
    },
    {
      title: 'In Progress',
      value: progressCount,
      icon: Clock3,
      color: 'bg-amber-100 text-amber-600',
    },
    {
      title: 'Locked',
      value: lockedCount,
      icon: Lock,
      color: 'bg-rose-100 text-rose-600',
    },
    {
      title: 'Lessons',
      value: lessons.length,
      icon: BookOpen,
      color: 'bg-primary-main/10 text-primary-main',
    },
  ];
  const nextLesson = useMemo(() => {
    // Resume the lesson already in progress
    const inProgress = lessons.find(
      (lesson) => lesson.progress?.status === 'in_progress'
    );

    if (inProgress) return inProgress;

    // Otherwise find the first unlocked lesson that isn't completed
    const nextUnlocked = lessons.find(
      (lesson) =>
        lesson.progress?.status !== 'completed' &&
        !lockedSlugs.has(lesson.slug)
    );

    if (nextUnlocked) return nextUnlocked;

    // Otherwise fall back to the first lesson
    return lessons[0] ?? null;
  }, [lessons, lockedSlugs]);
  return (
    <AuthGuard>
      <div className="min-h-screen bg-zinc-50">
        <Sidebar />

        <main className="ml-20 min-h-screen px-10 py-10 transition-all duration-300">

          {/* ================= Header ================= */}

          <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-center">

            <div>
              <p className="text-sm font-semibold text-primary-main">
                Welcome back 👋
              </p>

              <h1 className="mt-2 text-4xl font-bold tracking-tight text-zinc-900">
                Continue your DevOps journey.
              </h1>

              <p className="mt-3 max-w-2xl text-zinc-600">
                Pick up where you left off and continue mastering Linux through
                interactive lessons, quizzes and real hands-on labs.
              </p>
            </div>

            <div className="rounded-2xl border border-zinc-200 bg-white px-6 py-4 shadow-sm">
              <p className="text-sm text-zinc-500">
                Overall Progress
              </p>

              <h2 className="mt-1 text-3xl font-bold text-primary-main">
                {completionPercentage}%
              </h2>
            </div>

          </div>

          {/* ================= Continue Learning ================= */}

          <section className="mt-10 overflow-hidden rounded-3xl border border-zinc-200 bg-white shadow-sm">

            <div className="flex flex-col gap-10 p-8 lg:flex-row lg:items-center lg:justify-between">

              <div className="max-w-xl">

                <span className="inline-flex rounded-full bg-primary-main/10 px-4 py-2 text-sm font-medium text-primary-main">
                  Continue Learning
                </span>

                <h2 className="mt-5 text-3xl font-bold text-zinc-900">
                  Linux Fundamentals
                </h2>

                <p className="mt-3 text-zinc-600">
                  Resume where you left off and continue progressing through the Linux curriculum.
                </p>

                <div className="mt-8">

                  <div className="mb-2 flex items-center justify-between text-sm">

                    <span className="font-medium text-zinc-700">
                      {completedCount} of {lessons.length} lessons completed
                    </span>

                    <span className="font-semibold text-primary-main">
                      {completionPercentage}%
                    </span>

                  </div>

                  <div className="h-3 overflow-hidden rounded-full bg-zinc-100">

                    <div
                      className="h-full rounded-full bg-gradient-to-r from-primary-main to-violet-500 transition-all duration-700"
                      style={{
                        width: `${completionPercentage}%`,
                      }}
                    />

                  </div>

                </div>

              </div>

              <Link
                href={nextLesson ? `/lessons/${nextLesson.slug}` : '#'}
                className="group flex items-center gap-3 rounded-2xl bg-primary-main px-7 py-4 font-semibold text-white shadow-lg shadow-primary-main/20 transition hover:-translate-y-1 hover:shadow-xl hover:shadow-primary-main/30"
              >
                <PlayCircle className="h-5 w-5" />

                {completedCount === 0 ? 'Start Learning' : 'Resume Learning'}

                <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
              </Link>

            </div>

          </section>

          {/* ================= Coming Soon ================= */}

          <section className="mt-8 rounded-3xl border border-zinc-800 bg-zinc-900 px-10 py-12 text-white">

  <div className="flex flex-col gap-10 lg:flex-row lg:items-center lg:justify-between">

    {/* Left Content */}

    <div className="max-w-md">

      <span className="rounded-full bg-white/10 px-3 py-1 text-sm font-medium text-zinc-200">
        Coming Soon
      </span>

      <h2 className="mt-4 text-3xl font-bold">
        More DevOps Courses
      </h2>

      <p className="mt-3 text-zinc-400">
        We&apos;re continuously expanding LearnOps with more production-ready
        DevOps technologies.
      </p>

    </div>


    {/* Technologies */}

    <div className="grid grid-cols-3 gap-x-10 gap-y-8">

      {[
          {
            name: "Shell",
            icon: "bash",
          },
          {
            name: "Networking",
            icon: "nginx",
          },
          {
            name: "Git",
            icon: "git",
          },
          {
            name: "Docker",
            icon: "docker",
          },
          {
            name: "Jenkins",
            icon: "jenkins",
          },
          {
            name: "Kubernetes",
            icon: "kubernetes",
          },
          {
            name: "Terraform",
            icon: "terraform",
          },
          {
            name: "AWS",
            icon: "aws",
          },
          {
            name: "Ansible",
            icon: "ansible",
          },
        ].map((course) => (

        <div
          key={course.name}
          className="flex w-24 flex-col items-center gap-3"
        >

          <img
            src={`https://skillicons.dev/icons?i=${course.icon}`}
            alt={course.name}
            width={45}
            height={45}
          />

          <p className="text-sm font-medium text-zinc-200">
            {course.name}
          </p>

        </div>

      ))}

    </div>

  </div>

</section>
          {/* ================= Roadmap ================= */}
                <Roadmap />
        </main>
      </div>
    </AuthGuard>
  );
}
