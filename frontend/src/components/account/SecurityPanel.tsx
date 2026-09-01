'use client';

import { useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion } from 'framer-motion';
import {
  CheckCircle2,
  Eye,
  EyeOff,
  KeyRound,
  Lock,
  Save,
  ShieldCheck,
  X,
  XCircle,
} from 'lucide-react';

import { useAuth } from '@/contexts/auth-context';
import { changePassword, sendVerificationCode } from '@/lib/api';

import { SettingCard } from './SettingCard';

export function SecurityPanel() {
  const { user } = useAuth();

  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');

  const [showCurrent, setShowCurrent] = useState(false);
  const [showNew, setShowNew] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);

  const [saving, setSaving] = useState(false);
  const [status, setStatus] = useState<{ type: 'success' | 'error'; message: string } | null>(null);

  const [otpCode, setOtpCode] = useState(['', '', '', '', '', '']);
  const [showOtpModal, setShowOtpModal] = useState(false);
  const [otpSending, setOtpSending] = useState(false);
  const otpInputRefs = useRef<(HTMLInputElement | null)[]>([]);

  function handleOtpChange(index: number, value: string) {
    const cleanValue = value.replace(/[^0-9]/g, '');
    if (!cleanValue && value !== '') return;
    const newCode = [...otpCode];
    newCode[index] = cleanValue.slice(-1);
    setOtpCode(newCode);
    if (cleanValue && index < 5) {
      otpInputRefs.current[index + 1]?.focus();
    }
  }

  function handleOtpKeyDown(index: number, e: React.KeyboardEvent<HTMLInputElement>) {
    if (e.key === 'Backspace' && !otpCode[index] && index > 0) {
      otpInputRefs.current[index - 1]?.focus();
    }
  }

  function handleOtpPaste(e: React.ClipboardEvent<HTMLInputElement>) {
    e.preventDefault();
    const pasted = e.clipboardData.getData('text').replace(/[^0-9]/g, '').slice(0, 6);
    if (!pasted) return;
    const newCode = ['', '', '', '', '', ''];
    for (let i = 0; i < pasted.length; i++) {
      newCode[i] = pasted[i];
    }
    setOtpCode(newCode);
    const nextIndex = Math.min(pasted.length, 5);
    setTimeout(() => otpInputRefs.current[nextIndex]?.focus(), 0);
  }

  // Check password strength criteria
  const hasMinLength = newPassword.length >= 8;
  const hasUpperLower = /[a-z]/.test(newPassword) && /[A-Z]/.test(newPassword);
  const hasNumberOrSymbol = /[0-9!@#$%^&*()_+\-=\[\]{};':"\\|,.<>\/?~`]/.test(newPassword);
  const passwordsMatch = newPassword.length > 0 && newPassword === confirmPassword;

  const criteriaMet = [hasMinLength, hasUpperLower, hasNumberOrSymbol].filter(Boolean).length;

  let strengthLabel: 'Weak' | 'Medium' | 'Strong' = 'Weak';
  let strengthClass = 'w-1/3 bg-red-500';

  if (hasMinLength && criteriaMet === 3) {
    strengthLabel = 'Strong';
    strengthClass = 'w-full bg-emerald-500';
  } else if (hasMinLength || criteriaMet >= 2) {
    strengthLabel = 'Medium';
    strengthClass = 'w-2/3 bg-amber-500';
  } else {
    strengthLabel = 'Weak';
    strengthClass = 'w-1/3 bg-red-500';
  }

  // Determine if account is GitHub OAuth only
  const isGitHubAccount = Boolean(user?.github_id);

  async function handleInitiatePasswordChange(e: React.FormEvent) {
    e.preventDefault();
    setStatus(null);

    if (!currentPassword) {
      setStatus({ type: 'error', message: 'Please enter your current password.' });
      return;
    }

    if (!hasMinLength) {
      setStatus({ type: 'error', message: 'New password must be at least 8 characters long.' });
      return;
    }

    if (newPassword !== confirmPassword) {
      setStatus({ type: 'error', message: 'New passwords do not match.' });
      return;
    }

    if (user?.email) {
      setOtpSending(true);
      try {
        await sendVerificationCode();
        setOtpCode(['', '', '', '', '', '']);
        setShowOtpModal(true);
        setStatus({ type: 'success', message: `Verification code sent to ${user.email}. Enter code below to finalize.` });
        setTimeout(() => otpInputRefs.current[0]?.focus(), 100);
      } catch {
        setStatus({ type: 'error', message: 'Failed to send verification code to your email.' });
      } finally {
        setOtpSending(false);
      }
    } else {
      await executePasswordChange();
    }
  }

  async function executePasswordChange(codeToVerify?: string) {
    setSaving(true);
    setStatus(null);

    try {
      const res = await changePassword(currentPassword, newPassword, codeToVerify);
      setStatus({ type: 'success', message: res.message || 'Password updated successfully!' });
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      setShowOtpModal(false);
      setOtpCode(['', '', '', '', '', '']);
    } catch (err: unknown) {
      const errorMsg =
        (err as { response?: { data?: { message?: string } } })?.response?.data?.message ||
        'Failed to update password. Please check your current password and code.';
      setStatus({ type: 'error', message: errorMsg });
    } finally {
      setSaving(false);
    }
  }

  if (isGitHubAccount) {
    return (
      <div className="space-y-6">
        <SettingCard
          title="Security & Authentication"
          description="Manage how you authenticate and access your account."
        >
          <div className="flex items-start gap-4 rounded-2xl border border-blue-100 bg-blue-50/50 p-6 text-blue-900">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-blue-100 text-blue-600">
              <ShieldCheck className="h-6 w-6" />
            </div>
            <div>
              <h3 className="font-bold text-blue-950">GitHub Managed Security</h3>
              <p className="mt-1 text-sm leading-relaxed text-blue-800">
                You logged in using <strong>GitHub OAuth</strong>. Your password and multi-factor authentication preferences are managed directly through your GitHub account security settings.
              </p>
              <div className="mt-4">
                <a
                  href="https://github.com/settings/security"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-4 py-2 text-sm font-semibold text-white shadow-md shadow-blue-500/20 transition hover:bg-blue-700"
                >
                  Manage GitHub Security
                </a>
              </div>
            </div>
          </div>
        </SettingCard>
      </div>
    );
  }

  const fullOtpString = otpCode.join('');

  return (
    <div className="space-y-6 relative">
      <SettingCard
        title="Password"
        description="Update your account password to keep your account secure."
        action={
          <button
            onClick={handleInitiatePasswordChange}
            disabled={saving || otpSending}
            className="inline-flex items-center gap-2 rounded-2xl bg-primary-main px-5 py-3 font-semibold text-white shadow-lg shadow-primary-main/20 transition hover:-translate-y-1 hover:shadow-xl hover:shadow-primary-main/30 disabled:opacity-60"
          >
            <Save className="h-4 w-4" />
            {otpSending ? 'Sending Code...' : saving ? 'Saving...' : 'Save Password'}
          </button>
        }
      >
        <form onSubmit={handleInitiatePasswordChange} className="grid gap-6">
          {/* Current Password */}
          <div>
            <label className="mb-2 block text-sm font-semibold text-zinc-700">
              Current Password
            </label>
            <div className="flex items-center gap-3 rounded-2xl border border-zinc-200 px-4 py-3 transition focus-within:border-primary-main focus-within:ring-4 focus-within:ring-primary-main/10">
              <Lock className="h-5 w-5 text-zinc-400 shrink-0" />
              <input
                type={showCurrent ? 'text' : 'password'}
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
                placeholder="Enter current password"
                className="w-full bg-transparent outline-none"
              />
              <button
                type="button"
                onClick={() => setShowCurrent(!showCurrent)}
                className="text-zinc-400 hover:text-zinc-600 focus:outline-none"
              >
                {showCurrent ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
          </div>

          {/* New Password */}
          <div>
            <label className="mb-2 block text-sm font-semibold text-zinc-700">
              New Password
            </label>
            <div className="flex items-center gap-3 rounded-2xl border border-zinc-200 px-4 py-3 transition focus-within:border-primary-main focus-within:ring-4 focus-within:ring-primary-main/10">
              <KeyRound className="h-5 w-5 text-zinc-400 shrink-0" />
              <input
                type={showNew ? 'text' : 'password'}
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                placeholder="Enter new password (min. 8 chars)"
                className="w-full bg-transparent outline-none"
              />
              <button
                type="button"
                onClick={() => setShowNew(!showNew)}
                className="text-zinc-400 hover:text-zinc-600 focus:outline-none"
              >
                {showNew ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>

            {/* Password Strength Meter */}
            {newPassword.length > 0 && (
              <div className="mt-3 space-y-2">
                <div className="flex items-center gap-2">
                  <div className="h-2 flex-1 overflow-hidden rounded-full bg-zinc-100">
                    <div
                      className={`h-full transition-all duration-300 ${strengthClass}`}
                    />
                  </div>
                  <span className="text-xs font-semibold text-zinc-500">
                    {strengthLabel}
                  </span>
                </div>

                <div className="flex flex-wrap gap-4 text-xs text-zinc-500 pt-1">
                  <span className={`inline-flex items-center gap-1 ${hasMinLength ? 'text-emerald-600 font-medium' : ''}`}>
                    {hasMinLength ? <CheckCircle2 className="h-3.5 w-3.5" /> : <span className="h-1.5 w-1.5 rounded-full bg-zinc-300" />}
                    At least 8 characters
                  </span>
                  <span className={`inline-flex items-center gap-1 ${hasUpperLower ? 'text-emerald-600 font-medium' : ''}`}>
                    {hasUpperLower ? <CheckCircle2 className="h-3.5 w-3.5" /> : <span className="h-1.5 w-1.5 rounded-full bg-zinc-300" />}
                    Uppercase & lowercase
                  </span>
                  <span className={`inline-flex items-center gap-1 ${hasNumberOrSymbol ? 'text-emerald-600 font-medium' : ''}`}>
                    {hasNumberOrSymbol ? <CheckCircle2 className="h-3.5 w-3.5" /> : <span className="h-1.5 w-1.5 rounded-full bg-zinc-300" />}
                    Number or symbol
                  </span>
                </div>
              </div>
            )}
          </div>

          {/* Confirm Password */}
          <div>
            <label className="mb-2 block text-sm font-semibold text-zinc-700">
              Confirm New Password
            </label>
            <div className="flex items-center gap-3 rounded-2xl border border-zinc-200 px-4 py-3 transition focus-within:border-primary-main focus-within:ring-4 focus-within:ring-primary-main/10">
              <ShieldCheck className="h-5 w-5 text-zinc-400 shrink-0" />
              <input
                type={showConfirm ? 'text' : 'password'}
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="Re-enter new password"
                className="w-full bg-transparent outline-none"
              />
              <button
                type="button"
                onClick={() => setShowConfirm(!showConfirm)}
                className="text-zinc-400 hover:text-zinc-600 focus:outline-none"
              >
                {showConfirm ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
            {confirmPassword.length > 0 && (
              <p className={`mt-2 text-xs font-medium ${passwordsMatch ? 'text-emerald-600' : 'text-red-500'}`}>
                {passwordsMatch ? '✓ Passwords match' : '✕ Passwords do not match'}
              </p>
            )}
          </div>
        </form>

        {status && (
          <div
            className={`mt-6 flex items-center gap-3 rounded-2xl p-4 text-sm font-medium ${
              status.type === 'success'
                ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                : 'bg-red-50 text-red-800 border border-red-200'
            }`}
          >
            {status.type === 'success' ? (
              <CheckCircle2 className="h-5 w-5 text-emerald-600 shrink-0" />
            ) : (
              <XCircle className="h-5 w-5 text-red-600 shrink-0" />
            )}
            <span>{status.message}</span>
          </div>
        )}
      </SettingCard>

      {typeof document !== 'undefined' && createPortal(
        <AnimatePresence>
          {showOtpModal && (
            <motion.div
              className="fixed inset-0 z-[9999] flex items-center justify-center px-4 py-6 sm:px-6"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
            >
              <motion.div
                className="absolute inset-0 cursor-default bg-zinc-950/70 backdrop-blur-md"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
              />
              <motion.div
                role="dialog"
                aria-modal="true"
                aria-labelledby="security-otp-modal-title"
                initial={{ opacity: 0, y: 30, scale: 0.96 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: 20, scale: 0.96 }}
                transition={{ duration: 0.22, ease: 'easeOut' }}
                className="relative z-10 w-full max-w-lg overflow-hidden rounded-3xl border border-white/10 bg-white shadow-2xl"
              >
                <div className="flex items-start justify-between border-b border-zinc-200 px-6 py-5">
                  <div>
                    <p className="text-sm font-medium uppercase tracking-[0.2em] text-primary-main/80">
                      Security Verification
                    </p>
                    <h4 id="security-otp-modal-title" className="mt-1 text-2xl font-bold text-zinc-900">
                      Confirm Password Change
                    </h4>
                  </div>
                  <button
                    type="button"
                    onClick={() => setShowOtpModal(false)}
                    className="rounded-full border border-zinc-200 p-2 text-zinc-500 transition-colors hover:border-zinc-300 hover:text-zinc-900"
                    aria-label="Close modal"
                  >
                    <X className="h-5 w-5" />
                  </button>
                </div>
                <div className="px-6 py-6">
                  <p className="text-sm leading-7 text-zinc-700">
                    We sent a 6-digit security passcode to{' '}
                    <strong>{user?.email}</strong>. Enter the passcode below to confirm changing your password.
                  </p>
                  <div className="mt-8 grid grid-cols-6 gap-2 sm:gap-3">
                    {[0, 1, 2, 3, 4, 5].map((index) => (
                      <input
                        key={index}
                        ref={(el) => { otpInputRefs.current[index] = el; }}
                        type="text"
                        inputMode="numeric"
                        maxLength={1}
                        value={otpCode[index] || ''}
                        onChange={(e) => handleOtpChange(index, e.target.value)}
                        onKeyDown={(e) => handleOtpKeyDown(index, e)}
                        onPaste={handleOtpPaste}
                        className="h-12 sm:h-14 w-full rounded-2xl border-2 border-zinc-200 bg-zinc-50/50 text-center font-mono text-xl sm:text-2xl font-bold text-zinc-900 shadow-sm transition-all focus:border-primary-main focus:bg-white focus:outline-none focus:ring-4 focus:ring-primary-main/10"
                      />
                    ))}
                  </div>
                  <div className="mt-8 flex items-center justify-end gap-3">
                    <button
                      type="button"
                      onClick={() => setShowOtpModal(false)}
                      className="rounded-2xl border border-zinc-200 px-5 py-3 font-semibold text-zinc-700 transition hover:bg-zinc-50"
                    >
                      Cancel
                    </button>
                    <button
                      type="button"
                      onClick={() => executePasswordChange(fullOtpString)}
                      disabled={fullOtpString.length !== 6 || saving}
                      className="inline-flex items-center gap-2 rounded-2xl bg-primary-main px-6 py-3 font-semibold text-white shadow-lg shadow-primary-main/20 transition hover:-translate-y-0.5 hover:shadow-xl hover:shadow-primary-main/30 disabled:opacity-50"
                    >
                      {saving ? 'Verifying...' : 'Confirm Change'}
                    </button>
                  </div>
                </div>
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>,
        document.body
      )}
    </div>
  );
}