-- LearnOps Database Schema
-- PostgreSQL 16

-- Enable UUID generation
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- ─── Users ────────────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS users (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  email           VARCHAR(255) UNIQUE,
  password_hash   VARCHAR(255),
  github_id       VARCHAR(64) UNIQUE,
  github_username VARCHAR(64),
  github_avatar   TEXT,
  avatar_url      TEXT,
  display_name    VARCHAR(128),
  bio             TEXT,
  linkedin_url    TEXT,
  website_url     TEXT,
  created_at      TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at      TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Runtime migration: add avatar_url column if it doesn't exist (for existing DBs)
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'users' AND column_name = 'avatar_url'
  ) THEN
    ALTER TABLE users ADD COLUMN avatar_url TEXT;
  END IF;
END $$;

CREATE INDEX IF NOT EXISTS idx_users_github_id ON users (github_id);
CREATE INDEX IF NOT EXISTS idx_users_email ON users (email);

-- ─── Notification Preferences ───────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS notification_preferences (
  user_id            UUID PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
  weekly_summary     BOOLEAN NOT NULL DEFAULT TRUE,
  achievement_emails BOOLEAN NOT NULL DEFAULT TRUE,
  new_courses        BOOLEAN NOT NULL DEFAULT TRUE,
  product_updates    BOOLEAN NOT NULL DEFAULT FALSE,
  created_at         TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at         TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_notification_preferences_user ON notification_preferences (user_id);

-- ─── Lessons ─────────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS lessons (
  id                        UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  slug                      VARCHAR(128) UNIQUE NOT NULL,
  title                     VARCHAR(256) NOT NULL,
  topic                     VARCHAR(128),
  difficulty                VARCHAR(32) DEFAULT 'Beginner',
  estimated_time_minutes    INT DEFAULT 60,
  description               TEXT,
  created_at                TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- ─── Lesson Prerequisites ─────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS lesson_prerequisites (
  lesson_id               UUID NOT NULL REFERENCES lessons(id) ON DELETE CASCADE,
  prerequisite_lesson_id  UUID NOT NULL REFERENCES lessons(id) ON DELETE CASCADE,
  PRIMARY KEY (lesson_id, prerequisite_lesson_id)
);

-- ─── Lesson Progress ──────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS lesson_progress (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id       UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  lesson_id     UUID NOT NULL REFERENCES lessons(id) ON DELETE CASCADE,
  status        VARCHAR(32) NOT NULL DEFAULT 'not_started'
                  CHECK (status IN ('not_started', 'in_progress', 'completed')),
  score         INT DEFAULT 0 CHECK (score >= 0 AND score <= 100),
  quiz_passed   BOOLEAN NOT NULL DEFAULT FALSE,
  started_at    TIMESTAMP WITH TIME ZONE,
  completed_at  TIMESTAMP WITH TIME ZONE,
  UNIQUE (user_id, lesson_id)
);

CREATE INDEX IF NOT EXISTS idx_lesson_progress_user ON lesson_progress (user_id);
CREATE INDEX IF NOT EXISTS idx_lesson_progress_lesson ON lesson_progress (lesson_id);

-- ─── Lab Sessions ─────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS lab_sessions (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id       UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  lesson_id     UUID NOT NULL REFERENCES lessons(id) ON DELETE CASCADE,
  container_id  VARCHAR(128),
  status        VARCHAR(32) NOT NULL DEFAULT 'starting'
                  CHECK (status IN ('starting', 'running', 'stopped', 'error')),
  started_at    TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  ended_at      TIMESTAMP WITH TIME ZONE
);

CREATE INDEX IF NOT EXISTS idx_lab_sessions_user ON lab_sessions (user_id);
CREATE INDEX IF NOT EXISTS idx_lab_sessions_status ON lab_sessions (status);

-- ─── Lab Submissions ─────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS lab_submissions (
  id                  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id             UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  lesson_id           UUID NOT NULL REFERENCES lessons(id) ON DELETE CASCADE,
  submitted_at        TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  status              VARCHAR(32) NOT NULL CHECK (status IN ('passed', 'failed')),
  score               INT DEFAULT 0,
  mode                VARCHAR(32) NOT NULL DEFAULT 'standard'
                        CHECK (mode IN ('standard', 'challenge')),
  validation_output   TEXT,
  github_commit_url   VARCHAR(512)
);

-- Runtime migration: add mode column if it doesn't exist (for existing DBs)
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'lab_submissions' AND column_name = 'mode'
  ) THEN
    ALTER TABLE lab_submissions
      ADD COLUMN mode VARCHAR(32) NOT NULL DEFAULT 'standard'
        CHECK (mode IN ('standard', 'challenge'));
  END IF;
END $$;

CREATE INDEX IF NOT EXISTS idx_lab_submissions_user ON lab_submissions (user_id);
CREATE INDEX IF NOT EXISTS idx_lab_submissions_lesson ON lab_submissions (lesson_id);

-- ─── Updated-at trigger ───────────────────────────────────────────────────────
CREATE OR REPLACE FUNCTION update_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER users_updated_at
  BEFORE UPDATE ON users
  FOR EACH ROW EXECUTE FUNCTION update_updated_at();

CREATE TRIGGER notification_preferences_updated_at
  BEFORE UPDATE ON notification_preferences
  FOR EACH ROW EXECUTE FUNCTION update_updated_at();
