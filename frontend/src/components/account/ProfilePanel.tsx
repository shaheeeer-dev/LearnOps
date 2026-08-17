'use client';

import { useState } from 'react';

import { Save, User, Mail, FileText } from 'lucide-react';

import { useAuth } from '@/contexts/auth-context';
import { sendVerificationCode, updateProfile } from '@/lib/api';

import { SettingCard } from './SettingCard';
import { SocialInput } from './SocialInput';

export function ProfilePanel() {
  const { user, refreshUser } = useAuth();

  const [fullName, setFullName] = useState(user?.display_name || '');
  const [email, setEmail] = useState(user?.email || '');
  const [bio, setBio] = useState(user?.bio || '');
  const [github, setGithub] = useState(
    user?.github_username ? `https://github.com/${user.github_username}` : ''
  );
  const [linkedin, setLinkedin] = useState(user?.linkedin_url || '');
  const [website, setWebsite] = useState(user?.website_url || '');
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState('');

  // Sync form fields if the user object changes (e.g., after refreshUser())
  const [prevUser, setPrevUser] = useState(user);
  if (user !== prevUser) {
    setPrevUser(user);
    if (user) {
      setFullName(user.display_name || '');
      setEmail(user.email || '');
      setBio(user.bio || '');
      setGithub(user.github_username ? `https://github.com/${user.github_username}` : '');
      setLinkedin(user.linkedin_url || '');
      setWebsite(user.website_url || '');
    }
  }

  const [otpCode, setOtpCode] = useState('');
  const [showOtpModal, setShowOtpModal] = useState(false);
  const [otpSending, setOtpSending] = useState(false);

  async function handleInitiateSave() {
    setMessage('');

    // If user has an email, send OTP first to secure changes
    if (user?.email) {
      setOtpSending(true);
      try {
        await sendVerificationCode();
        setShowOtpModal(true);
        setMessage('A 6-digit security verification code has been sent to your email.');
      } catch {
        setMessage('Failed to send verification code to your email.');
      } finally {
        setOtpSending(false);
      }
    } else {
      // Direct save if no email
      await executeSave();
    }
  }

  async function executeSave(codeToVerify?: string) {
    setSaving(true);
    setMessage('');

    try {
      const githubUsername = github
        ? github.replace(/^https?:\/\/(www\.)?github\.com\//i, '').split('/')[0].trim()
        : null;

      await updateProfile({
        displayName: fullName.trim() || undefined,
        githubUsername: githubUsername || null,
        bio: bio.trim() || null,
        linkedinUrl: linkedin.trim() || null,
        websiteUrl: website.trim() || null,
        verificationCode: codeToVerify || undefined,
      });

      await refreshUser();
      setMessage('Profile updated successfully.');
      setShowOtpModal(false);
      setOtpCode('');
    } catch (err: unknown) {
      const errorMsg =
        (err as { response?: { data?: { message?: string } } })?.response?.data?.message ||
        'Failed to save profile settings.';
      setMessage(errorMsg);
    } finally {
      setSaving(false);
    }
  }

  // Account type checks
  const isGitHubUser = Boolean(user?.github_id);

  return (
    <SettingCard
      title="Profile Information"
      description="Manage your public profile and professional links."
      action={
        <button
          onClick={handleInitiateSave}
          disabled={saving || otpSending}
          className="inline-flex items-center gap-2 rounded-2xl bg-primary-main px-5 py-3 font-semibold text-white shadow-lg shadow-primary-main/20 transition hover:-translate-y-1 hover:shadow-xl hover:shadow-primary-main/30 disabled:opacity-60"
        >
          <Save className="h-4 w-4" />
          {otpSending ? 'Sending Code...' : saving ? 'Saving...' : 'Save Changes'}
        </button>
      }
    >

      {/* ------------------------------------------------ */}
      {/* Basic Information */}
      {/* ------------------------------------------------ */}

      <div className="grid gap-6 lg:grid-cols-2">

        <div>

          <label className="mb-2 block text-sm font-semibold text-zinc-700">
            Full Name
          </label>

          <div className="flex items-center gap-3 rounded-2xl border border-zinc-200 px-4 py-3 transition focus-within:border-primary-main focus-within:ring-4 focus-within:ring-primary-main/10">

            <User className="h-5 w-5 text-zinc-400" />

            <input
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              className="w-full bg-transparent outline-none"
              placeholder="Your name"
            />

          </div>

        </div>

        <div>
          <div className="flex items-center justify-between mb-2">
            <label className="block text-sm font-semibold text-zinc-700">
              Email
            </label>
            {!isGitHubUser ? (
              <span className="text-xs font-medium text-amber-600 bg-amber-50 px-2.5 py-0.5 rounded-full border border-amber-200">
                🔒 Account Email (Locked)
              </span>
            ) : (
              <span className="text-xs font-medium text-emerald-600 bg-emerald-50 px-2.5 py-0.5 rounded-full border border-emerald-200">
                Managed via GitHub OAuth
              </span>
            )}
          </div>

          <div className={`flex items-center gap-3 rounded-2xl border border-zinc-200 px-4 py-3 ${!isGitHubUser ? 'bg-zinc-50' : 'bg-zinc-50'}`}>
            <Mail className="h-5 w-5 text-zinc-400 shrink-0" />
            <input
              value={email || (user?.email ?? '')}
              onChange={(e) => setEmail(e.target.value)}
              disabled={true}
              readOnly={true}
              placeholder="Your email"
              className="w-full bg-transparent text-zinc-500 outline-none cursor-not-allowed"
            />
          </div>
        </div>

      </div>

      {/* ------------------------------------------------ */}
      {/* Bio */}
      {/* ------------------------------------------------ */}

      <div className="mt-8">

        <label className="mb-2 block text-sm font-semibold text-zinc-700">
          Bio
        </label>

        <div className="rounded-2xl border border-zinc-200 transition focus-within:border-primary-main focus-within:ring-4 focus-within:ring-primary-main/10">

          <div className="flex items-start gap-3 p-4">

            <FileText className="mt-1 h-5 w-5 text-zinc-400" />

            <textarea
              rows={5}
              value={bio}
              onChange={(e) => setBio(e.target.value)}
              placeholder="Tell everyone about yourself..."
              className="w-full resize-none bg-transparent outline-none"
            />

          </div>

        </div>

      </div>

      {/* ------------------------------------------------ */}
      {/* Professional Links */}
      {/* ------------------------------------------------ */}

      <div className="mt-10">

        <div className="mb-5">

          <h3 className="text-lg font-bold text-zinc-900">
            Professional Links
          </h3>

          <p className="mt-1 text-sm text-zinc-500">
            Showcase your developer profiles.
          </p>

        </div>

        <div className="grid gap-5">
          <SocialInput
            label="GitHub"
            icon="github"
            value={github}
            placeholder="https://github.com/username"
            onChange={setGithub}
            disabled={isGitHubUser}
            disabledNote={isGitHubUser ? 'Managed by GitHub OAuth' : undefined}
          />

          <SocialInput
            label="LinkedIn"
            icon="linkedin"
            value={linkedin}
            placeholder="https://linkedin.com/in/username"
            onChange={setLinkedin}
          />

          <SocialInput
            label="Portfolio"
            icon="htmx"
            value={website}
            placeholder="https://yourwebsite.com"
            onChange={setWebsite}
          />
        </div>

      </div>

      {message && (
        <p className="mt-6 text-sm text-zinc-600 font-medium bg-zinc-50 p-4 rounded-2xl border border-zinc-200">
          {message}
        </p>
      )}

      {/* Security Verification Code Modal */}
      {showOtpModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4">
          <div className="w-full max-w-md rounded-3xl bg-white p-8 shadow-2xl border border-zinc-100 animate-in fade-in zoom-in duration-200">
            <h3 className="text-xl font-bold text-zinc-900">Security Verification</h3>
            <p className="mt-2 text-sm text-zinc-600">
              We sent a 6-digit one-time passcode to <strong>{user?.email}</strong>. Enter it below to confirm your settings update.
            </p>

            <div className="mt-6">
              <input
                type="text"
                maxLength={6}
                value={otpCode}
                onChange={(e) => setOtpCode(e.target.value.replace(/[^0-9]/g, ''))}
                placeholder="Enter 6-digit code"
                className="w-full tracking-widest text-center text-2xl font-mono py-3 rounded-2xl border border-zinc-300 focus:border-primary-main focus:ring-4 focus:ring-primary-main/10 outline-none"
              />
            </div>

            <div className="mt-6 flex items-center gap-3">
              <button
                type="button"
                onClick={() => setShowOtpModal(false)}
                className="flex-1 rounded-2xl border border-zinc-200 py-3 font-semibold text-zinc-700 hover:bg-zinc-50"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => executeSave(otpCode)}
                disabled={otpCode.length !== 6 || saving}
                className="flex-1 rounded-2xl bg-primary-main py-3 font-semibold text-white shadow-lg shadow-primary-main/20 transition hover:bg-primary-main/90 disabled:opacity-50"
              >
                {saving ? 'Verifying...' : 'Confirm'}
              </button>
            </div>
          </div>
        </div>
      )}

    </SettingCard>
  );
}