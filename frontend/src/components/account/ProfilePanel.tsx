'use client';

import { useState } from 'react';

import { Save, User, Mail, FileText } from 'lucide-react';

import { useAuth } from '@/contexts/auth-context';
import { updateProfile } from '@/lib/api';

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

  async function handleSave() {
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
      });

      await refreshUser();
      setMessage('Profile updated.');
    } catch {
      setMessage('Failed to save profile.');
    } finally {
      setSaving(false);
    }
  }

  return (
    <SettingCard
      title="Profile Information"
      description="Manage your public profile and professional links."
      action={
        <button
          onClick={handleSave}
          disabled={saving}
          className="inline-flex items-center gap-2 rounded-2xl bg-primary-main px-5 py-3 font-semibold text-white shadow-lg shadow-primary-main/20 transition hover:-translate-y-1 hover:shadow-xl hover:shadow-primary-main/30 disabled:opacity-60"
        >
          <Save className="h-4 w-4" />
          {saving ? 'Saving...' : 'Save Changes'}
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
            <span className="text-xs font-medium text-amber-600 bg-amber-50 px-2.5 py-0.5 rounded-full border border-amber-200">
              🔒 Locked
            </span>
          </div>

          <div className="flex items-center gap-3 rounded-2xl border border-zinc-200 bg-zinc-50 px-4 py-3">
            <Mail className="h-5 w-5 text-zinc-400 shrink-0" />
            <input
              value={email || (user?.email ?? '')}
              disabled
              readOnly
              placeholder="No email attached"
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
            disabled={Boolean(user?.github_id)}
            disabledNote={user?.github_id ? 'Managed by GitHub OAuth' : undefined}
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
        <p className="mt-6 text-sm text-zinc-500">
          {message}
        </p>
      )}

      {/* ------------------------------------------------ */}
      {/* TODO */}
      {/* ------------------------------------------------ */}

      {/*
        TODO (Backend)

        GET /me

        Returns:
        {
          avatar,
          fullName,
          email,
          bio,
          github,
          linkedin,
          website
        }

        PATCH /me

        Update:
        - fullName
        - bio
        - github
        - linkedin
        - website

        Avatar upload will be implemented separately.
      */}

    </SettingCard>
  );
}