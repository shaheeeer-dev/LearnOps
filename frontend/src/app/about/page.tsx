'use client';

import Link from 'next/link';
import { Header } from '@/components/Header';
import {
    ArrowRight,
    FlaskConical,
    Lightbulb,
    BookOpen,
    Users,
    Target,
    GitBranch,
    Container,
    Server,
    CheckCircle2,
} from 'lucide-react';
import { useEffect, useRef, useState } from 'react';

function Github({ className = 'h-4 w-4' }: { className?: string }) {
    return (
        <svg className={className} viewBox="0 0 24 24" fill="currentColor">
            <path
                fillRule="evenodd"
                clipRule="evenodd"
                d="M12 2C6.477 2 2 6.484 2 12.017c0 4.425 2.865 8.18 6.839 9.504.5.092.682-.217.682-.483 0-.237-.008-.868-.013-1.703-2.782.605-3.369-1.343-3.369-1.343-.454-1.158-1.11-1.466-1.11-1.466-.908-.62.069-.608.069-.608 1.003.07 1.53 1.032 1.53 1.032.892 1.53 2.341 1.088 2.91.832.092-.647.35-1.088.636-1.338-2.22-.253-4.555-1.113-4.555-4.951 0-1.093.39-1.988 1.029-2.688-.103-.253-.446-1.272.098-2.65 0 0 .84-.27 2.75 1.026A9.564 9.564 0 0112 6.844c.85.004 1.705.115 2.504.337 1.909-1.296 2.747-1.027 2.747-1.027.546 1.379.202 2.398.1 2.651.64.7 1.028 1.595 1.028 2.688 0 3.848-2.339 4.695-4.566 4.943.359.309.678.92.678 1.855 0 1.338-.012 2.419-.012 2.747 0 .268.18.58.688.482A10.019 10.019 0 0022 12.017C22 6.484 17.522 2 12 2z"
            />
        </svg>
    );
}

// ========== Scroll-trigger animation ==========
function useInView<T extends HTMLElement = HTMLDivElement>(
    options = { threshold: 0.1, triggerOnce: true }
) {
    const ref = useRef<T>(null);
    const [isInView, setIsInView] = useState(false);

    const { triggerOnce, threshold } = options;

    useEffect(() => {
        const current = ref.current;
        if (!current) return;

        const observer = new IntersectionObserver(
            ([entry]) => {
                if (entry.isIntersecting) {
                    setIsInView(true);

                    if (triggerOnce) {
                        observer.unobserve(current);
                    }
                } else if (!triggerOnce) {
                    setIsInView(false);
                }
            },
            { threshold }
        );

        observer.observe(current);

        return () => observer.disconnect();
    }, [triggerOnce, threshold]);

    return { ref, isInView };
}

// ========== Fade-up wrapper ==========
function FadeUpSection({
    children,
}: {
    children: React.ReactNode;
}) {
    const { ref, isInView } = useInView<HTMLDivElement>({
        threshold: 0.08,
        triggerOnce: true,
    });

    return (
        <div
            ref={ref}
            className={`transition-all duration-700 ease-out ${isInView
                ? 'translate-y-0 opacity-100'
                : 'translate-y-6 opacity-0'
                }`}
        >
            {children}
        </div>
    );
}

// ========== Page ==========
export default function AboutPage() {
    return (
        <>
            <Header />

            <main className="min-h-screen overflow-hidden bg-white text-zinc-800">

                {/* ================= HERO ================= */}
                <section className="relative overflow-hidden">

                    {/* Background */}
                    <div className="pointer-events-none absolute inset-0 -z-10 overflow-hidden">
                        <div className="absolute left-1/2 top-[-100px] h-[350px] w-[350px] -translate-x-1/2 rounded-full bg-primary-main/10 blur-[100px] sm:h-[500px] sm:w-[500px] sm:blur-[140px]" />

                        <div className="absolute -left-20 top-32 h-52 w-52 rounded-full bg-blue-500/5 blur-3xl sm:left-10 sm:h-72 sm:w-72" />

                        <div className="absolute -right-20 top-20 h-60 w-60 rounded-full bg-purple-500/5 blur-3xl sm:right-10 sm:h-80 sm:w-80" />

                        <div
                            className="absolute inset-0 opacity-[0.025]"
                            style={{
                                backgroundImage:
                                    'linear-gradient(to right,#000 1px,transparent 1px),linear-gradient(to bottom,#000 1px,transparent 1px)',
                                backgroundSize: '40px 40px',
                            }}
                        />
                    </div>

                    <div className="mx-auto max-w-7xl px-5 pb-8 pt-8 sm:px-6 sm:pb-10 sm:pt-10 lg:px-8 lg:pb-14 lg:pt-14">
                        <div className="mx-auto max-w-4xl text-center">

                            {/* Badge */}
                            <span className="inline-flex items-center gap-2 rounded-full border border-primary-main/20 bg-primary-main/10 px-3.5 py-2 text-xs font-medium text-primary-main sm:px-4 sm:text-sm">
                                <Target className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
                                Our Mission
                            </span>

                            {/* Heading */}
                            <h1 className="mt-5 text-4xl font-black leading-[1.08] tracking-tight text-zinc-900 sm:mt-6 sm:text-5xl sm:leading-tight md:text-6xl lg:text-7xl">
                                DevOps is not meant to be
                                <span className="mt-1 block bg-gradient-to-r from-primary-main via-blue-600 to-purple-500 bg-clip-text text-transparent sm:mt-0">
                                    learned by watching.
                                </span>
                            </h1>

                            {/* Description */}
                            <p className="mx-auto mt-5 max-w-2xl text-base leading-7 text-zinc-600 sm:mt-6 sm:text-lg sm:leading-8">
                                LearnOps is built around a simple idea: the best way to learn
                                Linux and DevOps is to actually work with them.
                            </p>

                            {/* Feature pills */}
                            <div className="mx-auto mt-6 flex max-w-2xl flex-wrap justify-center gap-2 sm:mt-7 sm:gap-3">
                                {[
                                    'Learn by Doing',
                                    'Real Linux Environments',
                                    'Automatic Validation',
                                    'Open Source',
                                ].map((item) => (
                                    <div
                                        key={item}
                                        className="rounded-full border border-zinc-200 bg-white px-3 py-1.5 text-xs font-medium text-zinc-700 shadow-sm sm:px-4 sm:py-2 sm:text-sm"
                                    >
                                        ✓ {item}
                                    </div>
                                ))}
                            </div>

                        </div>
                    </div>
                </section>

                {/* ================= THE PROBLEM ================= */}
                <FadeUpSection>
                    <section className="relative overflow-hidden bg-zinc-50/50 py-10 sm:py-12 lg:py-16">

                        <div className="pointer-events-none absolute inset-0 bg-gradient-to-b from-white via-zinc-50/60 to-white" />

                        <div className="relative mx-auto max-w-7xl px-5 sm:px-6 lg:px-8">
                            <div className="grid items-center gap-10 sm:gap-12 lg:grid-cols-2 lg:gap-16">

                                {/* Text */}
                                <div>
                                    <span className="inline-flex rounded-full border border-primary-main/20 bg-primary-main/10 px-3.5 py-2 text-xs font-medium text-primary-main sm:px-4 sm:text-sm">
                                        The Problem
                                    </span>

                                    <h2 className="mt-5 text-3xl font-bold leading-tight tracking-tight text-zinc-900 sm:text-4xl md:text-5xl">
                                        DevOps knowledge is everywhere.
                                        <span className="mt-1 block bg-gradient-to-r from-primary-main to-purple-500 bg-clip-text text-transparent sm:mt-0">
                                            Practical experience isn&apos;t.
                                        </span>
                                    </h2>

                                    <div className="mt-5 space-y-4 text-base leading-7 text-zinc-600 sm:mt-6 sm:text-lg sm:leading-8">
                                        <p>
                                            Learning DevOps often means jumping between videos,
                                            documentation, tutorials, cloud consoles, local virtual
                                            machines, and countless command-line exercises.
                                        </p>

                                        <p>
                                            The result is often the same: you understand what a
                                            command does, but you haven&apos;t had enough opportunities
                                            to actually use it.
                                        </p>

                                        <p>
                                            Setting up practice environments can also be difficult,
                                            especially when you&apos;re just starting out.
                                        </p>
                                    </div>
                                </div>

                                {/* Workflow */}
                                <DevOpsWorkflow />

                            </div>
                        </div>
                    </section>
                </FadeUpSection>

                {/* ================= WHAT WE BELIEVE ================= */}
                <FadeUpSection>
                    <section className="relative overflow-hidden bg-zinc-50/50 py-10 sm:py-12 lg:py-16">

                        <div className="pointer-events-none absolute inset-0 bg-gradient-to-b from-white via-zinc-50/40 to-white" />

                        <div className="relative mx-auto max-w-7xl px-5 sm:px-6 lg:px-8">

                            <div className="text-center">
                                <span className="inline-flex rounded-full border border-primary-main/20 bg-primary-main/10 px-3.5 py-2 text-xs font-medium text-primary-main sm:px-4 sm:text-sm">
                                    What We Believe
                                </span>

                                <h2 className="mt-5 text-3xl font-bold leading-tight text-zinc-900 sm:text-4xl md:text-5xl">
                                    Learning should create
                                    <span className="mt-1 block bg-gradient-to-r from-primary-main to-purple-500 bg-clip-text text-transparent sm:mt-0">
                                        real confidence.
                                    </span>
                                </h2>
                            </div>

                            <div className="mt-10 grid gap-4 sm:mt-12 sm:gap-6 md:grid-cols-2">

                                <BeliefCard
                                    icon={Server}
                                    title="Practice is part of learning"
                                    description="Hands-on work shouldn't be an optional extra after finishing the theory. It should be part of the learning process itself."
                                />

                                <BeliefCard
                                    icon={Lightbulb}
                                    title="Understand, don't memorize"
                                    description="Knowing why something works is more valuable than simply memorizing commands and copying configurations."
                                />

                                <BeliefCard
                                    icon={FlaskConical}
                                    title="Mistakes are part of the process"
                                    description="A good learning environment should give you room to experiment, break things, troubleshoot, and try again."
                                />

                                <BeliefCard
                                    icon={Users}
                                    title="Learning should be accessible"
                                    description="Getting started with DevOps shouldn't require expensive infrastructure or a complicated local setup."
                                />

                            </div>
                        </div>
                    </section>
                </FadeUpSection>

                {/* ================= VISION ================= */}
                <FadeUpSection>
                    <section className="py-10 sm:py-12 lg:py-16">

                        <div className="mx-auto max-w-7xl px-5 sm:px-6 lg:px-8">

                            <div className="relative overflow-hidden rounded-3xl border border-zinc-200 bg-white p-4 shadow-lg sm:p-6 lg:p-8">

                                {/* Glow */}
                                <div className="pointer-events-none absolute -right-24 -top-24 h-64 w-64 rounded-full bg-primary-main/10 blur-3xl sm:h-72 sm:w-72" />

                                <div className="relative grid gap-8 lg:grid-cols-[1fr_auto] lg:items-center lg:gap-10">

                                    <div>
                                        <span className="inline-flex rounded-full border border-primary-main/20 bg-primary-main/10 px-3.5 py-2 text-xs font-medium text-primary-main sm:px-4 sm:text-sm">
                                            Our Vision
                                        </span>

                                        <h2 className="mt-5 text-2xl font-bold leading-tight text-zinc-900 sm:text-3xl md:text-4xl">
                                            Make practical DevOps learning
                                            <span className="mt-1 block bg-gradient-to-r from-primary-main to-purple-500 bg-clip-text text-transparent sm:mt-0">
                                                accessible to everyone.
                                            </span>
                                        </h2>

                                        <p className="mt-4 max-w-2xl text-base leading-7 text-zinc-600 sm:text-lg sm:leading-8">
                                            LearnOps is an evolving open-source project. The goal is
                                            to build a platform where anyone can learn, experiment,
                                            and develop real Linux and DevOps skills without the
                                            usual setup barriers.
                                        </p>

                                        <div className="mt-6 flex flex-col gap-3 sm:mt-7 sm:flex-row">

                                            <Link
                                                href="/dashboard"
                                                className="group inline-flex w-full items-center justify-center gap-2 rounded-xl bg-primary-main px-5 py-3 text-sm font-semibold text-white shadow-lg shadow-primary-main/20 transition-all hover:-translate-y-0.5 hover:bg-primary-main/90 sm:w-auto"
                                            >
                                                Start Learning
                                                <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
                                            </Link>

                                            <Link
                                                href="/open-source"
                                                className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-zinc-200 bg-white px-5 py-3 text-sm font-semibold text-zinc-700 transition-all hover:border-primary-main/30 hover:text-primary-main sm:w-auto"
                                            >
                                                <Github className="h-4 w-4" />
                                                Explore Open Source
                                            </Link>

                                        </div>
                                    </div>

                                    {/* Desktop visual */}
                                    <div className="hidden lg:block">
                                        <div className="flex h-32 w-32 items-center justify-center rounded-3xl bg-primary-main/10">
                                            <GitBranch className="h-16 w-16 text-primary-main" />
                                        </div>
                                    </div>

                                </div>
                            </div>
                        </div>
                    </section>
                </FadeUpSection>

            </main>
        </>
    );
}

// ========== DevOps Workflow ==========
function DevOpsWorkflow() {
    const steps = [
        {
            icon: BookOpen,
            title: 'Learn',
            description: 'Understand the concept',
        },
        {
            icon: Server,
            title: 'Practice',
            description: 'Work in a real environment',
        },
        {
            icon: CheckCircle2,
            title: 'Validate',
            description: 'Prove your solution',
        },
    ];

    return (
        <div className="relative">

            {/* Background glow – subtle and dark */}
            <div className="pointer-events-none absolute -inset-4 rounded-full bg-primary-main/5 blur-3xl sm:-inset-6" />

            <div className="relative overflow-hidden rounded-3xl border border-zinc-800 bg-zinc-950 p-5 shadow-xl sm:p-7">

                {/* Header */}
                <div className="flex items-start justify-between gap-4 border-b border-zinc-800 pb-4 sm:pb-5">

                    <div>
                        <p className="text-xs font-semibold uppercase tracking-wider text-primary-main sm:text-sm">
                            LearnOps Workflow
                        </p>

                        <h3 className="mt-1 text-lg font-bold text-white sm:text-xl">
                            From concept to confidence
                        </h3>
                    </div>

                    <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-primary-main/20 sm:h-10 sm:w-10">
                        <GitBranch className="h-4 w-4 text-primary-main sm:h-5 sm:w-5" />
                    </div>

                </div>

                {/* Workflow */}
                <div className="relative mt-6 sm:mt-8">

                    {/* Connection line – lighter to stand out on dark bg */}
                    <div className="absolute left-[16%] right-[16%] top-8 hidden h-px bg-gradient-to-r from-primary-main/10 via-primary-main/40 to-primary-main/10 md:block" />

                    <div className="grid grid-cols-3 gap-1 sm:gap-4 md:gap-8">

                        {steps.map((step, index) => {
                            const Icon = step.icon;

                            return (
                                <div
                                    key={step.title}
                                    className="group relative flex min-w-0 flex-col items-center rounded-2xl p-2 text-center transition-all duration-300 hover:bg-white/5 sm:p-3"
                                >

                                    {/* Number */}
                                    <div className="absolute right-0.5 top-0.5 font-mono text-[9px] text-zinc-600 sm:right-0 sm:top-0 sm:text-xs">
                                        0{index + 1}
                                    </div>

                                    {/* Icon */}
                                    <div className="relative flex h-11 w-11 items-center justify-center rounded-xl border border-primary-main/20 bg-primary-main/20 transition-all duration-300 group-hover:scale-105 group-hover:border-primary-main/60 group-hover:bg-primary-main sm:h-14 sm:w-14 md:h-16 md:w-16">
                                        <Icon className="h-5 w-5 text-primary-main transition-colors group-hover:text-white sm:h-7 sm:w-7" />
                                    </div>

                                    <div className="mt-2 sm:mt-3">
                                        <h4 className="text-xs font-semibold text-white sm:text-base">
                                            {step.title}
                                        </h4>

                                        <p className="mt-0.5 text-[9px] leading-4 text-zinc-400 sm:mt-1 sm:text-xs sm:leading-5 md:mt-2 md:text-sm">
                                            {step.description}
                                        </p>
                                    </div>

                                </div>
                            );
                        })}

                    </div>
                </div>

                {/* DevOps stack – dark pills */}
                <div className="mt-6 border-t border-zinc-800 pt-5 sm:mt-8 sm:pt-6">

                    <p className="mb-3 text-center text-xs font-medium text-zinc-500">
                        Built around real DevOps skills
                    </p>

                    <div className="flex flex-wrap items-center justify-center gap-2">

                        {[
                            { label: 'Linux', icon: Server },
                            { label: 'Bash', icon: FlaskConical },
                            { label: 'Git', icon: GitBranch },
                            { label: 'Docker', icon: Container },
                            { label: 'DevOps', icon: CheckCircle2 },
                        ].map((item) => {
                            const Icon = item.icon;

                            return (
                                <div
                                    key={item.label}
                                    className="inline-flex items-center gap-1.5 rounded-full border border-zinc-700 bg-zinc-800/50 px-2.5 py-1.5 text-[11px] font-medium text-zinc-300 transition-colors hover:border-primary-main/40 hover:text-primary-main sm:px-3 sm:text-xs"
                                >
                                    <Icon className="h-3 w-3 sm:h-3.5 sm:w-3.5" />
                                    {item.label}
                                </div>
                            );
                        })}

                    </div>
                </div>

            </div>
        </div>
    );
}

// ========== Belief Card ==========
function BeliefCard({
    icon: Icon,
    title,
    description,
}: {
    icon: React.ElementType;
    title: string;
    description: string;
}) {
    return (
        <div className="group relative overflow-hidden rounded-2xl border border-zinc-200 bg-white p-5 shadow-sm transition-all duration-300 hover:-translate-y-1 hover:border-primary-main/30 hover:shadow-xl hover:shadow-primary-main/5 sm:rounded-3xl sm:p-7">

            <div className="pointer-events-none absolute right-0 top-0 h-24 w-24 rounded-full bg-primary-main/5 blur-3xl opacity-0 transition-opacity duration-300 group-hover:opacity-100" />

            <div className="relative flex gap-4 sm:gap-5">

                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary-main/10 sm:h-12 sm:w-12">
                    <Icon className="h-5 w-5 text-primary-main sm:h-6 sm:w-6" />
                </div>

                <div className="min-w-0">
                    <h3 className="text-base font-semibold text-zinc-900 sm:text-lg">
                        {title}
                    </h3>

                    <p className="mt-1.5 text-sm leading-6 text-zinc-600 sm:mt-2 sm:leading-7">
                        {description}
                    </p>
                </div>

            </div>
        </div>
    );
}