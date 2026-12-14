'use client';

import Link from 'next/link';
import Image from 'next/image';
import { useEffect, useRef, useState, useLayoutEffect } from 'react';
import {
    Terminal,
    BadgeCheck,
    BookOpen,
    ChartNoAxesColumn,
    Puzzle,
    ArrowRight,
} from "lucide-react";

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

// ========== Custom scroll‑trigger hook ==========
function useInView<T extends HTMLElement = HTMLDivElement>(options = { threshold: 0.1, triggerOnce: true }) {
    const ref = useRef<T>(null);
    const [isInView, setIsInView] = useState(false);

    const { triggerOnce, threshold } = options;

    useEffect(() => {
        const current = ref.current;
        if (!current) return;

        const observer = new IntersectionObserver(([entry]) => {
            if (entry.isIntersecting) {
                setIsInView(true);
                if (triggerOnce) observer.unobserve(current);
            } else if (!triggerOnce) {
                setIsInView(false);
            }
        }, { threshold });

        observer.observe(current);
        return () => observer.disconnect();
    }, [triggerOnce, threshold]);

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
                <section id="technologies" className="mx-auto max-w-7xl px-4 py-16 sm:px-6 sm:py-24">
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
                    <div className="mt-10 grid grid-cols-2 gap-4 sm:grid-cols-5 sm:gap-8 md:gap-10">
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

            {/* ================= DASHBOARD PREVIEW (SCALED) ================= */}
            <FadeUpSection>
                <section id="dashboard-preview" className="relative overflow-hidden py-16 sm:py-28">
                    <div className="absolute inset-0 bg-gradient-to-b from-white via-zinc-50/50 to-white" />

                    <div className="relative mx-auto max-w-7xl px-4 sm:px-6">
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

                        {/* ——— Responsive Dashboard Preview (scaled, not scrolled) ——— */}
                        <DashboardPreview />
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
                                                className={`rounded-full px-3 py-1 text-xs font-semibold ${course.available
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
                                            className={`mt-8 flex items-center justify-center rounded-xl py-4 font-semibold transition ${course.available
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
                                    Nothing you don&apos;t.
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
                                    href: "/dashboard",
                                    desc: "Practice inside real Ubuntu environments directly in your browser.",
                                    icon: Terminal,
                                },
                                {
                                    title: "Automatic Validation",
                                    href: "/faq",
                                    desc: "Receive instant feedback as the platform checks every task automatically.",
                                    icon: BadgeCheck,
                                },
                                {
                                    title: "Structured Learning",
                                    href: "/dashboard#learning-journey",
                                    desc: "Progress through carefully designed lessons with clear prerequisites.",
                                    icon: BookOpen,
                                },
                                {
                                    title: "Track Progress",
                                    href: "/progress",
                                    desc: "Monitor completed lessons, labs, quizzes and your overall learning journey.",
                                    icon: ChartNoAxesColumn,
                                },
                                {
                                    title: "Real Challenges",
                                    href: "/dashboard",
                                    desc: "Solve practical scenarios that reflect real DevOps and Linux workflows.",
                                    icon: Puzzle,
                                },
                                {
                                    title: "Open Source",
                                    href: "/open-source",
                                    desc: "Built openly so the community can contribute improvements and new content.",
                                    icon: Github,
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
                                            <Link href={feature.href} aria-label={`Learn more about ${feature.title}`} className="mt-8 inline-flex items-center text-sm font-medium text-primary-main transition-transform hover:translate-x-1 focus-visible:outline-2 focus-visible:outline-offset-4">
                                                Learn More →
                                            </Link>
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
            <footer className="border-t border-zinc-800 bg-zinc-900 pt-12 pb-6 text-zinc-300">
                <div className="mx-auto max-w-7xl px-4 sm:px-6">
                    <div className="grid gap-10 sm:grid-cols-2 lg:grid-cols-4">
                        <div>
                            <h4 className="text-sm font-semibold text-white">About</h4>
                            <ul className="mt-4 space-y-2.5 text-sm text-zinc-400">
                                <li><Link href="/about" className="hover:text-primary-main transition-colors">Our mission</Link></li>
                                <li><Link href="/open-source" className="hover:text-primary-main transition-colors">Open source</Link></li>
                                <li><Link href="/contributing" className="hover:text-primary-main transition-colors">Contributing</Link></li>
                            </ul>
                        </div>
                        <div>
                            <h4 className="text-sm font-semibold text-white">Learning</h4>
                            <ul className="mt-4 space-y-2.5 text-sm text-zinc-400">
                                <li><Link href="/dashboard" className="hover:text-primary-main transition-colors">All lessons</Link></li>
                                <li><Link href="/dashboard#learning-journey" className="hover:text-primary-main transition-colors">Learning paths</Link></li>
                                <li><Link href="/progress" className="hover:text-primary-main transition-colors">Progress</Link></li>
                            </ul>
                        </div>
                        <div>
                            <h4 className="text-sm font-semibold text-white">Support</h4>
                            <ul className="mt-4 space-y-2.5 text-sm text-zinc-400">
                                <li><Link href="/faq" className="hover:text-primary-main transition-colors">FAQ</Link></li>
                                <li><Link href="https://github.com/shaheeeer-dev/LearnOps/issues" className="hover:text-primary-main transition-colors">Report an issue</Link></li>
                                <li><Link href="/contact" className="hover:text-primary-main transition-colors">Give feedback</Link></li>
                            </ul>
                        </div>
                        <div>
                            <h4 className="text-sm font-semibold text-white">Stay connected</h4>
                            <ul className="mt-4 space-y-2.5 text-sm text-zinc-400">
                                <li><Link href="https://shaheer-dev.netlify.app/" className="hover:text-primary-main transition-colors">Creator</Link></li>
                                <li><Link href="https://www.linkedin.com/in/shaheer-dev/" className="hover:text-primary-main transition-colors">Linkedin</Link></li>
                                <li><Link href="https://github.com/shaheeeer-dev" className="hover:text-primary-main transition-colors">GitHub</Link></li>
                            </ul>
                        </div>
                    </div>
                    <div className="mt-12 flex flex-col items-center justify-between gap-4 border-t border-zinc-700 pt-8 text-sm text-zinc-500 sm:flex-row">
                        <p>© {new Date().getFullYear()} LearnOps. All rights reserved.</p>
                        <div className="flex gap-6">
                            <Link href="/privacy" className="hover:text-primary-main transition-colors">Privacy</Link>
                            <Link href="/terms" className="hover:text-primary-main transition-colors">Terms</Link>
                            <Link href="/contact" className="hover:text-primary-main transition-colors">Contact</Link>
                        </div>
                    </div>
                </div>
            </footer>
        </div>
    );
}

// ========== Helper: fade‑up animation wrapper ==========
function FadeUpSection({ children }: { children: React.ReactNode }) {
    const { ref, isInView } = useInView<HTMLDivElement>({ threshold: 0.15, triggerOnce: true });

    return (
        <div
            ref={ref}
            className={`transition-all duration-700 ease-out ${isInView ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-10'
                }`}
        >
            {children}
        </div>
    );
}

// ========== Hero Section (with dark terminal) ==========
function HeroSection() {
    const { ref, isInView } = useInView<HTMLElement>({
        threshold: 0.15,
        triggerOnce: true,
    });

    return (
        <section
            id="hero"
            ref={ref}
            className={`relative overflow-hidden transition-all duration-700 ${isInView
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

            <div className="mx-auto grid max-w-7xl grid-cols-1 items-center gap-20 px-6 py-8 lg:grid-cols-2">
                {/* LEFT */}
                <div>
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

                    {/* Primary Call-to-Action */}
                    <div className="mt-10">
                        <Link
                            href="/dashboard"
                            className="group inline-flex items-center gap-3 rounded-2xl bg-primary-main px-8 py-4 text-base font-semibold text-white shadow-xl shadow-primary-main/25 transition-all hover:-translate-y-0.5 hover:bg-primary-main/90"
                        >
                            Start Learning Lessons
                            <ArrowRight className="h-5 w-5 transition-transform group-hover:translate-x-1" />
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
                                Cloning into &apos;linux-course&apos;...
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

// ========== Dashboard Preview Component (scales dynamically) ==========
function DashboardPreview() {
    const containerRef = useRef<HTMLDivElement>(null);
    const innerRef = useRef<HTMLDivElement>(null);
    const [scale, setScale] = useState(1);
    const [innerHeight, setInnerHeight] = useState(0);
    const DASHBOARD_NATURAL_WIDTH = 1200; // fixed reference width

    // Update scale based on container width
    useEffect(() => {
        const container = containerRef.current;
        if (!container) return;

        const updateScale = () => {
            const containerWidth = container.clientWidth;
            const newScale = Math.min(1, containerWidth / DASHBOARD_NATURAL_WIDTH);
            setScale(newScale);
        };

        updateScale();
        const resizeObserver = new ResizeObserver(updateScale);
        resizeObserver.observe(container);
        window.addEventListener('resize', updateScale);

        return () => {
            resizeObserver.disconnect();
            window.removeEventListener('resize', updateScale);
        };
    }, []);

    // Measure inner height after layout to set wrapper height correctly
    useLayoutEffect(() => {
        const inner = innerRef.current;
        if (!inner) return;

        // Measure the natural height of the dashboard content (including borders)
        const measureHeight = () => {
            setInnerHeight(inner.offsetHeight);
        };

        // Use ResizeObserver to catch any layout changes
        const resizeObserver = new ResizeObserver(measureHeight);
        resizeObserver.observe(inner);
        measureHeight();

        return () => resizeObserver.disconnect();
    }, []);

    // Compute scaled height
    const scaledHeight = Math.ceil(innerHeight * scale);

    return (
        <div
            ref={containerRef}
            className="mt-12 sm:mt-20"
            style={{
                width: '100%',
                height: scaledHeight > 0 ? scaledHeight : 'auto',
            }}
        >
            <div
                ref={innerRef}
                style={{
                    transform: `scale(${scale})`,
                    transformOrigin: 'top left',
                    width: DASHBOARD_NATURAL_WIDTH,
                    // Ensure the inner content doesn't wrap or break
                    display: 'block',
                }}
                className="overflow-clip rounded-[24px] border border-zinc-200 bg-white shadow-2xl sm:rounded-[32px]"
            >
                {/* ——— Dashboard content (same as before) ——— */}
                <div className="grid grid-cols-4">
                    {/* Sidebar */}
                    <div className="border-r border-zinc-200 bg-zinc-50 p-4 sm:p-6">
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
                                    className={`rounded-xl px-4 py-3 text-sm ${i === 0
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
                    <div className="col-span-2 min-w-0 p-5 sm:p-8">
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
                        <div className="mt-10 overflow-x-auto rounded-2xl bg-zinc-900 p-4 font-mono text-xs sm:p-6 sm:text-sm">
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
                    <div className="border-l border-zinc-200 bg-zinc-50 p-5 sm:p-8">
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
    );
}