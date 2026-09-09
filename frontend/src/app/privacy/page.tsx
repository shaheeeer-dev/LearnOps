'use client';

import Link from 'next/link';
import {
    ArrowRight,
    Database,
    Lock,
    Mail,
    ShieldCheck,
    UserCheck,
} from 'lucide-react';
import { Header } from '@/components/Header';

export default function PrivacyPage() {
    return (
        <main className="min-h-screen bg-white text-zinc-800">
            <Header />

            {/* Hero */}
            <section className="relative overflow-hidden border-b border-zinc-200 bg-white">
                <div className="absolute inset-0 overflow-hidden pointer-events-none">
                    <div className="absolute -left-32 -top-32 h-72 w-72 rounded-full bg-primary-main/10 blur-3xl" />
                    <div className="absolute -right-32 top-20 h-80 w-80 rounded-full bg-blue-500/10 blur-3xl" />
                    <div className="absolute bottom-0 left-1/2 h-64 w-64 -translate-x-1/2 rounded-full bg-purple-500/10 blur-3xl" />
                </div>

                <div
                    className="absolute inset-0 opacity-[0.035]"
                    style={{
                        backgroundImage:
                            'linear-gradient(#6F41EC 1px, transparent 1px), linear-gradient(90deg, #6F41EC 1px, transparent 1px)',
                        backgroundSize: '40px 40px',
                    }}
                />

                <div className="relative mx-auto max-w-6xl px-6 py-20 sm:px-8 sm:py-24 lg:px-12">
                    <div className="max-w-3xl">
                        <div className="mb-6 inline-flex items-center gap-2 rounded-full border border-primary-main/20 bg-primary-main/10 px-4 py-2 text-sm font-medium text-primary-main">
                            <ShieldCheck className="h-4 w-4" />
                            Privacy
                        </div>

                        <h1 className="text-4xl font-bold tracking-tight text-zinc-900 sm:text-5xl">
                            Your privacy matters.
                        </h1>

                        <p className="mt-6 max-w-2xl text-lg leading-8 text-zinc-600">
                            LearnOps is built to make DevOps learning simple, practical, and
                            accessible. This page explains what information we collect, how
                            we use it, and the choices you have.
                        </p>

                        <p className="mt-4 text-sm text-zinc-500">
                            Last updated: September 10, 2026
                        </p>
                    </div>
                </div>
            </section>

            {/* Main Content */}
            <section className="mx-auto max-w-5xl px-6 py-16 sm:px-8 lg:px-12">
                <div className="space-y-12">
                    {/* Information We Collect */}
                    <section>
                        <div className="mb-5 flex items-center gap-3">
                            <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-primary-main/10 text-primary-main">
                                <Database className="h-5 w-5" />
                            </div>

                            <h2 className="text-2xl font-bold text-zinc-900">
                                Information We Collect
                            </h2>
                        </div>

                        <div className="space-y-4 text-zinc-600 leading-7">
                            <p>
                                When you create an account, LearnOps may collect basic
                                information such as your name, email address, GitHub username,
                                profile information, and account preferences.
                            </p>

                            <p>
                                We may also collect information about your learning activity,
                                such as completed lessons, quiz results, lab progress, and
                                platform interactions. This helps us provide progress tracking
                                and improve the learning experience.
                            </p>

                            <p>
                                Some technical information may also be collected automatically,
                                such as browser information, device information, and basic
                                application logs required to operate and secure the platform.
                            </p>
                        </div>
                    </section>

                    {/* How We Use Your Information */}
                    <section>
                        <div className="mb-5 flex items-center gap-3">
                            <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-primary-main/10 text-primary-main">
                                <UserCheck className="h-5 w-5" />
                            </div>

                            <h2 className="text-2xl font-bold text-zinc-900">
                                How We Use Your Information
                            </h2>
                        </div>

                        <div className="space-y-4 text-zinc-600 leading-7">
                            <p>
                                We use collected information to provide and maintain LearnOps,
                                authenticate users, save learning progress, validate labs, and
                                improve the platform.
                            </p>

                            <p>
                                We may also use information to communicate important
                                account-related updates, security notices, and platform
                                changes.
                            </p>

                            <p>
                                LearnOps doesn&apos;t sell your personal information to third
                                parties.
                            </p>
                        </div>
                    </section>

                    {/* Account & Security */}
                    <section>
                        <div className="mb-5 flex items-center gap-3">
                            <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-primary-main/10 text-primary-main">
                                <Lock className="h-5 w-5" />
                            </div>

                            <h2 className="text-2xl font-bold text-zinc-900">
                                Account &amp; Security
                            </h2>
                        </div>

                        <div className="space-y-4 text-zinc-600 leading-7">
                            <p>
                                Account credentials and authentication information are handled
                                using security practices appropriate for the platform.
                            </p>

                            <p>
                                If you use GitHub authentication, LearnOps receives the
                                information provided through the GitHub authentication flow
                                that is necessary to create and maintain your LearnOps account.
                            </p>

                            <p>
                                You are responsible for keeping your account credentials
                                secure and for contacting us if you believe your account has
                                been accessed without authorization.
                            </p>
                        </div>
                    </section>

                    {/* Third-Party Services */}
                    <section>
                        <div className="mb-5 flex items-center gap-3">
                            <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-primary-main/10 text-primary-main">
                                <ShieldCheck className="h-5 w-5" />
                            </div>

                            <h2 className="text-2xl font-bold text-zinc-900">
                                Third-Party Services
                            </h2>
                        </div>

                        <div className="space-y-4 text-zinc-600 leading-7">
                            <p>
                                LearnOps may rely on third-party infrastructure and services
                                to operate parts of the platform, such as hosting, databases,
                                authentication, analytics, email delivery, or lab
                                infrastructure.
                            </p>

                            <p>
                                These services may process information according to their own
                                privacy policies and terms. We aim to use services that provide
                                appropriate security and privacy controls.
                            </p>
                        </div>
                    </section>

                    {/* Communications */}
                    <section>
                        <div className="mb-5 flex items-center gap-3">
                            <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-primary-main/10 text-primary-main">
                                <Mail className="h-5 w-5" />
                            </div>

                            <h2 className="text-2xl font-bold text-zinc-900">
                                Communications
                            </h2>
                        </div>

                        <div className="space-y-4 text-zinc-600 leading-7">
                            <p>
                                If you subscribe to LearnOps communications, we may send
                                product updates, learning-related announcements, or important
                                platform information.
                            </p>

                            <p>
                                You can unsubscribe from optional email communications at any
                                time using the available unsubscribe mechanism or by contacting
                                us.
                            </p>
                        </div>
                    </section>

                    {/* Your Choices */}
                    <section className="rounded-3xl border border-zinc-200 bg-zinc-50/70 p-8">
                        <h2 className="text-2xl font-bold text-zinc-900">
                            Your Choices
                        </h2>

                        <p className="mt-4 leading-7 text-zinc-600">
                            If you have questions about your information, want to request an
                            account-related change, or have a privacy concern, you can
                            contact the LearnOps team.
                        </p>

                        <Link
                            href="/contact"
                            className="mt-6 inline-flex items-center gap-2 font-semibold text-primary-main transition hover:gap-3"
                        >
                            Contact LearnOps
                            <ArrowRight className="h-4 w-4" />
                        </Link>
                    </section>
                </div>
            </section>

            {/* CTA */}
            <section className="px-6 pb-20 sm:px-8 lg:px-12">
                <div className="mx-auto max-w-5xl overflow-hidden rounded-3xl bg-gradient-to-br from-primary-main to-violet-600 p-8 text-white shadow-xl shadow-primary-main/20 sm:p-12">
                    <h2 className="text-3xl font-bold">
                        Have a privacy question?
                    </h2>

                    <p className="mt-3 max-w-2xl text-white/80">
                        Reach out to us and we&apos;ll do our best to help.
                    </p>

                    <Link
                        href="/contact"
                        className="mt-7 inline-flex items-center gap-2 rounded-xl bg-white px-5 py-3 font-semibold text-primary-main transition hover:bg-zinc-100"
                    >
                        Contact Us
                        <ArrowRight className="h-4 w-4" />
                    </Link>
                </div>
            </section>

            {/* Footer */}
            <footer className="border-t border-zinc-200 bg-zinc-50/50">
                <div className="mx-auto max-w-6xl px-6 py-12 sm:px-8 lg:px-12">
                    <div className="grid gap-10 sm:grid-cols-2 lg:grid-cols-4">
                        <div>
                            <div className="text-xl font-bold text-zinc-900">LearnOps</div>
                            <p className="mt-3 max-w-xs text-sm leading-6 text-zinc-500">
                                Learn DevOps by understanding concepts and practicing them in
                                real environments.
                            </p>
                        </div>

                        <div>
                            <h3 className="font-semibold text-zinc-900">Learning</h3>
                            <div className="mt-4 space-y-3 text-sm text-zinc-500">
                                <Link
                                    href="/dashboard"
                                    className="block transition hover:text-primary-main"
                                >
                                    Learning Journey
                                </Link>
                                <Link
                                    href="/faq"
                                    className="block transition hover:text-primary-main"
                                >
                                    FAQ
                                </Link>
                            </div>
                        </div>

                        <div>
                            <h3 className="font-semibold text-zinc-900">Support</h3>
                            <div className="mt-4 space-y-3 text-sm text-zinc-500">
                                <Link
                                    href="/contributing"
                                    className="block transition hover:text-primary-main"
                                >
                                    Contributing
                                </Link>
                                <Link
                                    href="/feedback"
                                    className="block transition hover:text-primary-main"
                                >
                                    Give Feedback
                                </Link>
                                <Link
                                    href="/contact"
                                    className="block transition hover:text-primary-main"
                                >
                                    Contact
                                </Link>
                            </div>
                        </div>

                        <div>
                            <h3 className="font-semibold text-zinc-900">Legal</h3>
                            <div className="mt-4 space-y-3 text-sm text-zinc-500">
                                <Link
                                    href="/privacy"
                                    className="block transition hover:text-primary-main"
                                >
                                    Privacy
                                </Link>
                                <Link
                                    href="/terms"
                                    className="block transition hover:text-primary-main"
                                >
                                    Terms
                                </Link>
                            </div>
                        </div>
                    </div>

                    <div className="mt-12 border-t border-zinc-200 pt-6 text-sm text-zinc-500">
                        © 2026 LearnOps. Built for practical DevOps learning.
                    </div>
                </div>
            </footer>
        </main>
    );
}