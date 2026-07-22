'use client';

import Link from 'next/link';
import Image from 'next/image';
import { useEffect, useRef, useState } from 'react';
import {
  Terminal,
  BadgeCheck,
  BookOpen,
  ChartNoAxesColumn,
  Puzzle,
  Monitor,
} from "lucide-react";

// ========== Custom scroll‑trigger hook ==========
function useInView(options = { threshold: 0.1, triggerOnce: true }) {
  const ref = useRef<HTMLElement>(null);
  const [isInView, setIsInView] = useState(false);

  useEffect(() => {
    const current = ref.current;
    if (!current) return;

    const observer = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) {
        setIsInView(true);
        if (options.triggerOnce) observer.unobserve(current);
      } else if (!options.triggerOnce) {
        setIsInView(false);
      }
    }, options);

    observer.observe(current);
    return () => observer.disconnect();
  }, [options.triggerOnce, options.threshold]);

  return { ref, isInView };
}

// ========== Page Component ==========
export default function HomePage() {
  return (
    <div className="min-h-screen bg-white text-zinc-800">

      {/* ========== HERO (with dark terminal) ========== */}
      <HeroSection />

      {/* ================= TECHNOLOGIES ================= */}
<FadeUpSection>
        <section id="technologies" className="mx-auto max-w-7xl px-6 py-24">
          <div className="text-center">
            <span className="text-sm font-semibold uppercase tracking-wider text-primary-main">
              Why learn with us
            </span>
            <h2 className="mt-2 text-3xl font-bold text-zinc-800 sm:text-4xl">
              Spin Up Safe,{' '}
              <span className="bg-gradient-to-r from-primary-main to-purple-500 bg-clip-text text-transparent">
                Real Practice Environments
              </span>{' '}
              in Seconds
            </h2>
            <p className="mx-auto mt-4 max-w-2xl text-lg text-zinc-600">
              Sandboxed, preconfigured, and ready for real experiments. No setup, no hassle.
            </p>
          </div>

          {/* 5 columns × 2 rows – no borders, just icons + label */}
          <div className="mt-14 grid grid-cols-5 gap-8 md:gap-10">
            {[
              { name: 'Linux', icon: 'linux' },
              { name: 'Docker', icon: 'docker' },
              { name: 'Kubernetes', icon: 'kubernetes' },
              { name: 'Ansible', icon: 'ansible' },
              { name: 'Terraform', icon: 'terraform' },
              { name: 'AWS', icon: 'aws' },
              { name: 'Jenkins', icon: 'jenkins' },
              { name: 'Git', icon: 'git' },
              { name: 'Python', icon: 'python' },
              { name: 'GitHub', icon: 'github' },
            ].map((skill) => (
              <div
                key={skill.name}
                className="group flex flex-col items-center rounded-2xl p-4 transition-all hover:bg-primary-main/5 hover:scale-105"
              >
                <Image
                  src={`https://skillicons.dev/icons?i=${skill.icon}`}
                  alt={skill.name}
                  width={64}
                  height={64}
                  className="h-16 w-16 object-contain transition-transform duration-300 group-hover:scale-110"
                  unoptimized
                />
                <span className="mt-3 text-sm font-medium text-zinc-600 group-hover:text-zinc-800">
                  {skill.name}
                </span>
              </div>
            ))}
          </div>
        </section>
      </FadeUpSection>

      {/* ================= DASHBOARD PREVIEW ================= */}

      <FadeUpSection>
        <section id="dashboard-preview" className="relative overflow-hidden py-28">

          <div className="absolute inset-0 bg-gradient-to-b from-white via-zinc-50/50 to-white" />

          <div className="relative mx-auto max-w-7xl px-6">

            <div className="text-center">

              <span className="inline-flex rounded-full border border-primary-main/20 bg-primary-main/10 px-4 py-2 text-sm font-medium text-primary-main">
                Interactive Platform
              </span>

              <h2 className="mt-6 text-4xl font-bold text-zinc-900 sm:text-5xl">
                Everything you need.
                <span className="block bg-gradient-to-r from-primary-main to-purple-500 bg-clip-text text-transparent">
                  One clean workspace.
                </span>
              </h2>

              <p className="mx-auto mt-6 max-w-2xl text-lg leading-8 text-zinc-600">
                Read lessons, complete labs, answer quizzes and monitor your
                progress without switching between multiple tools.
              </p>

            </div>

            <div className="mt-20 overflow-hidden rounded-[32px] border border-zinc-200 bg-white shadow-2xl">

              {/* Window Header */}

              <div className="flex items-center justify-between border-b border-zinc-200 bg-zinc-50 px-6 py-4">

                <div className="flex gap-2">

                  <span className="h-3 w-3 rounded-full bg-red-500" />
                  <span className="h-3 w-3 rounded-full bg-yellow-500" />
                  <span className="h-3 w-3 rounded-full bg-green-500" />

                </div>

                <span className="text-sm text-zinc-500">
                  LearnOps Dashboard
                </span>

              </div>

              <div className="grid lg:grid-cols-4">

                {/* Sidebar */}

                <div className="border-r border-zinc-200 bg-zinc-50 p-6">

                  <h4 className="font-semibold text-zinc-900">
                    Learning Paths
                  </h4>

                  <div className="mt-6 space-y-3">

                    {[
                      "Linux Basics",
                      "Shell Scripting",
                      "Networking",
                      "Docker",
                      "Git",
                      "Kubernetes",
                    ].map((item, i) => (

                      <div
                        key={item}
                        className={`rounded-xl px-4 py-3 text-sm ${
                          i === 0
                            ? "bg-primary-main text-white"
                            : "bg-white text-zinc-700"
                        }`}
                      >
                        {item}
                      </div>

                    ))}

                  </div>

                </div>

                {/* Lesson */}

                <div className="col-span-2 p-8">

                  <span className="rounded-full bg-primary-main/10 px-3 py-1 text-xs font-semibold text-primary-main">
                    Lesson 3
                  </span>

                  <h3 className="mt-5 text-3xl font-bold text-zinc-900">
                    Linux File Permissions
                  </h3>

                  <p className="mt-5 leading-8 text-zinc-600">
                    Learn how Linux controls access using read, write and execute
                    permissions. Practice using chmod, chown and groups inside a
                    real Ubuntu terminal.
                  </p>

                  <div className="mt-10 rounded-2xl bg-zinc-900 p-6 font-mono text-sm">

                    <p className="text-green-400">
                      $ chmod 755 script.sh
                    </p>

                    <p className="mt-2 text-zinc-400">
                      ✓ Permissions updated successfully.
                    </p>

                    <p className="mt-4 text-green-400">
                      $ ls -l
                    </p>

                    <p className="mt-2 text-zinc-300">
                      -rwxr-xr-x script.sh
                    </p>

                  </div>

                </div>

                {/* Progress */}

                <div className="border-l border-zinc-200 bg-zinc-50 p-8">

                  <h4 className="font-semibold text-zinc-900">
                    Your Progress
                  </h4>

                  <div className="mt-8">

                    <div className="flex justify-between">

                      <span>Completion</span>

                      <span className="font-semibold">
                        72%
                      </span>

                    </div>

                    <div className="mt-3 h-3 rounded-full bg-zinc-200">

                      <div className="h-full w-2/3 rounded-full bg-primary-main" />

                    </div>

                  </div>

                  <div className="mt-10 space-y-6">

                    <div>

                      <h5 className="font-semibold text-zinc-900">
                        Lessons
                      </h5>

                      <p className="text-zinc-500">
                        18 Completed
                      </p>

                    </div>

                    <div>

                      <h5 className="font-semibold text-zinc-900">
                        Labs
                      </h5>

                      <p className="text-zinc-500">
                        36 Completed
                      </p>

                    </div>

                    <div>

                      <h5 className="font-semibold text-zinc-900">
                        Quizzes
                      </h5>

                      <p className="text-zinc-500">
                        14 Passed
                      </p>

                    </div>

                    <button className="mt-6 w-full rounded-xl bg-primary-main py-3 font-semibold text-white">
                      Continue Learning →
                    </button>

                  </div>

                </div>

              </div>

            </div>

          </div>

        </section>
      </FadeUpSection>


      {/* ================= LEARNING PATHS ================= */}

      <FadeUpSection>
        <section id="learning-paths" className="py-28">

          <div className="mx-auto max-w-7xl px-6">

            <div className="text-center">

              <span className="inline-flex rounded-full border border-primary-main/20 bg-primary-main/10 px-4 py-2 text-sm font-medium text-primary-main">
                Structured Curriculum
              </span>

              <h2 className="mt-6 text-4xl font-bold text-zinc-900 sm:text-5xl">
                Learn one skill at a time.
                <span className="block bg-gradient-to-r from-primary-main to-purple-500 bg-clip-text text-transparent">
                  Build real DevOps confidence.
                </span>
              </h2>

              <p className="mx-auto mt-6 max-w-2xl text-lg leading-8 text-zinc-600">
                Follow structured learning paths designed to take you from Linux basics
                to production-ready DevOps skills.
              </p>

            </div>

            <div className="mt-20 grid gap-8 lg:grid-cols-3">

              {[
                {
                  icon: "linux",
                  title: "Linux Essentials",
                  level: "Beginner",
                  lessons: "48",
                  labs: "24",
                  quizzes: "12",
                  duration: "6 Hours",
                  available: true,
                },

                {
                  icon: "docker",
                  title: "Docker",
                  level: "Intermediate",
                  lessons: "32",
                  labs: "18",
                  quizzes: "8",
                  duration: "Coming Soon",
                  available: false,
                },

                {
                  icon: "kubernetes",
                  title: "Kubernetes",
                  level: "Advanced",
                  lessons: "40",
                  labs: "25",
                  quizzes: "10",
                  duration: "Coming Soon",
                  available: false,
                },

              ].map((course) => (

                <div
                  key={course.title}
                  className="group relative overflow-hidden rounded-3xl border border-zinc-200 bg-white p-8 shadow-sm transition-all duration-300 hover:-translate-y-2 hover:border-primary-main/30 hover:shadow-2xl hover:shadow-primary-main/10"
                >

                  <div className="absolute right-0 top-0 h-40 w-40 rounded-full bg-primary-main/5 blur-3xl opacity-0 transition-opacity group-hover:opacity-100" />

                  <div className="relative">

                    <div className="flex items-center justify-between">

                      <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-primary-main/10">

                        <Image
                          src={`https://skillicons.dev/icons?i=${course.icon}`}
                          alt={course.title}
                          width={38}
                          height={38}
                          unoptimized
                        />

                      </div>

                      <span
                        className={`rounded-full px-3 py-1 text-xs font-semibold ${
                          course.available
                            ? "bg-emerald-100 text-emerald-700"
                            : "bg-orange-100 text-orange-700"
                        }`}
                      >
                        {course.available ? "Available" : "Coming Soon"}
                      </span>

                    </div>

                    <h3 className="mt-8 text-2xl font-bold text-zinc-900">
                      {course.title}
                    </h3>

                    <p className="mt-3 text-zinc-600">
                      {course.level}
                    </p>

                    <div className="mt-8 grid grid-cols-2 gap-4">

                      <div className="rounded-2xl bg-zinc-50 p-4">

                        <div className="text-2xl font-bold text-zinc-900">
                          {course.lessons}
                        </div>

                        <div className="text-sm text-zinc-500">
                          Lessons
                        </div>

                      </div>

                      <div className="rounded-2xl bg-zinc-50 p-4">

                        <div className="text-2xl font-bold text-zinc-900">
                          {course.labs}
                        </div>

                        <div className="text-sm text-zinc-500">
                          Labs
                        </div>

                      </div>

                      <div className="rounded-2xl bg-zinc-50 p-4">

                        <div className="text-2xl font-bold text-zinc-900">
                          {course.quizzes}
                        </div>

                        <div className="text-sm text-zinc-500">
                          Quizzes
                        </div>

                      </div>

                      <div className="rounded-2xl bg-zinc-50 p-4">

                        <div className="text-lg font-bold text-zinc-900">
                          {course.duration}
                        </div>

                        <div className="text-sm text-zinc-500">
                          Duration
                        </div>

                      </div>

                    </div>

                    <Link
                      href="/dashboard"
                      className={`mt-8 flex items-center justify-center rounded-xl py-4 font-semibold transition ${
                        course.available
                          ? "bg-primary-main text-white hover:bg-primary-main/90"
                          : "cursor-not-allowed bg-zinc-200 text-zinc-500"
                      }`}
                    >
                      {course.available ? "Start Learning →" : "Coming Soon"}
                    </Link>

                  </div>

                </div>

              ))}

            </div>

          </div>

        </section>
      </FadeUpSection>

      {/* ================= WHY LEARNOPS ================= */}
      <FadeUpSection>
        <section id="why-learnops" className="relative overflow-hidden bg-zinc-50/50 py-28">
          <div className="absolute inset-0 bg-gradient-to-b from-white via-zinc-50/40 to-white" />

          <div className="relative mx-auto max-w-7xl px-6">
            <div className="text-center">
              <span className="inline-flex rounded-full border border-primary-main/20 bg-primary-main/10 px-4 py-2 text-sm font-medium text-primary-main">
                Why LearnOps
              </span>

              <h2 className="mt-6 text-4xl font-bold text-zinc-900 sm:text-5xl">
                Everything you need.
                <span className="block bg-gradient-to-r from-primary-main to-purple-500 bg-clip-text text-transparent">
                  Nothing you don't.
                </span>
              </h2>

              <p className="mx-auto mt-6 max-w-2xl text-lg leading-8 text-zinc-600">
                Learn Linux and DevOps with a structured platform designed around
                practice—not endless videos and scattered documentation.
              </p>
            </div>

            <div className="mt-20 grid gap-8 md:grid-cols-2 lg:grid-cols-3">
              {[
                {
                  title: "Interactive Labs",
                  desc: "Practice inside real Ubuntu environments directly in your browser.",
                  icon: Terminal,
                },
                {
                  title: "Automatic Validation",
                  desc: "Receive instant feedback as the platform checks every task automatically.",
                  icon: BadgeCheck,
                },
                {
                  title: "Structured Learning",
                  desc: "Progress through carefully designed lessons with clear prerequisites.",
                  icon: BookOpen,
                },
                {
                  title: "Track Progress",
                  desc: "Monitor completed lessons, labs, quizzes and your overall learning journey.",
                  icon: ChartNoAxesColumn,
                },
                {
                  title: "Real Challenges",
                  desc: "Solve practical scenarios that reflect real DevOps and Linux workflows.",
                  icon: Puzzle,
                },
                {
                  title: "Open Source",
                  desc: "Built openly so the community can contribute improvements and new content.",
                  icon: Monitor,
                },
              ].map((feature) => {
                const Icon = feature.icon;

                return (
                  <div
                    key={feature.title}
                    className="group relative overflow-hidden rounded-3xl border border-zinc-200 bg-white p-8 shadow-sm transition-all duration-300 hover:-translate-y-2 hover:border-primary-main/30 hover:shadow-2xl hover:shadow-primary-main/10"
                  >
                    <div className="absolute right-0 top-0 h-32 w-32 rounded-full bg-primary-main/5 blur-3xl opacity-0 transition-opacity duration-300 group-hover:opacity-100" />

                    <div className="relative">
                      <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-primary-main/10 transition group-hover:scale-110 group-hover:bg-primary-main group-hover:text-white">
                        <Icon className="h-8 w-8 text-primary-main transition-colors group-hover:text-white" />
                      </div>

                      <h3 className="mt-8 text-xl font-semibold text-zinc-900">
                        {feature.title}
                      </h3>

                      <p className="mt-4 leading-7 text-zinc-600">
                        {feature.desc}
                      </p>

                      <div className="mt-8 flex items-center text-sm font-medium text-primary-main opacity-0 transition-all duration-300 group-hover:translate-x-1 group-hover:opacity-100">
                        Learn More →
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </section>
      </FadeUpSection>


      {/* ========== POSTER SECTION ========== */}
      <FadeUpSection>
        <section className="mx-auto max-w-7xl px-6 pb-24">
          <div className="overflow-hidden rounded-3xl border border-zinc-200 bg-white shadow-lg">
            <Image
              src="/poster.png"
              alt="Start on Web. Continue on Mobile. Keep Learning on the Go."
              width={1200}
              height={400}
              className="h-auto w-full object-cover"
              priority
            />
          </div>
        </section>
      </FadeUpSection>


      {/* ========== FOOTER ========== */}
      <footer className="border-t border-zinc-200 bg-white pt-12 pb-6">
        <div className="mx-auto max-w-7xl px-6">
          <div className="grid gap-10 sm:grid-cols-2 lg:grid-cols-4">
            <div>
              <h4 className="text-sm font-semibold text-zinc-800">About</h4>
              <ul className="mt-4 space-y-2.5 text-sm text-zinc-600">
                <li><Link href="#" className="hover:text-primary-main transition-colors">Our mission</Link></li>
                <li><Link href="#" className="hover:text-primary-main transition-colors">Open source</Link></li>
                <li><Link href="#" className="hover:text-primary-main transition-colors">Contributing</Link></li>
              </ul>
            </div>
            <div>
              <h4 className="text-sm font-semibold text-zinc-800">Learning</h4>
              <ul className="mt-4 space-y-2.5 text-sm text-zinc-600">
                <li><Link href="/dashboard" className="hover:text-primary-main transition-colors">All lessons</Link></li>
                <li><Link href="#" className="hover:text-primary-main transition-colors">Learning paths</Link></li>
                <li><Link href="#" className="hover:text-primary-main transition-colors">Quizzes</Link></li>
              </ul>
            </div>
            <div>
              <h4 className="text-sm font-semibold text-zinc-800">Support</h4>
              <ul className="mt-4 space-y-2.5 text-sm text-zinc-600">
                <li><Link href="#" className="hover:text-primary-main transition-colors">FAQ</Link></li>
                <li><Link href="#" className="hover:text-primary-main transition-colors">Report an issue</Link></li>
                <li><Link href="#" className="hover:text-primary-main transition-colors">Give feedback</Link></li>
              </ul>
            </div>
            <div>
              <h4 className="text-sm font-semibold text-zinc-800">Stay connected</h4>
              <ul className="mt-4 space-y-2.5 text-sm text-zinc-600">
                <li><Link href="https://shaheer-dev.netlify.app/" className="hover:text-primary-main transition-colors">Creator</Link></li>
                <li><Link href="https://www.linkedin.com/in/shaheer-dev/" className="hover:text-primary-main transition-colors">Linkedin</Link></li>
                <li><Link href="https://github.com/shaheeeer-dev" className="hover:text-primary-main transition-colors">GitHub</Link></li>
              </ul>
            </div>
          </div>
          <div className="mt-12 flex flex-col items-center justify-between gap-4 border-t border-zinc-200 pt-8 text-sm text-zinc-500 sm:flex-row">
            <p>© {new Date().getFullYear()} LearnOps. All rights reserved.</p>
            <div className="flex gap-6">
              <Link href="#" className="hover:text-primary-main transition-colors">Privacy</Link>
              <Link href="#" className="hover:text-primary-main transition-colors">Terms</Link>
              <Link href="#" className="hover:text-primary-main transition-colors">Contact</Link>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}

// ========== Helper: fade‑up animation wrapper ==========
function FadeUpSection({ children }: { children: React.ReactNode }) {
  const { ref, isInView } = useInView({ threshold: 0.15, triggerOnce: true });

  return (
    <div
      ref={ref as any}
      className={`transition-all duration-700 ease-out ${
        isInView ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-10'
      }`}
    >
      {children}
    </div>
  );
}

// ========== Hero Section (with dark terminal) ==========
function HeroSection() {
  const { ref, isInView } = useInView({
    threshold: 0.15,
    triggerOnce: true,
  });

  return (
    <section
      id="hero"
      ref={ref as any}
      className={`relative overflow-hidden transition-all duration-700 ${
        isInView
          ? "opacity-100 translate-y-0"
          : "opacity-0 translate-y-10"
      }`}
    >
      {/* Background */}
      <div className="absolute inset-0 -z-10 overflow-hidden">
        <div className="absolute left-1/2 top-20 h-[500px] w-[500px] -translate-x-1/2 rounded-full bg-primary-main/10 blur-[140px]" />

        <div className="absolute left-20 top-60 h-72 w-72 rounded-full bg-blue-500/5 blur-3xl" />

        <div className="absolute right-10 top-32 h-80 w-80 rounded-full bg-purple-500/5 blur-3xl" />

        <div
          className="absolute inset-0 opacity-[0.03]"
          style={{
            backgroundImage:
              "linear-gradient(to right,#000 1px,transparent 1px),linear-gradient(to bottom,#000 1px,transparent 1px)",
            backgroundSize: "50px 50px",
          }}
        />
      </div>

      <div className="mx-auto grid max-w-7xl grid-cols-1 items-center gap-20 px-6 py-24 lg:grid-cols-2">

        {/* LEFT */}

        <div>

          <span className="inline-flex items-center gap-2 rounded-full border border-primary-main/20 bg-primary-main/10 px-4 py-2 text-sm font-medium text-primary-main">
            🚀 Open Source • Interactive DevOps Learning
          </span>

          <h1 className="mt-8 text-5xl font-black leading-tight text-zinc-900 lg:text-7xl">
            Master Linux &
            <span className="block bg-gradient-to-r from-primary-main via-blue-600 to-purple-500 bg-clip-text text-transparent">
              DevOps
            </span>
            through real labs.
          </h1>

          <p className="mt-8 max-w-xl text-lg leading-8 text-zinc-600">
            Learn by doing inside real Ubuntu environments.
            Complete guided lessons, solve quizzes, validate your work,
            and build production-ready skills.
          </p>

          {/* Feature badges */}

          <div className="mt-8 flex flex-wrap gap-3">

            {[
              "Ubuntu Terminal",
              "Auto Validation",
              "No Setup",
              "Free Forever",
            ].map((item) => (
              <div
                key={item}
                className="rounded-full border border-zinc-200 bg-white px-4 py-2 text-sm font-medium text-zinc-700 shadow-sm"
              >
                ✓ {item}
              </div>
            ))}

          </div>

          {/* Buttons */}

          <div className="mt-10 flex flex-wrap gap-4">

            <Link
              href="/register"
              className="rounded-xl bg-primary-main px-8 py-4 font-semibold text-white shadow-lg shadow-primary-main/30 transition hover:-translate-y-1 hover:shadow-xl hover:shadow-primary-main/30"
            >
              Get Started Free →
            </Link>

            <Link
              href="/dashboard"
              className="rounded-xl border border-zinc-300 bg-white px-8 py-4 font-semibold text-zinc-700 transition hover:border-primary-main hover:text-primary-main"
            >
              Browse Courses
            </Link>

          </div>

          {/* Stats */}

          <div className="mt-12 flex gap-10">

            <div>
              <h3 className="text-3xl font-bold text-zinc-900">40+</h3>
              <p className="text-zinc-500">Lessons</p>
            </div>

            <div>
              <h3 className="text-3xl font-bold text-zinc-900">200+</h3>
              <p className="text-zinc-500">Hands-on Labs</p>
            </div>

            <div>
              <h3 className="text-3xl font-bold text-zinc-900">100%</h3>
              <p className="text-zinc-500">Open Source</p>
            </div>

          </div>

        </div>

        {/* RIGHT */}

        <div className="relative">

          <div className="absolute -right-8 -top-8 h-40 w-40 rounded-full bg-primary-main/20 blur-3xl" />

          <div className="relative overflow-hidden rounded-3xl border border-zinc-700 bg-zinc-950 shadow-2xl">

            {/* Terminal header */}

            <div className="flex items-center justify-between border-b border-zinc-800 px-5 py-4">

              <div className="flex gap-2">

                <span className="h-3 w-3 rounded-full bg-red-500" />
                <span className="h-3 w-3 rounded-full bg-yellow-500" />
                <span className="h-3 w-3 rounded-full bg-green-500" />

              </div>

              <span className="text-xs text-zinc-500">
                student@learnops:~
              </span>

            </div>

            {/* Terminal */}

            <div className="space-y-3 p-6 font-mono text-sm">

              <p>
                <span className="text-green-400">$</span>{" "}
                git clone learnops/linux-course
              </p>

              <p className="text-zinc-500">
                Cloning into 'linux-course'...
              </p>

              <p>
                <span className="text-green-400">$</span> cd linux-course
              </p>

              <p>
                <span className="text-green-400">$</span> ./start-lab.sh
              </p>

              <p className="text-blue-400">
                Initializing Ubuntu Environment...
              </p>

              <p className="text-emerald-400">
                ✓ Docker Container Ready
              </p>

              <p className="text-emerald-400">
                ✓ Lesson Loaded
              </p>

              <p className="text-emerald-400">
                ✓ Validation Connected
              </p>

              <p>
                <span className="text-green-400">$</span>{" "}
                <span className="animate-pulse">█</span>
              </p>

            </div>

          </div>

          {/* Floating card */}

          <div className="absolute -bottom-8 -left-10 hidden rounded-2xl border border-zinc-200 bg-white p-5 shadow-xl lg:block">

            <div className="text-sm text-zinc-500">
              Current Progress
            </div>

            <div className="mt-2 text-3xl font-bold text-primary-main">
              68%
            </div>

            <div className="mt-3 h-2 w-40 overflow-hidden rounded-full bg-zinc-200">

              <div className="h-full w-2/3 rounded-full bg-primary-main" />

            </div>

          </div>

        </div>

      </div>
    </section>
  );
}