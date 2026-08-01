'use client';

import { useEffect, useState } from 'react';

import { Bell, Save } from 'lucide-react';

import { fetchNotificationPreferences, updateNotificationPreferences } from '@/lib/api';

import { SettingCard } from './SettingCard';
import { SettingSwitch } from './SettingSwitch';

export function NotificationsPanel() {
  const [weeklySummary, setWeeklySummary] = useState(true);
  const [achievementEmails, setAchievementEmails] = useState(true);
  const [newCourses, setNewCourses] = useState(true);
  const [productUpdates, setProductUpdates] = useState(false);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState('');

  useEffect(() => {
    fetchNotificationPreferences()
      .then((preferences) => {
        setWeeklySummary(preferences.weekly_summary);
        setAchievementEmails(preferences.achievement_emails);
        setNewCourses(preferences.new_courses);
        setProductUpdates(preferences.product_updates);
      })
      .catch(() => {
        setMessage('Using default notification settings.');
      });
  }, []);

  async function handleSave() {
    setSaving(true);
    setMessage('');

    try {
      await updateNotificationPreferences({
        weekly_summary: weeklySummary,
        achievement_emails: achievementEmails,
        new_courses: newCourses,
        product_updates: productUpdates,
      });

      setMessage('Notification preferences saved.');
    } catch {
      setMessage('Failed to save notification preferences.');
    } finally {
      setSaving(false);
    }
  }

  return (
    <SettingCard
      title="Notifications"
      description="Choose which email notifications you'd like to receive from LearnOps."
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

      <div className="mb-8 flex items-center gap-4 rounded-3xl border border-primary-main/10 bg-gradient-to-r from-primary-main/5 to-violet-100/30 p-6">

        <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-primary-main/10">

          <Bell className="h-7 w-7 text-primary-main" />

        </div>

        <div>

          <h3 className="font-bold text-zinc-900">
            Email Preferences
          </h3>

          <p className="mt-1 text-sm text-zinc-600">
            Stay updated with your learning journey without filling up your inbox.
          </p>

        </div>

      </div>

      <div className="space-y-5">

        <SettingSwitch
          title="Weekly Learning Summary"
          description="Receive a weekly report of your learning progress."
          checked={weeklySummary}
          onCheckedChange={setWeeklySummary}
        />

        <SettingSwitch
          title="Achievement Notifications"
          description="Get notified whenever you unlock a new achievement."
          checked={achievementEmails}
          onCheckedChange={setAchievementEmails}
        />

        <SettingSwitch
          title="New Courses"
          description="Receive emails when new DevOps courses are published."
          checked={newCourses}
          onCheckedChange={setNewCourses}
        />

        <SettingSwitch
          title="Product Updates"
          description="Announcements, improvements and important LearnOps updates."
          checked={productUpdates}
          onCheckedChange={setProductUpdates}
        />

      </div>

      {message && (
        <p className="mt-6 text-sm text-zinc-500">
          {message}
        </p>
      )}

      {/*
      =====================================================

      TODO (Backend)

      GET /notification-settings

      {
        weeklySummary,
        achievementEmails,
        newCourses,
        productUpdates
      }

      PATCH /notification-settings

      =====================================================
      */}

    </SettingCard>
  );
}