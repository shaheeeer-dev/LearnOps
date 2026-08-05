'use client';

import { useState } from 'react';

import {
  KeyRound,
  Lock,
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

    </div>
  );
}