'use client';

import Link from 'next/link';
import { Header } from '@/components/Header';
import {
    ArrowRight,
    GitBranch,
    GitPullRequest,
    Code2,
    Bug,
    BookOpen,
    ShieldCheck,
    Rocket,
    FlaskConical,
    Terminal,
    FileText,
    Users,
    CheckCircle2,
    CircleDot,
    Lightbulb,
} from 'lucide-react';
import { useEffect, useRef, useState } from 'react';

function MobileContributionCard({
    icon: Icon,
    title,
    description,
}: {
    icon: React.ElementType;
    title: string;
    description: string;
}) {
    const [open, setOpen] = useState(false);

    return (
        <div className="overflow-hidden rounded-2xl border border-zinc-200 bg-white shadow-sm lg:hidden">
            <button
                type="button"
                onClick={() => setOpen(!open)}
                className="flex w-full items-center justify-between gap-4 px-5 py-4 text-left"
            >
                <div className="flex items-center gap-3">
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary-main/10">
                        <Icon className="h-5 w-5 text-primary-main" />
                    </div>

                    <span className="text-sm font-semibold text-zinc-900">
                        {title}
                    </span>
                </div>

                <ArrowRight
                    className={`h-4 w-4 shrink-0 text-zinc-400 transition-transform duration-300 ${open ? 'rotate-90 text-primary-main' : ''
                        }`}
                />
            </button>

            <div
                className={`grid transition-all duration-300 ${open
                    ? 'grid-rows-[1fr] opacity-100'
                    : 'grid-rows-[0fr] opacity-0'
                    }`}
            >
                <div className="overflow-hidden">
                    <p className="border-t border-zinc-100 px-5 pb-5 pt-4 text-sm leading-6 text-zinc-600">
                        {description}
                    </p>
                </div>
            </div>
        </div>
    );
}

// ========== GitHub Icon ==========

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

// ========== Contribution Area Card ==========

function ContributionCard({
    icon: Icon,
    title,
    description,
}: {
    icon: React.ElementType;
    title: string;
    description: string;
}) {
    return (
        <div className="group rounded-2xl border border-zinc-200 bg-white p-5 shadow-sm transition-all duration-300 hover:-translate-y-1 hover:border-primary-main/30 hover:shadow-xl hover:shadow-primary-main/5 sm:rounded-3xl sm:p-6">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-primary-main/10 transition-colors group-hover:bg-primary-main/15">
                <Icon className="h-5 w-5 text-primary-main" />
            </div>

            <h3 className="mt-5 text-lg font-semibold text-zinc-900">
                {title}
            </h3>

            <p className="mt-2 text-sm leading-6 text-zinc-600 sm:text-base sm:leading-7">
                {description}
            </p>
        </div>
    );
}

// ========== Step Card ==========

function ContributionStep({
    number,
    icon: Icon,
    title,
    description,
}: {
    number: string;
    icon: React.ElementType;
    title: string;
    description: string;
}) {
    return (
        <div className="relative">
            <div className="flex items-start gap-4">

                <div className="relative flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-primary-main/30 bg-primary-main/10">
                    <Icon className="h-5 w-5 text-primary-main" />

                    <span className="absolute -right-2 -top-2 flex h-5 min-w-5 items-center justify-center rounded-full bg-white px-1 text-[9px] font-bold text-zinc-900">
                        {number}
                    </span>
                </div>

                <div>
                    <h3 className="text-base font-semibold text-white sm:text-lg">
                        {title}
                    </h3>

                    <p className="mt-1.5 text-sm leading-6 text-zinc-400 sm:text-base sm:leading-7">
                        {description}
                    </p>
                </div>

            </div>
        </div>
    );
}
// ========== Principle ==========

function Principle({
    title,
    description,
}: {
    title: string;
    description: string;
}) {
    return (
        <div className="flex gap-3">
            <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-primary-main" />

            <div>
                <h3 className="text-sm font-semibold text-zinc-900 sm:text-base">
                    {title}
                </h3>

                <p className="mt-1 text-sm leading-6 text-zinc-600">
                    {description}
                </p>
            </div>
        </div>
    );
}

// ========== Page ==========

export default function ContributingPage() {
    return (
        <>
            <Header />

            <main className="min-h-screen overflow-hidden bg-white text-zinc-800">

                {/* ================= HERO ================= */}

                <section className="relative overflow-hidden">

                    {/* Background */}
                    <div className="pointer-events-none absolute inset-0 -z-10 overflow-hidden">
                        <div className="absolute left-1/2 top-[-120px] h-[350px] w-[350px] -translate-x-1/2 rounded-full bg-primary-main/10 blur-[100px] sm:h-[500px] sm:w-[500px] sm:blur-[140px]" />

                        <div className="absolute -left-20 top-40 h-56 w-56 rounded-full bg-blue-500/5 blur-3xl sm:left-10 sm:h-72 sm:w-72" />

                        <div className="absolute -right-20 top-20 h-64 w-64 rounded-full bg-purple-500/5 blur-3xl sm:right-10 sm:h-80 sm:w-80" />

                        <div
                            className="absolute inset-0 opacity-[0.025]"
                            style={{
                                backgroundImage:
                                    'linear-gradient(to right,#000 1px,transparent 1px),linear-gradient(to bottom,#000 1px,transparent 1px)',
                                backgroundSize: '40px 40px',
                            }}
                        />
                    </div>

                    <div className="mx-auto max-w-7xl px-5 pb-14 pt-10 sm:px-6 sm:pb-16 sm:pt-14 lg:px-8 lg:pb-20 lg:pt-20">

                        <div className="grid items-center gap-12 lg:grid-cols-2 lg:gap-20">

                            {/* Left */}
                            <div className="max-w-3xl">

                                <span className="inline-flex items-center gap-2 rounded-full border border-primary-main/20 bg-primary-main/10 px-3.5 py-2 text-xs font-medium text-primary-main sm:px-4 sm:text-sm">
                                    <GitPullRequest className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
                                    Contributing to LearnOps
                                </span>

                                <h1 className="mt-5 text-4xl font-black leading-[1.08] tracking-tight text-zinc-900 sm:text-5xl sm:leading-tight md:text-6xl lg:text-7xl">
                                    Build something
                                    <span className="mt-1 block bg-gradient-to-r from-primary-main via-blue-600 to-purple-500 bg-clip-text text-transparent">
                                        worth learning from.
                                    </span>
                                </h1>

                                <p className="mt-5 max-w-2xl text-base leading-7 text-zinc-600 sm:mt-6 sm:text-lg sm:leading-8">
                                    LearnOps is being built as a practical Linux
                                    and DevOps learning platform. Contributions
                                    will help turn it into something learners
                                    can actually build, break, and learn from.
                                </p>

                                <div className="mt-7 flex flex-col gap-3 sm:flex-row">

                                    <a
                                        href="https://github.com/shaheeeer-dev/LearnOps"
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        className="group inline-flex w-full items-center justify-center gap-2 rounded-xl bg-primary-main px-5 py-3 text-sm font-semibold text-white shadow-lg shadow-primary-main/20 transition-all hover:-translate-y-0.5 hover:bg-primary-main/90 sm:w-auto"
                                    >
                                        <Github className="h-4 w-4" />
                                        View LearnOps
                                        <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
                                    </a>

                                    <Link
                                        href="/open-source"
                                        className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-zinc-200 bg-white px-5 py-3 text-sm font-semibold text-zinc-700 transition-all hover:border-primary-main/30 hover:text-primary-main sm:w-auto"
                                    >
                                        <GitBranch className="h-4 w-4" />
                                        About Open Source
                                    </Link>

                                </div>

                            </div>

                            {/* Right - Contribution Visual */}
                            <div className="mx-auto w-full max-w-md lg:max-w-lg">

                                <div className="overflow-hidden rounded-2xl border border-zinc-800 bg-[#0d1117] shadow-2xl sm:rounded-3xl">

                                    {/* Terminal Header */}
                                    <div className="flex items-center gap-2 border-b border-[#30363d] px-4 py-3">
                                        <span className="h-2.5 w-2.5 rounded-full bg-red-400/70" />
                                        <span className="h-2.5 w-2.5 rounded-full bg-yellow-400/70" />
                                        <span className="h-2.5 w-2.5 rounded-full bg-green-400/70" />

                                        <span className="ml-2 text-[10px] text-[#8b949e]">
                                            contribute-to-learnops
                                        </span>
                                    </div>

                                    {/* Terminal Content */}
                                    <div className="space-y-4 p-5 font-mono text-xs sm:p-7 sm:text-sm">

                                        <div>
                                            <span className="text-[#58a6ff]">$</span>{' '}
                                            <span className="text-[#c9d1d9]">
                                                git clone LearnOps
                                            </span>
                                        </div>

                                        <div>
                                            <span className="text-[#58a6ff]">$</span>{' '}
                                            <span className="text-[#c9d1d9]">
                                                cd LearnOps
                                            </span>
                                        </div>

                                        <div>
                                            <span className="text-[#58a6ff]">$</span>{' '}
                                            <span className="text-[#c9d1d9]">
                                                git checkout -b
                                            </span>{' '}
                                            <span className="text-[#a5d6ff]">
                                                your-contribution
                                            </span>
                                        </div>

                                        <div className="border-l border-primary-main/50 pl-4 text-[#8b949e]">
                                            <div>Build.</div>
                                            <div>Test.</div>
                                            <div>Improve.</div>
                                        </div>

                                        <div>
                                            <span className="text-[#58a6ff]">$</span>{' '}
                                            <span className="text-[#c9d1d9]">
                                                git push origin your-contribution
                                            </span>
                                        </div>

                                        <div className="pt-2 text-[#3fb950]">
                                            ✓ Ready for a pull request
                                        </div>

                                    </div>

                                </div>

                            </div>

                        </div>
                    </div>
                </section>


                {/* ================= WHAT CAN YOU CONTRIBUTE ================= */}

                <FadeUpSection>
                    <section className="relative overflow-hidden py-12 sm:py-14 lg:py-16">

                        <div className="mx-auto max-w-7xl px-5 sm:px-6 lg:px-8">

                            <div className="mx-auto max-w-3xl text-center">

                                <span className="inline-flex rounded-full border border-primary-main/20 bg-primary-main/10 px-3.5 py-2 text-xs font-medium text-primary-main sm:px-4 sm:text-sm">
                                    What You Can Contribute
                                </span>

                                <h2 className="mt-5 text-3xl font-bold leading-tight text-zinc-900 sm:text-4xl md:text-5xl">
                                    There is more to
                                    <span className="block bg-gradient-to-r from-primary-main to-purple-500 bg-clip-text text-transparent">
                                        contribute than code.
                                    </span>
                                </h2>

                                <p className="mt-5 text-base leading-7 text-zinc-600 sm:text-lg sm:leading-8">
                                    LearnOps needs developers, DevOps engineers,
                                    technical writers, educators, and learners
                                    who can help make the platform better.
                                </p>

                            </div>

                            {/* Mobile */}
                            <div className="mt-10 space-y-3 lg:hidden">
                                <MobileContributionCard
                                    icon={BookOpen}
                                    title="Lessons"
                                    description="Improve existing lessons, explain concepts clearly, or help build practical Linux and DevOps content."
                                />

                                <MobileContributionCard
                                    icon={FlaskConical}
                                    title="Interactive Labs"
                                    description="Create realistic hands-on exercises that let learners practice concepts instead of just reading about them."
                                />

                                <MobileContributionCard
                                    icon={ShieldCheck}
                                    title="Lab Validation"
                                    description="Improve validation logic and create reliable checks that can determine whether a learner completed a task correctly."
                                />

                                <MobileContributionCard
                                    icon={Code2}
                                    title="Frontend"
                                    description="Improve the learning experience, UI, accessibility, responsiveness, and learner-facing features."
                                />

                                <MobileContributionCard
                                    icon={Terminal}
                                    title="Backend & APIs"
                                    description="Work on APIs, authentication, progress tracking, lab orchestration, and platform functionality."
                                />

                                <MobileContributionCard
                                    icon={Rocket}
                                    title="DevOps"
                                    description="Improve Docker, CI/CD, deployment workflows, infrastructure, monitoring, and platform reliability."
                                />

                                <MobileContributionCard
                                    icon={Bug}
                                    title="Bug Fixes"
                                    description="Find reproducible problems, investigate their causes, and submit fixes that make the platform more reliable."
                                />

                                <MobileContributionCard
                                    icon={FileText}
                                    title="Documentation"
                                    description="Improve setup instructions, technical documentation, contribution guides, and learning resources."
                                />
                            </div>

                            {/* Desktop */}
                            <div className="mt-10 hidden gap-4 sm:grid-cols-2 lg:mt-12 lg:grid lg:grid-cols-4">

                                <ContributionCard
                                    icon={BookOpen}
                                    title="Lessons"
                                    description="Improve existing lessons, explain concepts clearly, or help build practical Linux and DevOps content."
                                />

                                <ContributionCard
                                    icon={FlaskConical}
                                    title="Interactive Labs"
                                    description="Create realistic hands-on exercises that let learners practice concepts instead of just reading about them."
                                />

                                <ContributionCard
                                    icon={ShieldCheck}
                                    title="Lab Validation"
                                    description="Improve validation logic and create reliable checks that can determine whether a learner completed a task correctly."
                                />

                                <ContributionCard
                                    icon={Code2}
                                    title="Frontend"
                                    description="Improve the learning experience, UI, accessibility, responsiveness, and learner-facing features."
                                />

                                <ContributionCard
                                    icon={Terminal}
                                    title="Backend & APIs"
                                    description="Work on APIs, authentication, progress tracking, lab orchestration, and platform functionality."
                                />

                                <ContributionCard
                                    icon={Rocket}
                                    title="DevOps"
                                    description="Improve Docker, CI/CD, deployment workflows, infrastructure, monitoring, and platform reliability."
                                />

                                <ContributionCard
                                    icon={Bug}
                                    title="Bug Fixes"
                                    description="Find reproducible problems, investigate their causes, and submit fixes that make the platform more reliable."
                                />

                                <ContributionCard
                                    icon={FileText}
                                    title="Documentation"
                                    description="Improve setup instructions, technical documentation, contribution guides, and learning resources."
                                />

                            </div>

                        </div>
                    </section>
                </FadeUpSection>

                {/* ================= HOW CONTRIBUTING WORKS ================= */}

                <FadeUpSection>
                    <section className="bg-zinc-50/50 py-12 sm:py-14 lg:py-16">

                        <div className="mx-auto max-w-7xl px-5 sm:px-6 lg:px-8">

                            <div className="grid gap-10 lg:grid-cols-2 lg:gap-16">

                                {/* Heading */}
                                <div className="lg:sticky lg:top-24 lg:self-start">

                                    <span className="inline-flex rounded-full border border-primary-main/20 bg-primary-main/10 px-3.5 py-2 text-xs font-medium text-primary-main sm:px-4 sm:text-sm">
                                        Contribution Workflow
                                    </span>

                                    <h2 className="mt-5 text-3xl font-bold leading-tight text-zinc-900 sm:text-4xl">
                                        From idea to pull request.
                                    </h2>

                                    <p className="mt-4 max-w-xl text-base leading-7 text-zinc-600 sm:text-lg sm:leading-8">
                                        When LearnOps opens for public
                                        contributions, the process will be
                                        straightforward and familiar to anyone
                                        who has worked with Git and GitHub.
                                    </p>

                                </div>

                                {/* Steps */}
                                <div className="space-y-7 rounded-3xl border border-zinc-800 bg-zinc-950 p-6 shadow-2xl sm:p-8">

                                    <ContributionStep
                                        number="1"
                                        icon={CircleDot}
                                        title="Find an issue"
                                        description="Look for an existing issue that matches your interests, or open a discussion before starting a larger change."
                                    />

                                    <ContributionStep
                                        number="2"
                                        icon={GitBranch}
                                        title="Create a branch"
                                        description="Create a focused branch for your contribution instead of making changes directly on the main branch."
                                    />

                                    <ContributionStep
                                        number="3"
                                        icon={Code2}
                                        title="Make your changes"
                                        description="Implement the feature, fix, lesson, lab, documentation improvement, or other contribution."
                                    />

                                    <ContributionStep
                                        number="4"
                                        icon={ShieldCheck}
                                        title="Test everything"
                                        description="Run the relevant checks locally and make sure your changes don't break existing functionality."
                                    />

                                    <ContributionStep
                                        number="5"
                                        icon={GitPullRequest}
                                        title="Open a pull request"
                                        description="Explain what you changed, why you changed it, and provide any testing details reviewers need."
                                    />

                                    <ContributionStep
                                        number="6"
                                        icon={Users}
                                        title="Review & improve"
                                        description="Respond to feedback, make any necessary changes, and help get the contribution ready to merge."
                                    />

                                </div>

                            </div>

                        </div>
                    </section>
                </FadeUpSection>

                {/* ================= PRINCIPLES ================= */}

                <FadeUpSection>
                    <section className="py-12 sm:py-14 lg:py-16">

                        <div className="mx-auto max-w-7xl px-5 sm:px-6 lg:px-8">

                            <div className="grid gap-8 lg:grid-cols-2 lg:gap-12">

                                {/* Principles */}
                                <div className="rounded-3xl border border-zinc-200 bg-white p-6 shadow-sm sm:p-8">

                                    <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-primary-main/10">
                                        <ShieldCheck className="h-5 w-5 text-primary-main" />
                                    </div>

                                    <h2 className="mt-5 text-2xl font-bold text-zinc-900 sm:text-3xl">
                                        Contribution principles
                                    </h2>

                                    <p className="mt-3 text-base leading-7 text-zinc-600">
                                        A good contribution isn&apos;t just one that
                                        works. It should also be understandable,
                                        maintainable, and useful to learners.
                                    </p>

                                    <div className="mt-7 space-y-5">

                                        <Principle
                                            title="Keep changes focused"
                                            description="A pull request should solve a clear problem rather than mixing unrelated changes."
                                        />

                                        <Principle
                                            title="Test before submitting"
                                            description="Make sure your changes work locally and don't introduce obvious regressions."
                                        />

                                        <Principle
                                            title="Follow the existing structure"
                                            description="Work with the project's established patterns instead of introducing unnecessary complexity."
                                        />

                                        <Principle
                                            title="Explain your work"
                                            description="Clear commits, issues, and pull requests make collaboration much easier."
                                        />

                                        <Principle
                                            title="Think about the learner"
                                            description="Features and content should make LearnOps more useful, understandable, or practical."
                                        />

                                    </div>

                                </div>

                                {/* Good first contributions */}
                                <div className="rounded-3xl border border-zinc-200 bg-white p-6 shadow-sm sm:p-8">

                                    <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-primary-main/10">
                                        <Lightbulb className="h-5 w-5 text-primary-main" />
                                    </div>

                                    <h2 className="mt-5 text-2xl font-bold text-zinc-900 sm:text-3xl">
                                        New to open source?
                                    </h2>

                                    <p className="mt-3 text-base leading-7 text-zinc-600">
                                        You don&apos;t need to build a major feature
                                        to make a useful contribution. Smaller
                                        improvements are often the best way to
                                        understand a project.
                                    </p>

                                    <div className="mt-7 space-y-3">

                                        {[
                                            'Fix a documentation mistake',
                                            'Improve a lesson explanation',
                                            'Add or improve quiz questions',
                                            'Improve lab instructions',
                                            'Report a reproducible bug',
                                            'Improve a UI component',
                                            'Add missing validation cases',
                                            'Suggest a useful feature',
                                        ].map((item) => (
                                            <div
                                                key={item}
                                                className="flex items-center gap-3 rounded-xl border border-zinc-100 bg-zinc-50 px-4 py-3"
                                            >
                                                <CheckCircle2 className="h-4 w-4 shrink-0 text-primary-main" />

                                                <span className="text-sm font-medium text-zinc-700">
                                                    {item}
                                                </span>
                                            </div>
                                        ))}

                                    </div>

                                </div>

                            </div>

                        </div>
                    </section>
                </FadeUpSection>

                {/* ================= CTA ================= */}

                <FadeUpSection>
                    <section className="pb-14 sm:pb-16 lg:pb-20">

                        <div className="mx-auto max-w-7xl px-5 sm:px-6 lg:px-8">

                            <div className="relative overflow-hidden rounded-3xl bg-zinc-950 px-6 py-10 text-center sm:px-10 sm:py-12">

                                <div className="pointer-events-none absolute left-1/2 top-0 h-48 w-96 -translate-x-1/2 rounded-full bg-primary-main/20 blur-3xl" />

                                <div className="relative">

                                    <GitPullRequest className="mx-auto h-8 w-8 text-primary-main" />

                                    <h2 className="mt-4 text-2xl font-bold text-white sm:text-3xl">
                                        Ready to help build LearnOps?
                                    </h2>

                                    <p className="mx-auto mt-3 max-w-xl text-sm leading-6 text-zinc-400 sm:text-base sm:leading-7">
                                        The repository is currently being prepared
                                        for public contributions. Follow the
                                        project and check back when contributions
                                        officially open.
                                    </p>

                                    <div className="mt-6 flex flex-col justify-center gap-3 sm:flex-row">

                                        <a
                                            href="https://github.com/shaheeeer-dev/LearnOps"
                                            target="_blank"
                                            rel="noopener noreferrer"
                                            className="group inline-flex w-full items-center justify-center gap-2 rounded-xl bg-primary-main px-5 py-3 text-sm font-semibold text-white shadow-lg shadow-primary-main/20 transition-all hover:-translate-y-0.5 hover:bg-primary-main/90 sm:w-auto"
                                        >
                                            <Github className="h-4 w-4" />
                                            Follow on GitHub
                                            <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
                                        </a>

                                        <Link
                                            href="/open-source"
                                            className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-zinc-700 bg-zinc-900 px-5 py-3 text-sm font-semibold text-zinc-200 transition-all hover:border-zinc-500 hover:bg-zinc-800 sm:w-auto"
                                        >
                                            Learn About LearnOps
                                        </Link>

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