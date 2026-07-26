'use client';

import { useState } from 'react';

import { Save, User, Mail, FileText } from 'lucide-react';

import { SettingCard } from './SettingCard';
import { SocialInput } from './SocialInput';

export function ProfilePanel() {
  const [fullName, setFullName] = useState('Muhammad Shaheer');
  const [email] = useState('shaheer@example.com');
  const [bio, setBio] = useState(
    'Software Engineering student passionate about Linux, DevOps and building production-ready systems.'
  );

  const [github, setGithub] = useState('');
  const [linkedin, setLinkedin] = useState('');
  const [website, setWebsite] = useState('');

  return (
    <SettingCard
      title="Profile Information"
      description="Manage your public profile and professional links."
      action={
        <button className="inline-flex items-center gap-2 rounded-2xl bg-primary-main px-5 py-3 font-semibold text-white shadow-lg shadow-primary-main/20 transition hover:-translate-y-1 hover:shadow-xl hover:shadow-primary-main/30">
          <Save className="h-4 w-4" />
          Save Changes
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

          <label className="mb-2 block text-sm font-semibold text-zinc-700">
            Email
          </label>

          <div className="flex items-center gap-3 rounded-2xl border border-zinc-200 bg-zinc-50 px-4 py-3">

            <Mail className="h-5 w-5 text-zinc-400" />

            <input
              value={email}
              disabled
              className="w-full bg-transparent text-zinc-500 outline-none"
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
            icon="html"
            value={website}
            placeholder="https://yourwebsite.com"
            onChange={setWebsite}
          />

        </div>

      </div>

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