'use client';

import Image from 'next/image';
import { Camera, Pencil, User } from 'lucide-react';
import { useAuth } from '@/contexts/auth-context';

export function AccountHero() {
  const { user } = useAuth();

  const name = user?.display_name || user?.github_username || 'Learner';
  const bio = user?.bio || 'Software Engineering student passionate about Linux, DevOps and building production-ready systems.';
  const avatar = user?.github_avatar;

  return (
    <section className="relative overflow-hidden rounded-3xl border border-zinc-200 bg-white shadow-sm">

      {/* Purple Background Glow */}

      <div className="absolute inset-0 bg-gradient-to-br from-primary-main/10 via-transparent to-violet-100/40" />

      <div className="absolute -right-24 -top-24 h-72 w-72 rounded-full bg-primary-main/10 blur-3xl" />

      <div className="relative flex flex-col gap-8 p-8 lg:flex-row lg:items-center lg:justify-between">

        {/* Left */}

        <div className="flex items-center gap-6">

          <div className="relative">

            <div className="flex h-24 w-24 items-center justify-center overflow-hidden rounded-full bg-gradient-to-br from-primary-main to-violet-600 shadow-xl shadow-primary-main/20 ring-4 ring-white">
              {avatar ? (
                <Image
                  src={avatar}
                  alt={name}
                  width={96}
                  height={96}
                  className="h-full w-full object-cover"
                  unoptimized
                />
              ) : (
                <User
                  className="h-11 w-11 text-white"
                  strokeWidth={2.1}
                />
              )}
            </div>

            <button
              className="absolute -bottom-1 -right-1 flex h-9 w-9 items-center justify-center rounded-full border border-white bg-white shadow-md transition hover:scale-105"
            >
              <Camera className="h-4 w-4 text-primary-main" />
            </button>

          </div>

          <div>

            <p className="text-sm font-semibold text-primary-main">
              Account
            </p>

            <h1 className="mt-1 text-4xl font-bold tracking-tight text-zinc-900">
              {name}
            </h1>

            <p className="mt-3 max-w-xl text-zinc-600">
              {bio}
            </p>

          </div>

        </div>

        {/* Right */}

        <button
          className="inline-flex items-center gap-2 rounded-2xl bg-primary-main px-6 py-3 font-semibold text-white shadow-lg shadow-primary-main/20 transition hover:-translate-y-1 hover:shadow-xl hover:shadow-primary-main/30"
        >
          <Pencil className="h-4 w-4" />

          Edit Profile
        </button>

      </div>

    </section>
  );
}