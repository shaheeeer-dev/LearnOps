'use client';

import Link from 'next/link';
import {
    FileText,
    UserCheck,
    ShieldAlert,
    Code2,
    Server,
    AlertTriangle,
    ArrowRight,
} from 'lucide-react';
import { Header } from '@/components/Header';

const sections = [
    {
        icon: UserCheck,
        title: 'Using LearnOps',
        content: (
            <>
                <p>
                    LearnOps provides educational content, interactive exercises, and
                    practical DevOps learning experiences. By using the platform, you
                    agree to use these services responsibly and in accordance with
                    applicable laws.
                </p>
                <p className="mt-4">
                    You are responsible for activity performed through your account and
                    for keeping your login credentials secure.
                </p>
            </>
        ),
    },
    {
        icon: Code2,
        title: 'Learning Content',
        content: (
            <>
                <p>
                    LearnOps content is provided for educational purposes. Lessons,
                    examples, labs, commands, configurations, and scenarios are intended
                    to help you develop practical technical skills.
                </p>
                <p className="mt-4">
                    You should understand what a command or configuration does before
                    applying it to systems outside the LearnOps learning environment.
                </p>
            </>
        ),
    },
    {
        icon: Server,
        title: 'Labs & Environments',
        content: (
            <>
                <p>
                    Interactive labs may provide temporary or sandboxed environments for
                    practicing Linux and DevOps concepts.
                </p>
                <p className="mt-4">
                    You must not use LearnOps lab environments for activities unrelated
                    to learning, including attempts to disrupt the platform, attack
                    external systems, bypass security controls, or interfere with other
                    users.
                </p>
            </>
        ),
    },
    {
        icon: ShieldAlert,
        title: 'Acceptable Use',
        content: (
            <>
                <p>
                    You agree not to misuse LearnOps, attempt unauthorized access, abuse
                    platform resources, introduce malicious code, or interfere with the
                    normal operation of the service.
                </p>
                <p className="mt-4">
                    We may restrict or suspend access when necessary to protect the
                    platform, its users, or its infrastructure.
                </p>
            </>
        ),
    },
    {
        icon: FileText,
        title: 'Intellectual Property',
        content: (
            <>
                <p>
                    Unless otherwise stated, LearnOps branding, original platform code,
                    written content, visual assets, and other materials are owned by
                    LearnOps or their respective contributors and licensors.
                </p>
                <p className="mt-4">
                    Open-source components remain subject to their respective licenses.
                    Where LearnOps content is released under an open-source license, you
                    may use it according to that license.
                </p>
            </>
        ),
    },
    {
        icon: AlertTriangle,
        title: 'Availability & Changes',
        content: (
            <>
                <p>
                    LearnOps is an actively developed platform. Features, lessons, lab
                    environments, integrations, and availability may change over time.
                </p>
                <p className="mt-4">
                    We do not guarantee that every feature will always be available,
                    uninterrupted, or free from errors.
                </p>
            </>
        ),
    },
];

export default function TermsPage() {
    return (
        <div className="min-h-screen bg-white text-zinc-800">
            <Header />

            {/* Hero */}
            <section className="relative overflow-hidden">
                <div className="absolute inset-0 -z-10 overflow-hidden">
                    <div className="absolute left-1/2 top-20 h-[450px] w-[450px] -translate-x-1/2 rounded-full bg-primary-main/10 blur-[140px]" />
                    <div className="absolute left-10 top-60 h-72 w-72 rounded-full bg-blue-500/5 blur-3xl" />
                    <div className="absolute right-10 top-32 h-80 w-80 rounded-full bg-purple-500/5 blur-3xl" />

                    <div
                        className="absolute inset-0 opacity-[0.03]"
                        style={{
                            backgroundImage:
                                'linear-gradient(to right,#000 1px,transparent 1px),linear-gradient(to bottom,#000 1px,transparent 1px)',
                            backgroundSize: '50px 50px',
                        }}
                    />
                </div>

                <div className="mx-auto max-w-5xl px-6 pb-16 pt-16 sm:pb-20 sm:pt-24">
                    <div className="text-center">
                        <span className="inline-flex items-center gap-2 rounded-full border border-primary-main/20 bg-primary-main/10 px-4 py-2 text-sm font-medium text-primary-main">
                            <FileText className="h-4 w-4" />
                            LearnOps Terms
                        </span>

                        <h1 className="mt-6 text-4xl font-black text-zinc-900 sm:text-5xl lg:text-6xl">
                            Terms of{' '}
                            <span className="bg-gradient-to-r from-primary-main via-blue-600 to-purple-500 bg-clip-text text-transparent">
                                Service
                            </span>
                        </h1>

                        <p className="mx-auto mt-6 max-w-2xl text-lg leading-8 text-zinc-600">
                            The basic rules and conditions for using the LearnOps platform.
                        </p>

                        <p className="mt-4 text-sm text-zinc-500">
                            Last updated: September 10, 2026
                        </p>
                    </div>
                </div>
            </section>

            {/* Intro */}
            <main className="mx-auto max-w-5xl px-6 pb-24">
                <section className="mb-8 rounded-3xl border border-primary-main/20 bg-primary-main/5 p-6 sm:p-8">
                    <h2 className="text-xl font-bold text-zinc-900 sm:text-2xl">
                        Welcome to LearnOps
                    </h2>

                    <p className="mt-4 leading-7 text-zinc-600">
                        These Terms of Service describe the rules for using LearnOps.
                        Please read them before creating an account or using the platform.
                        By using LearnOps, you agree to these terms.
                    </p>
                </section>

                <div className="grid gap-6">
                    {sections.map((section) => {
                        const Icon = section.icon;

                        return (
                            <section
                                key={section.title}
                                className="rounded-3xl border border-zinc-200 bg-white p-6 shadow-sm transition-all duration-300 hover:border-primary-main/30 hover:shadow-lg hover:shadow-primary-main/5 sm:p-8"
                            >
                                <div className="flex items-start gap-5">
                                    <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-primary-main/10">
                                        <Icon className="h-6 w-6 text-primary-main" />
                                    </div>

                                    <div>
                                        <h2 className="text-xl font-bold text-zinc-900 sm:text-2xl">
                                            {section.title}
                                        </h2>

                                        <div className="mt-4 leading-7 text-zinc-600">
                                            {section.content}
                                        </div>
                                    </div>
                                </div>
                            </section>
                        );
                    })}
                </div>

                <section className="mt-8 rounded-3xl border border-zinc-200 bg-zinc-50/70 p-6 sm:p-8">
                    <h2 className="text-xl font-bold text-zinc-900 sm:text-2xl">
                        Updates to These Terms
                    </h2>

                    <p className="mt-4 leading-7 text-zinc-600">
                        As LearnOps develops, these terms may need to change. When
                        significant changes are made, we will update the date shown at the
                        top of this page and provide appropriate notice where necessary.
                    </p>
                </section>

                <section className="mt-8 rounded-3xl bg-gradient-to-br from-primary-main to-violet-600 p-8 text-white shadow-xl shadow-primary-main/20 sm:p-10">
                    <h2 className="text-2xl font-bold">
                        Have a question about the terms?
                    </h2>

                    <p className="mt-3 max-w-2xl leading-7 text-white/80">
                        If something is unclear or you need clarification about using
                        LearnOps, we are happy to hear from you.
                    </p>

                    <Link
                        href="/contact"
                        className="mt-6 inline-flex items-center gap-2 rounded-xl bg-white px-5 py-3 font-semibold text-primary-main transition hover:bg-zinc-100"
                    >
                        Contact us
                        <ArrowRight className="h-4 w-4" />
                    </Link>
                </section>
            </main>

            <Footer />
        </div>
    );
}

function Footer() {
    return (
        <footer className="border-t border-zinc-800 bg-zinc-900 pb-6 pt-12 text-zinc-300">
            <div className="mx-auto max-w-7xl px-4 sm:px-6">
                <div className="grid gap-10 sm:grid-cols-2 lg:grid-cols-4">
                    <FooterColumn
                        title="About"
                        links={[
                            ['Our mission', '/about'],
                            ['Open source', '/open-source'],
                            ['Contributing', '/contributing'],
                        ]}
                    />

                    <FooterColumn
                        title="Learning"
                        links={[
                            ['All lessons', '/dashboard'],
                            ['Learning paths', '/dashboard#learning-journey'],
                            ['Quizzes', '/dashboard'],
                        ]}
                    />

                    <FooterColumn
                        title="Support"
                        links={[
                            ['FAQ', '/faq'],
                            ['Report an issue', 'https://github.com/shaheeeer-dev/LearnOps/issues'],
                            ['Contact', '/contact'],
                        ]}
                    />

                    <FooterColumn
                        title="Stay connected"
                        links={[
                            ['Creator', 'https://shaheer-dev.netlify.app/'],
                            ['LinkedIn', 'https://www.linkedin.com/in/shaheer-dev/'],
                            ['GitHub', 'https://github.com/shaheeeer-dev'],
                        ]}
                    />
                </div>

                <div className="mt-12 flex flex-col items-center justify-between gap-4 border-t border-zinc-700 pt-8 text-sm text-zinc-500 sm:flex-row">
                    <p>© {new Date().getFullYear()} LearnOps. All rights reserved.</p>

                    <div className="flex gap-6">
                        <Link href="/privacy" className="transition-colors hover:text-primary-main">
                            Privacy
                        </Link>
                        <Link href="/terms" className="transition-colors hover:text-primary-main">
                            Terms
                        </Link>
                        <Link href="/contact" className="transition-colors hover:text-primary-main">
                            Contact
                        </Link>
                    </div>
                </div>
            </div>
        </footer>
    );
}

function FooterColumn({
    title,
    links,
}: {
    title: string;
    links: [string, string][];
}) {
    return (
        <div>
            <h4 className="text-sm font-semibold text-white">{title}</h4>

            <ul className="mt-4 space-y-2.5 text-sm text-zinc-400">
                {links.map(([label, href]) => (
                    <li key={label}>
                        <Link
                            href={href}
                            className="transition-colors hover:text-primary-main"
                        >
                            {label}
                        </Link>
                    </li>
                ))}
            </ul>
        </div>
    );
}