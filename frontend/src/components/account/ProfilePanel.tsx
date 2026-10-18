'use client';

import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { useSearchParams } from 'next/navigation';
import { AnimatePresence, motion } from 'framer-motion';
import {
  Camera,
  Save,
  User,
  Mail,
  FileText,
  X,
  AlertCircle,
  Trash2,
  CheckCircle2,
  ExternalLink,
  Unlink,
} from 'lucide-react';

function GitHubIcon({ className = 'h-5 w-5' }: { className?: string }) {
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

import { useAuth } from '@/contexts/auth-context';
import {
  checkAvailability,
  deleteAvatar,
  getGitHubConnectUrl,
  sendVerificationCode,
  unlinkGitHub,
  updateProfile,
} from '@/lib/api';
import { UserAvatar } from '@/components/UserAvatar';
import { AvatarEditor } from './AvatarEditor';

import { SettingCard } from './SettingCard';
import { SocialInput } from './SocialInput';

export function ProfilePanel() {
  const searchParams = useSearchParams();
  const { user, refreshUser } = useAuth();

  const [fullName, setFullName] = useState(user?.display_name || '');
  const [email, setEmail] = useState(user?.email || '');
  const [bio, setBio] = useState(user?.bio || '');
  const [linkedin, setLinkedin] = useState(user?.linkedin_url || '');
  const [website, setWebsite] = useState(user?.website_url || '');
  const [saving, setSaving] = useState(false);
  const [unlinking, setUnlinking] = useState(false);
  const [message, setMessage] = useState('');
  const [errorMessage, setErrorMessage] = useState('');

  const [emailTaken, setEmailTaken] = useState(false);

  // Avatar editor state
  const [showEditor, setShowEditor] = useState(false);
  const [removingAvatar, setRemovingAvatar] = useState(false);

  // Sync form fields if the user object changes (e.g., after refreshUser())
  const [prevUser, setPrevUser] = useState(user);
  if (user !== prevUser) {
    setPrevUser(user);
    if (user) {
      setFullName(user.display_name || '');
      setEmail(user.email || '');
      setBio(user.bio || '');
      setLinkedin(user.linkedin_url || '');
      setWebsite(user.website_url || '');
    }
  }

  // Handle URL parameters for OAuth status/errors
  const statusParam = searchParams.get('status');
  const errorParam = searchParams.get('error');

  const oauthMessage =
    statusParam === 'github_linked' ? 'GitHub account linked successfully!' : '';
  const oauthErrorMessage =
    errorParam === 'github_already_linked'
      ? 'This GitHub account is already linked to another LearnOps user.'
      : '';

  const displayMessage = message || oauthMessage;
  const displayErrorMessage = errorMessage || oauthErrorMessage;

  // Debounced real-time DB check for email availability
  useEffect(() => {
    const timer = setTimeout(async () => {
      try {
        const res = await checkAvailability({
          email: email !== user?.email ? email : undefined,
        });
        setEmailTaken(res.emailTaken);
      } catch {
        /* ignore */
      }
    }, 400);

    return () => clearTimeout(timer);
  }, [email, user?.email]);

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

  async function handleInitiateSave() {
    setMessage('');
    setErrorMessage('');
    if (emailTaken) return;

    // Verify a new address before saving it; existing accounts verify their saved address.
    if (user?.email || email.trim()) {
      setOtpSending(true);
      try {
        await sendVerificationCode(user?.email ? undefined : email.trim());
        setOtpCode(['', '', '', '', '', '']);
        setShowOtpModal(true);
        setMessage(user?.email ? 'A 6-digit verification code has been sent to your email.' : `A 6-digit verification code has been sent to ${email.trim()}. Your email will only be saved after verification.`);
        setTimeout(() => otpInputRefs.current[0]?.focus(), 100);
      } catch {
        setErrorMessage('Failed to send verification code to your email.');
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
    setErrorMessage('');

    try {
      await updateProfile({
        displayName: fullName.trim() || undefined,
        email: email.trim() || null,
        bio: bio.trim() || null,
        linkedinUrl: linkedin.trim() || null,
        websiteUrl: website.trim() || null,
        verificationCode: codeToVerify || undefined,
      });

      await refreshUser();
      setMessage('Profile updated successfully.');
      setShowOtpModal(false);
      setOtpCode(['', '', '', '', '', '']);
    } catch (err: unknown) {
      const errorMsg =
        (err as { response?: { data?: { message?: string } } })?.response?.data?.message ||
        'Failed to save profile settings.';
      setErrorMessage(errorMsg);
    } finally {
      setSaving(false);
    }
  }

  async function handleConnectGitHub() {
    setErrorMessage('');
    try {
      window.location.href = await getGitHubConnectUrl();
    } catch (err: unknown) {
      setErrorMessage(
        (err as { response?: { data?: { error?: string } } })?.response?.data?.error ||
        'Could not connect GitHub. Please sign in again and retry.'
      );
    }
  }

  async function handleUnlinkGitHub() {
    setUnlinking(true);
    setMessage('');
    setErrorMessage('');

    try {
      await unlinkGitHub();
      await refreshUser();
      setMessage('GitHub account disconnected successfully.');
    } catch (err: unknown) {
      const errorMsg =
        (err as { response?: { data?: { message?: string } } })?.response?.data?.message ||
        'Failed to disconnect GitHub account.';
      setErrorMessage(errorMsg);
    } finally {
      setUnlinking(false);
    }
  }

  // Account type checks
  const isGitHubUser = Boolean(user?.github_id);
  const isGitHubConnected = Boolean(user?.github_username);
  const fullOtpString = otpCode.join('');
  const isSaveDisabled = saving || otpSending || emailTaken;

  async function handleRemoveAvatar() {
    if (!user?.avatar_url) return;
    setRemovingAvatar(true);
    try {
      await deleteAvatar();
      await refreshUser();
    } catch {
      setErrorMessage('Failed to remove avatar.');
    } finally {
      setRemovingAvatar(false);
    }
  }

  return (
    <>
      {/* Avatar Editor Modal */}
      <AvatarEditor
        show={showEditor}
        currentAvatarUrl={user?.avatar_url}
        onClose={() => setShowEditor(false)}
        onSaved={refreshUser}
      />

      <SettingCard
        title="Profile Information"
        description="Manage your public profile, connected accounts, and professional links."
        action={
          <button
            onClick={handleInitiateSave}
            disabled={isSaveDisabled}
            className="inline-flex items-center gap-2 rounded-2xl bg-primary-main px-5 py-3 font-semibold text-white shadow-lg shadow-primary-main/20 transition hover:-translate-y-1 hover:shadow-xl hover:shadow-primary-main/30 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            <Save className="h-4 w-4" />
            {otpSending ? 'Sending Code...' : saving ? 'Saving...' : 'Save Changes'}
          </button>
        }
      >
        {/* ------------------------------------------------ */}
        {/* Avatar Section */}
        {/* ------------------------------------------------ */}

        <div className="mb-8 flex items-center gap-6">
          {/* Clickable avatar with camera overlay */}
          <button
            type="button"
            onClick={() => setShowEditor(true)}
            className="group relative shrink-0 focus:outline-none"
            aria-label="Change profile picture"
          >
            <UserAvatar user={user} size={80} />
            {/* Camera overlay on hover */}
            <div className="absolute inset-0 flex items-center justify-center rounded-full bg-zinc-900/60 opacity-0 transition-opacity group-hover:opacity-100 group-focus:opacity-100">
              <Camera className="h-6 w-6 text-white" />
            </div>
          </button>

          <div>
            <p className="font-semibold text-zinc-900">
              {user?.display_name || user?.github_username || 'Your Name'}
            </p>
            <p className="mt-0.5 text-sm text-zinc-500">Click your photo to change it</p>
            <div className="mt-2 flex items-center gap-3">
              <button
                type="button"
                onClick={() => setShowEditor(true)}
                className="text-sm font-medium text-primary-main hover:underline"
              >
                Upload photo
              </button>
              {user?.avatar_url && (
                <>
                  <span className="text-zinc-300">·</span>
                  <button
                    type="button"
                    onClick={handleRemoveAvatar}
                    disabled={removingAvatar}
                    className="flex items-center gap-1 text-sm font-medium text-red-500 hover:underline disabled:opacity-50"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    {removingAvatar ? 'Removing…' : 'Remove photo'}
                  </button>
                </>
              )}
            </div>
          </div>
        </div>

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
              <span className="text-xs font-semibold text-primary-main bg-primary-main/10 px-3 py-1 rounded-full border border-primary-main/20">
                {isGitHubUser
                  ? user?.email
                    ? 'Account Email (Locked)'
                    : 'Add Email'
                  : 'Account Email (Locked)'}
              </span>
            </div>

            <div
              className={`flex items-center gap-3 rounded-2xl border px-4 py-3 ${
                emailTaken
                  ? 'border-red-300 bg-red-50/40'
                  : isGitHubUser && !user?.email
                    ? 'border-zinc-200 transition focus-within:border-primary-main focus-within:ring-4 focus-within:ring-primary-main/10'
                    : 'border-zinc-200 bg-zinc-50'
              }`}
            >
              <Mail className="h-5 w-5 text-zinc-400 shrink-0" />
              <input
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                disabled={Boolean(user?.email) || otpSending || saving}
                readOnly={Boolean(user?.email)}
                placeholder={isGitHubUser ? 'Add your email address' : 'No email attached'}
                className={`w-full bg-transparent outline-none ${
                  user?.email ? 'text-zinc-500 cursor-not-allowed' : 'text-zinc-800'
                }`}
              />
            </div>
            {emailTaken && (
              <p className="mt-2 text-xs font-medium text-red-600 flex items-center gap-1">
                <AlertCircle className="h-3.5 w-3.5" />
                This email address is already in use by another account.
              </p>
            )}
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
                rows={4}
                value={bio}
                onChange={(e) => setBio(e.target.value)}
                placeholder="Tell everyone about yourself..."
                className="w-full resize-none bg-transparent outline-none"
              />
            </div>
          </div>
        </div>

        {/* ------------------------------------------------ */}
        {/* Connected Accounts & Professional Links */}
        {/* ------------------------------------------------ */}

        <div className="mt-10">
          <div className="mb-5">
            <h3 className="text-lg font-bold text-zinc-900">
              Connected Accounts & Links
            </h3>
            <p className="mt-1 text-sm text-zinc-500">
              Link your authentic GitHub account and showcase your social profiles.
            </p>
          </div>

          <div className="grid gap-5">
            {/* GitHub Connection Card */}
            <div>
              <label className="mb-2 block text-sm font-semibold text-zinc-700">
                GitHub Connection
              </label>
              {isGitHubConnected ? (
                <div className="rounded-2xl border border-zinc-200 bg-zinc-50/50 p-4 transition-all">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div className="flex items-center gap-3">
                      <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-zinc-900 text-white shadow-sm">
                        <GitHubIcon className="h-6 w-6" />
                      </div>
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="font-semibold text-zinc-900">GitHub</span>
                          <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-semibold text-emerald-700 border border-emerald-200">
                            <CheckCircle2 className="h-3 w-3" />
                            Connected
                          </span>
                        </div>
                        <a
                          href={`https://github.com/${user?.github_username}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="mt-0.5 flex items-center gap-1 text-sm text-zinc-500 hover:text-primary-main hover:underline"
                        >
                          @{user?.github_username}
                          <ExternalLink className="h-3 w-3" />
                        </a>
                      </div>
                    </div>

                    {user?.email && (
                      <button
                        type="button"
                        onClick={handleUnlinkGitHub}
                        disabled={unlinking}
                        className="inline-flex items-center gap-2 rounded-xl border border-zinc-200 bg-white px-4 py-2.5 text-sm font-semibold text-zinc-700 shadow-sm transition hover:border-red-200 hover:bg-red-50 hover:text-red-600 disabled:opacity-50"
                      >
                        <Unlink className="h-4 w-4" />
                        {unlinking ? 'Disconnecting...' : 'Disconnect'}
                      </button>
                    )}
                  </div>
                </div>
              ) : (
                <div className="rounded-2xl border border-dashed border-zinc-300 bg-zinc-50/30 p-5 transition-all hover:border-zinc-400">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div className="flex items-center gap-4">
                      <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-zinc-900 text-white shadow-md">
                        <GitHubIcon className="h-6 w-6" />
                      </div>
                      <div>
                        <h4 className="font-semibold text-zinc-900">Connect your GitHub Account</h4>
                        <p className="text-sm text-zinc-500">
                          Authenticate with GitHub to verify your identity and link your account.
                        </p>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={handleConnectGitHub}
                      className="inline-flex shrink-0 items-center justify-center gap-2 rounded-2xl bg-zinc-900 px-5 py-3 text-sm font-semibold text-white shadow-lg transition hover:bg-zinc-800 hover:-translate-y-0.5 active:translate-y-0"
                    >
                      <GitHubIcon className="h-4 w-4" />
                      Connect GitHub
                    </button>
                  </div>
                </div>
              )}
            </div>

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

        {displayMessage && (
          <p className="mt-6 text-sm text-emerald-700 font-semibold bg-emerald-50 p-4 rounded-2xl border border-emerald-200 flex items-center gap-2">
            <CheckCircle2 className="h-4 w-4 shrink-0" />
            {displayMessage}
          </p>
        )}

        {displayErrorMessage && (
          <p className="mt-6 text-sm text-red-700 font-semibold bg-red-50 p-4 rounded-2xl border border-red-200 flex items-center gap-2">
            <AlertCircle className="h-4 w-4 shrink-0" />
            {displayErrorMessage}
          </p>
        )}
      </SettingCard>

      <ProfileOtpModal
        show={showOtpModal}
        errorMessage={errorMessage}
        saving={saving}
        otpCode={otpCode}
        email={email}
        userEmail={user?.email}
        fullOtpString={fullOtpString}
        otpInputRefs={otpInputRefs}
        onClose={() => setShowOtpModal(false)}
        onConfirm={() => executeSave(fullOtpString)}
        onChange={handleOtpChange}
        onKeyDown={handleOtpKeyDown}
        onPaste={handleOtpPaste}
      />
    </>
  );
}

// ─── OTP Modal Portal ──
export function ProfileOtpModal({
  show,
  errorMessage,
  saving,
  otpCode,
  email,
  userEmail,
  fullOtpString,
  otpInputRefs,
  onClose,
  onConfirm,
  onChange,
  onKeyDown,
  onPaste,
}: {
  show: boolean;
  errorMessage?: string;
  saving: boolean;
  otpCode: string[];
  email: string;
  userEmail?: string | null;
  fullOtpString: string;
  otpInputRefs: React.MutableRefObject<(HTMLInputElement | null)[]>;
  onClose: () => void;
  onConfirm: () => void;
  onChange: (i: number, v: string) => void;
  onKeyDown: (i: number, e: React.KeyboardEvent<HTMLInputElement>) => void;
  onPaste: (e: React.ClipboardEvent<HTMLInputElement>) => void;
}) {
  if (typeof document === 'undefined') return null;

  return createPortal(
    <AnimatePresence>
      {show && (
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
            aria-labelledby="otp-modal-title"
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
                <h4 id="otp-modal-title" className="mt-1 text-2xl font-bold text-zinc-900">
                  Confirm Settings Update
                </h4>
              </div>
              <button
                type="button"
                onClick={onClose}
                className="rounded-full border border-zinc-200 p-2 text-zinc-500 transition-colors hover:border-zinc-300 hover:text-zinc-900"
                aria-label="Close modal"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="px-6 py-6">
              <p className="text-sm leading-7 text-zinc-700">
                We sent a 6-digit security passcode to{' '}
                <strong>{userEmail || email}</strong>. Enter the passcode below to authorize your changes.
              </p>
              {errorMessage && <p role="alert" className="mt-4 text-sm text-red-700">{errorMessage}</p>}
              <div className="mt-8 grid grid-cols-6 gap-2 sm:gap-3">
                {[0, 1, 2, 3, 4, 5].map((index) => (
                  <input
                    key={index}
                    ref={(el) => { otpInputRefs.current[index] = el; }}
                    type="text"
                    inputMode="numeric"
                    maxLength={1}
                    value={otpCode[index] || ''}
                    onChange={(e) => onChange(index, e.target.value)}
                    onKeyDown={(e) => onKeyDown(index, e)}
                    onPaste={onPaste}
                    className="h-12 sm:h-14 w-full rounded-2xl border-2 border-zinc-200 bg-zinc-50/50 text-center font-mono text-xl sm:text-2xl font-bold text-zinc-900 shadow-sm transition-all focus:border-primary-main focus:bg-white focus:outline-none focus:ring-4 focus:ring-primary-main/10"
                  />
                ))}
              </div>
              <div className="mt-8 flex items-center justify-end gap-3">
                <button
                  type="button"
                  onClick={onClose}
                  className="rounded-2xl border border-zinc-200 px-5 py-3 font-semibold text-zinc-700 transition hover:bg-zinc-50"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={onConfirm}
                  disabled={fullOtpString.length !== 6 || saving}
                  className="inline-flex items-center gap-2 rounded-2xl bg-primary-main px-6 py-3 font-semibold text-white shadow-lg shadow-primary-main/20 transition hover:-translate-y-0.5 hover:shadow-xl hover:shadow-primary-main/30 disabled:opacity-50"
                >
                  {saving ? 'Verifying...' : 'Confirm Update'}
                </button>
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>,
    document.body
  );
}