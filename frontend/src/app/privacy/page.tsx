'use client';

import Link from 'next/link';
import {
    ShieldCheck,
    Lock,
    Database,
    UserCheck,
    Mail,
    ArrowRight,
} from 'lucide-react';
import { Header } from '@/components/Header';

const sections = [
    {
        icon: Database,
        title: 'Information We Collect',
        content: (
            <>
                <p>
                    When you use LearnOps, we may collect information needed to provide
                    and improve the platform. This can include account information such
                    as your name, email address, username, and profile details.
                </p>
                <p className="mt-4">
                    We may also collect learning activity such as completed lessons,
                    quiz results, lab progress, and other information required to track
                    your learning journey.
                </p>
            </>
        ),
    },
    {
        icon: UserCheck,
        title: 'How We Use Your Information',
        content: (
            <>
                <p>
                    Your information is used to operate LearnOps and provide features
                    such as authentication, progress tracking, personalized learning
                    status, and account management.
                </p>
                <p className="mt-4">
                    We may also use aggregated or non-identifying information to
                    understand how the platform is being used and improve lessons,
                    labs, performance, and overall user experience.
                </p>
            </>
        ),
    },
    {
        icon: Lock,
        title: 'Account & Security',
        content: (
            <>
                <p>
                    We take reasonable measures to protect your account information and
                    maintain the security of the platform.
                </p>
                <p className="mt-4">
                    You are responsible for keeping your account credentials secure and
                    should contact us if you believe your account has been accessed
                    without permission.
                </p>
            </>
        ),
    },
    {
        icon: ShieldCheck,
        title: 'Third-Party Services',
        content: (
            <>
                <p>
                    LearnOps may rely on third-party infrastructure and services to
                    operate parts of the platform, such as hosting, authentication,
                    databases, analytics, or other technical services.
                </p>
                <p className="mt-4">
                    These providers may process information only as necessary to
                    provide their services to LearnOps and its users.
                </p>
            </>
        ),
    },
    {
        icon: Mail,
        title: 'Communications',
        content: (
            <>
                <p>
                    If you subscribe to notifications or provide your email address,
                    LearnOps may use it to send important account, platform, or
                    learning-related communications.
                </p>
                <p className="mt-4">
                    You should be able to manage optional communications through the
                    available notification settings or by contacting us.
                </p>
            </>
        ),
    },
];

export default function PrivacyPage() {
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
                            <ShieldCheck className="h-4 w-4" />
                            Your Privacy Matters
                        </span>

                        <h1 className="mt-6 text-4xl font-black text-zinc-900 sm:text-5xl lg:text-6xl">
                            Privacy{' '}
                            <span className="bg-gradient-to-r from-primary-main via-blue-600 to-purple-500 bg-clip-text text-transparent">
                                Policy
                            </span>
                        </h1>

                        <p className="mx-auto mt-6 max-w-2xl text-lg leading-8 text-zinc-600">
                            Learn how LearnOps collects, uses, and protects information when
                            you use our learning platform.
                        </p>

                        <p className="mt-4 text-sm text-zinc-500">
                            Last updated: September 10, 2026
                        </p>
                    </div>
                </div>
            </section>

            {/* Content */}
            <main className="mx-auto max-w-5xl px-6 pb-24">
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

                                    <div className="min-w-0">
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

                {/* Additional information */}
                <section className="mt-8 rounded-3xl border border-zinc-200 bg-zinc-50/70 p-6 sm:p-8">
                    <h2 className="text-xl font-bold text-zinc-900 sm:text-2xl">
                        Your Choices
                    </h2>

                    <p className="mt-4 leading-7 text-zinc-600">
                        You can review and update certain account information through your
                        LearnOps account settings. If you want to request changes,
                        clarification, or deletion of information associated with your
                        account, you can contact the LearnOps team.
                    </p>

                    <Link
                        href="/contact"
                        className="group mt-6 inline-flex items-center gap-2 font-semibold text-primary-main"
                    >
                        Contact LearnOps
                        <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
                    </Link>
                </section>

                {/* Contact */}
                <section className="mt-8 rounded-3xl bg-gradient-to-br from-primary-main to-violet-600 p-8 text-white shadow-xl shadow-primary-main/20 sm:p-10">
                    <h2 className="text-2xl font-bold">
                        Questions about privacy?
                    </h2>

                    <p className="mt-3 max-w-2xl leading-7 text-white/80">
                        If you have questions about this Privacy Policy or how your
                        information is handled, please reach out to us.
                    </p>

                    <Link
                        href="/contact"
                        className="mt-6 inline-flex items-center gap-2 rounded-xl bg-white px-5 py-3 font-semibold text-primary-main transition hover:bg-zinc-100"
                    >
                        Get in touch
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