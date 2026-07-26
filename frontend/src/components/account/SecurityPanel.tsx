'use client';

import { useState } from 'react';

import {
  Globe,
  KeyRound,
  Laptop,
  Lock,
  LogOut,
  Save,
  ShieldCheck,
} from 'lucide-react';

import { SettingCard } from './SettingCard';

export function SecurityPanel() {
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');

  return (
    <div className="space-y-6">

      {/* ====================================================== */}
      {/* Change Password */}
      {/* ====================================================== */}

      <SettingCard
        title="Password"
        description="Update your account password to keep your account secure."
        action={
          <button className="inline-flex items-center gap-2 rounded-2xl bg-primary-main px-5 py-3 font-semibold text-white shadow-lg shadow-primary-main/20 transition hover:-translate-y-1 hover:shadow-xl hover:shadow-primary-main/30">
            <Save className="h-4 w-4" />
            Save Password
          </button>
        }
      >

        <div className="grid gap-6">

          {/* Current */}

          <div>

            <label className="mb-2 block text-sm font-semibold text-zinc-700">
              Current Password
            </label>

            <div className="flex items-center gap-3 rounded-2xl border border-zinc-200 px-4 py-3 transition focus-within:border-primary-main focus-within:ring-4 focus-within:ring-primary-main/10">

              <Lock className="h-5 w-5 text-zinc-400" />

              <input
                type="password"
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
                placeholder="Current password"
                className="w-full bg-transparent outline-none"
              />

            </div>

          </div>

          {/* New */}

          <div>

            <label className="mb-2 block text-sm font-semibold text-zinc-700">
              New Password
            </label>

            <div className="flex items-center gap-3 rounded-2xl border border-zinc-200 px-4 py-3 transition focus-within:border-primary-main focus-within:ring-4 focus-within:ring-primary-main/10">

              <KeyRound className="h-5 w-5 text-zinc-400" />

              <input
                type="password"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                placeholder="New password"
                className="w-full bg-transparent outline-none"
              />

            </div>

          </div>

          {/* Confirm */}

          <div>

            <label className="mb-2 block text-sm font-semibold text-zinc-700">
              Confirm Password
            </label>

            <div className="flex items-center gap-3 rounded-2xl border border-zinc-200 px-4 py-3 transition focus-within:border-primary-main focus-within:ring-4 focus-within:ring-primary-main/10">

              <ShieldCheck className="h-5 w-5 text-zinc-400" />

              <input
                type="password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="Confirm password"
                className="w-full bg-transparent outline-none"
              />

            </div>

          </div>

        </div>

        {/* TODO:
            Frontend:
            - Password strength meter
            - Show / Hide password
            - Validation
        */}

        {/* TODO:
            Backend:
            PATCH /password

            {
              currentPassword,
              newPassword
            }
        */}

      </SettingCard>

      {/* ====================================================== */}
      {/* Current Session */}
      {/* ====================================================== */}

      <SettingCard
        title="Current Session"
        description="Information about your currently signed in device."
      >

        <div className="flex flex-col gap-6 rounded-3xl border border-zinc-200 bg-zinc-50 p-6 lg:flex-row lg:items-center lg:justify-between">

          <div className="flex items-center gap-5">

            <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-primary-main/10">

              <Laptop className="h-7 w-7 text-primary-main" />

            </div>

            <div>

              <h3 className="font-semibold text-zinc-900">
                MacBook Pro
              </h3>

              <p className="mt-1 text-sm text-zinc-500">
                Chrome • Current Device
              </p>

            </div>

          </div>

          <div className="flex items-center gap-2 rounded-full bg-emerald-100 px-4 py-2 text-sm font-medium text-emerald-700">

            <Globe className="h-4 w-4" />

            Active Session

          </div>

        </div>

        {/* TODO:
            Backend:
            GET /sessions

            Return:
            device
            browser
            os
            ip
            lastActive
        */}

      </SettingCard>

      {/* ====================================================== */}
      {/* Sign Out */}
      {/* ====================================================== */}

      <SettingCard
        title="Sign Out Everywhere"
        description="End all active sessions on every device except this one."
      >

        <div className="flex flex-col gap-5 rounded-3xl border border-red-200 bg-red-50 p-6 lg:flex-row lg:items-center lg:justify-between">

          <div>

            <h3 className="font-semibold text-red-700">
              Remove all other active sessions
            </h3>

            <p className="mt-2 max-w-xl text-sm leading-6 text-red-600">
              If you think someone else has access to your account,
              signing out everywhere will immediately revoke every
              active session except the one you're currently using.
            </p>

          </div>

          <button className="inline-flex items-center gap-2 rounded-2xl bg-red-600 px-6 py-3 font-semibold text-white transition hover:bg-red-700">

            <LogOut className="h-4 w-4" />

            Sign Out Everywhere

          </button>

        </div>

        {/* TODO:
            Backend:
            DELETE /sessions

            Logout every device except current session.
        */}

      </SettingCard>

    </div>
  );
}