import { Pool } from 'pg';
import { logger } from '../config/logger';

export const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl:
    process.env.DATABASE_URL?.includes('localhost') || process.env.NODE_ENV === 'development'
      ? undefined
      : { rejectUnauthorized: false },
  max: 20,
  idleTimeoutMillis: 30000,
  connectionTimeoutMillis: 5000,
});

pool.on('error', (err) => {
  logger.error(err, 'Unexpected PostgreSQL pool error');
});

export async function connectDB(): Promise<void> {
  const client = await pool.connect();
  try {
    await client.query('SELECT 1');
    await migrateSchema();
    logger.info('✅ PostgreSQL connected');
  } finally {
    client.release();
  }
}

async function migrateSchema(): Promise<void> {
  await pool.query(`
    ALTER TABLE lesson_progress ADD COLUMN IF NOT EXISTS quiz_passed BOOLEAN NOT NULL DEFAULT FALSE;

    -- Preserve the existing Shell lesson ID and learner progress.
    UPDATE lessons SET title = 'Bash & Your First Script',
      estimated_time_minutes = 60,
      description = 'Create and run Bash scripts, choose an interpreter with a shebang, manage executable permissions, check syntax, and inspect exit status.'
    WHERE slug = 'lesson-1-bash-basics';

    -- Keep existing installations aligned with the revised first lesson.
    -- Preserve its ID and slug so learner progress and prerequisites stay linked.
    UPDATE lessons
    SET title = 'Linux Basics & Filesystem',
        estimated_time_minutes = 45,
        description = 'Explore Linux distributions, command help, directory structure, navigation, absolute and relative paths, and hidden files.'
    WHERE slug = 'lesson-1-linux-basics'
      AND (title, estimated_time_minutes, description) IS DISTINCT FROM (
        'Linux Basics & Filesystem', 45,
        'Explore Linux distributions, command help, directory structure, navigation, absolute and relative paths, and hidden files.'
      );

    -- Reorder published Linux lessons without changing IDs referenced by learner progress.
    UPDATE lessons SET slug = 'lesson-4-linux-permissions' WHERE slug = 'lesson-2-linux-permissions';
    UPDATE lessons SET slug = 'lesson-6-users-groups' WHERE slug = 'lesson-3-users-groups';
    UPDATE lessons SET title = 'Users, Groups & Sudo', estimated_time_minutes = 80,
      description = 'Manage users and groups, primary and supplementary membership, password aging and expiration, service accounts, and restricted sudo access.'
    WHERE slug = 'lesson-6-users-groups'
      AND (title, estimated_time_minutes, description) IS DISTINCT FROM
      ('Users, Groups & Sudo', 80, 'Manage users and groups, primary and supplementary membership, password aging and expiration, service accounts, and restricted sudo access.');
    INSERT INTO lessons (id, slug, title, topic, difficulty, estimated_time_minutes, description)
    VALUES ('55555555-5555-5555-5555-555555555555', 'lesson-2-files-directories-links',
            'Files, Directories & Links', 'Linux Fundamentals', 'Beginner', 60,
            'Create and organize files, inspect types and timestamps, and understand inodes, hard links, and symbolic links.')
    ON CONFLICT (slug) DO NOTHING;
    INSERT INTO lessons (id, slug, title, topic, difficulty, estimated_time_minutes, description)
    VALUES ('66666666-6666-6666-6666-666666666666', 'lesson-3-reading-editing-finding', 'Reading, Editing & Finding Files',
            'Linux Fundamentals', 'Beginner', 60, 'Read and edit text, search filenames and contents, compare file versions, and save command output safely.')
    ON CONFLICT (slug) DO NOTHING;
    -- Replace earlier published prerequisites for Permissions with Reading.

    DELETE FROM lesson_prerequisites
    WHERE lesson_id = (SELECT id FROM lessons WHERE slug = 'lesson-4-linux-permissions')
      AND prerequisite_lesson_id IN (SELECT id FROM lessons WHERE slug IN ('lesson-1-linux-basics', 'lesson-2-files-directories-links'));
    INSERT INTO lesson_prerequisites (lesson_id, prerequisite_lesson_id)
    SELECT child.id, parent.id FROM lessons child JOIN lessons parent ON
      (child.slug = 'lesson-2-files-directories-links' AND parent.slug = 'lesson-1-linux-basics') OR
      (child.slug = 'lesson-3-reading-editing-finding' AND parent.slug = 'lesson-2-files-directories-links') OR
      (child.slug = 'lesson-4-linux-permissions' AND parent.slug = 'lesson-3-reading-editing-finding')
    ON CONFLICT DO NOTHING;

    UPDATE lessons SET title = 'Permissions & Ownership', estimated_time_minutes = 60,
      description = 'Understand file and directory permissions, numeric and symbolic chmod, ownership, recursive changes, and umask defaults.'
    WHERE slug = 'lesson-4-linux-permissions'
      AND (title, estimated_time_minutes, description) IS DISTINCT FROM
      ('Permissions & Ownership', 60, 'Understand file and directory permissions, numeric and symbolic chmod, ownership, recursive changes, and umask defaults.');

    INSERT INTO lessons (id, slug, title, topic, difficulty, estimated_time_minutes, description)
    VALUES ('77777777-7777-7777-7777-777777777777', 'lesson-5-advanced-permissions', 'Advanced Permissions',
            'Linux Fundamentals', 'Beginner', 65, 'Manage ACLs, effective masks, default access, special permission bits, and file attributes.')
    ON CONFLICT (slug) DO NOTHING;
    DELETE FROM lesson_prerequisites WHERE lesson_id = (SELECT id FROM lessons WHERE slug = 'lesson-6-users-groups')
      AND prerequisite_lesson_id = (SELECT id FROM lessons WHERE slug = 'lesson-4-linux-permissions');
    INSERT INTO lesson_prerequisites (lesson_id, prerequisite_lesson_id)
    SELECT child.id, parent.id FROM lessons child JOIN lessons parent ON
      (child.slug = 'lesson-5-advanced-permissions' AND parent.slug = 'lesson-4-linux-permissions') OR
      (child.slug = 'lesson-6-users-groups' AND parent.slug = 'lesson-5-advanced-permissions')
    ON CONFLICT DO NOTHING;

    INSERT INTO lessons (id, slug, title, topic, difficulty, estimated_time_minutes, description)
    VALUES ('88888888-8888-8888-8888-888888888888', 'lesson-7-package-management', 'Package Management', 'Linux Fundamentals', 'Beginner', 70, 'Use APT and DNF/YUM, inspect packages and repositories, verify signing keys, manage installations and upgrades, and troubleshoot dependencies.')
    ON CONFLICT (slug) DO NOTHING;
    INSERT INTO lesson_prerequisites (lesson_id, prerequisite_lesson_id)
    SELECT child.id, parent.id FROM lessons child JOIN lessons parent ON
      child.slug = 'lesson-7-package-management' AND parent.slug = 'lesson-6-users-groups'
    ON CONFLICT DO NOTHING;

    INSERT INTO lessons (id, slug, title, topic, difficulty, estimated_time_minutes, description)
    VALUES ('99999999-9999-9999-9999-999999999999', 'lesson-8-processes-terminal-sessions', 'Processes & Terminal Sessions', 'Linux Fundamentals', 'Beginner', 75, 'Inspect process hierarchy and states, control signals and shell jobs, adjust niceness, and preserve terminal work with nohup and tmux.')
    ON CONFLICT (slug) DO NOTHING;
    INSERT INTO lesson_prerequisites (lesson_id, prerequisite_lesson_id)
    SELECT child.id, parent.id FROM lessons child JOIN lessons parent ON
      child.slug = 'lesson-8-processes-terminal-sessions' AND parent.slug = 'lesson-7-package-management'
    ON CONFLICT DO NOTHING;

    INSERT INTO lessons (id, slug, title, topic, difficulty, estimated_time_minutes, description)
    VALUES ('a9999999-9999-4999-8999-999999999999', 'lesson-9-boot-process-systemd', 'Boot Process & Systemd', 'Linux Fundamentals', 'Beginner', 85, 'Trace the Linux boot process, understand systemd units and targets, manage service enablement and masking, create drop-in overrides, and troubleshoot startup failures.')
    ON CONFLICT (slug) DO NOTHING;
    INSERT INTO lesson_prerequisites (lesson_id, prerequisite_lesson_id)
    SELECT child.id, parent.id FROM lessons child JOIN lessons parent ON
      child.slug = 'lesson-9-boot-process-systemd' AND parent.slug = 'lesson-8-processes-terminal-sessions'
    ON CONFLICT DO NOTHING;

    INSERT INTO lessons (id, slug, title, topic, difficulty, estimated_time_minutes, description)
    VALUES ('b1010101-1010-4010-8010-101010101010', 'lesson-10-logs-log-rotation', 'Logs & Log Rotation', 'Linux Fundamentals', 'Beginner', 85, 'Inspect text and compressed logs, query the systemd journal by unit and time, understand log retention, and configure and verify real log rotation.')
    ON CONFLICT (slug) DO NOTHING;
    INSERT INTO lesson_prerequisites (lesson_id, prerequisite_lesson_id)
    SELECT child.id, parent.id FROM lessons child JOIN lessons parent ON
      child.slug = 'lesson-10-logs-log-rotation' AND parent.slug = 'lesson-9-boot-process-systemd'
    ON CONFLICT DO NOTHING;

    INSERT INTO lessons (id, slug, title, topic, difficulty, estimated_time_minutes, description)
    VALUES ('c2020202-2020-4020-8020-202020202020', 'lesson-2-variables-quoting-expansion', 'Variables, Quoting & Expansion', 'Shell Scripting', 'Beginner', 75,
            'Use Bash variables, quoting, exported environment values, defaults, and command substitution while preserving spaces and literal characters.')
    ON CONFLICT (slug) DO NOTHING;
    INSERT INTO lesson_prerequisites (lesson_id, prerequisite_lesson_id)
    SELECT child.id, parent.id FROM lessons child JOIN lessons parent ON
      child.slug = 'lesson-2-variables-quoting-expansion' AND parent.slug = 'lesson-1-bash-basics'
    ON CONFLICT DO NOTHING;

    INSERT INTO lessons (id, slug, title, topic, difficulty, estimated_time_minutes, description)
    VALUES ('d3030303-3030-4030-8030-303030303030', 'lesson-3-input-output-arguments', 'Input, Output & Script Arguments', 'Shell Scripting', 'Beginner', 75,
            'Receive and forward script arguments, read lines safely, separate output and diagnostics, and use basic file redirection.')
    ON CONFLICT (slug) DO NOTHING;
    INSERT INTO lesson_prerequisites (lesson_id, prerequisite_lesson_id)
    SELECT child.id, parent.id FROM lessons child JOIN lessons parent ON
      child.slug = 'lesson-3-input-output-arguments' AND parent.slug = 'lesson-2-variables-quoting-expansion'
    ON CONFLICT DO NOTHING;

    INSERT INTO lessons (id, slug, title, topic, difficulty, estimated_time_minutes, description)
    VALUES ('e4040404-4040-4040-8040-404040404040', 'lesson-4-conditions-decisions', 'Conditions & Decision Making', 'Shell Scripting', 'Beginner', 80,
            'Make decisions with command status, string and numeric comparisons, file tests, logical operators, and case patterns.')
    ON CONFLICT (slug) DO NOTHING;
    INSERT INTO lesson_prerequisites (lesson_id, prerequisite_lesson_id)
    SELECT child.id, parent.id FROM lessons child JOIN lessons parent ON
      child.slug = 'lesson-4-conditions-decisions' AND parent.slug = 'lesson-3-input-output-arguments'
    ON CONFLICT DO NOTHING;

    INSERT INTO lessons (id, slug, title, topic, difficulty, estimated_time_minutes, description)
    VALUES ('f5050505-5050-4050-8050-505050505050', 'lesson-5-arithmetic-loops', 'Arithmetic & Loops', 'Shell Scripting', 'Beginner', 90,
            'Calculate with bounded integers, iterate over arguments and text records, control loops, and implement finite retries.')
    ON CONFLICT (slug) DO NOTHING;
    INSERT INTO lesson_prerequisites (lesson_id, prerequisite_lesson_id)
    SELECT child.id, parent.id FROM lessons child JOIN lessons parent ON
      child.slug = 'lesson-5-arithmetic-loops' AND parent.slug = 'lesson-4-conditions-decisions'
    ON CONFLICT DO NOTHING;

    INSERT INTO lessons (id, slug, title, topic, difficulty, estimated_time_minutes, description)
    VALUES ('a6060606-6060-4060-8060-606060606060', 'lesson-6-functions-organization', 'Functions & Script Organization', 'Shell Scripting', 'Beginner', 90,
            'Build reusable Bash functions, manage local state and return status, source libraries safely, and organize a main entry point.')
    ON CONFLICT (slug) DO NOTHING;
    INSERT INTO lesson_prerequisites (lesson_id, prerequisite_lesson_id)
    SELECT child.id, parent.id FROM lessons child JOIN lessons parent ON
      child.slug = 'lesson-6-functions-organization' AND parent.slug = 'lesson-5-arithmetic-loops'
    ON CONFLICT DO NOTHING;

    INSERT INTO lessons (id, slug, title, topic, difficulty, estimated_time_minutes, description)
    VALUES ('b7070707-7070-4070-8070-707070707070', 'lesson-7-strings-arrays-patterns', 'Strings, Arrays & Pattern Matching', 'Shell Scripting', 'Beginner', 90,
            'Transform strings, preserve values in indexed and associative arrays, distinguish patterns from regexes, and extract structured text.')
    ON CONFLICT (slug) DO NOTHING;
    INSERT INTO lesson_prerequisites (lesson_id, prerequisite_lesson_id)
    SELECT child.id, parent.id FROM lessons child JOIN lessons parent ON
      child.slug = 'lesson-7-strings-arrays-patterns' AND parent.slug = 'lesson-6-functions-organization'
    ON CONFLICT DO NOTHING;

    INSERT INTO lessons (id, slug, title, topic, difficulty, estimated_time_minutes, description)
    VALUES ('c8080808-8080-4080-8080-808080808080', 'lesson-8-pipes-redirection-data-flow', 'Pipes, Redirection & Data Flow', 'Shell Scripting', 'Beginner', 90,
            'Route standard streams, build pipelines, preserve failure status and loop state, and use here-documents, process substitution, and tee.')
    ON CONFLICT (slug) DO NOTHING;
    INSERT INTO lesson_prerequisites (lesson_id, prerequisite_lesson_id)
    SELECT child.id, parent.id FROM lessons child JOIN lessons parent ON
      child.slug = 'lesson-8-pipes-redirection-data-flow' AND parent.slug = 'lesson-7-strings-arrays-patterns'
    ON CONFLICT DO NOTHING;

    INSERT INTO lessons (id, slug, title, topic, difficulty, estimated_time_minutes, description)
    VALUES ('d9090909-9090-4090-8090-909090909090', 'lesson-9-finding-files-processing-text', 'Finding Files & Processing Text', 'Shell Scripting', 'Beginner', 90,
            'Find files safely, search literal text and patterns, select fields, sort and count records, and compare line sets.')
    ON CONFLICT (slug) DO NOTHING;
    INSERT INTO lesson_prerequisites (lesson_id, prerequisite_lesson_id)
    SELECT child.id, parent.id FROM lessons child JOIN lessons parent ON
      child.slug = 'lesson-9-finding-files-processing-text' AND parent.slug = 'lesson-8-pipes-redirection-data-flow'
    ON CONFLICT DO NOTHING;

    INSERT INTO lessons (id, slug, title, topic, difficulty, estimated_time_minutes, description)
    VALUES ('ea101010-1010-4010-8010-101010101010', 'lesson-10-sed-stream-editing', 'sed & Stream Editing', 'Shell Scripting', 'Beginner', 90,
            'Select and transform text with sed addresses, substitutions, captures, safe replacement escaping, and multiline stream editing.')
    ON CONFLICT (slug) DO NOTHING;
    INSERT INTO lesson_prerequisites (lesson_id, prerequisite_lesson_id)
    SELECT child.id, parent.id FROM lessons child JOIN lessons parent ON
      child.slug = 'lesson-10-sed-stream-editing' AND parent.slug = 'lesson-9-finding-files-processing-text'
    ON CONFLICT DO NOTHING;

    INSERT INTO lessons (id, slug, title, topic, difficulty, estimated_time_minutes, description)
    VALUES ('eb111111-1111-4111-8111-111111111111', 'lesson-11-awk-text-reports', 'awk & Text Reports', 'Shell Scripting', 'Beginner', 90,
            'Process fields with awk, calculate and format reports, aggregate records, validate inputs, and combine files with explicit lookup semantics.')
    ON CONFLICT (slug) DO NOTHING;
    INSERT INTO lesson_prerequisites (lesson_id, prerequisite_lesson_id)
    SELECT child.id, parent.id FROM lessons child JOIN lessons parent ON
      child.slug = 'lesson-11-awk-text-reports' AND parent.slug = 'lesson-10-sed-stream-editing'
    ON CONFLICT DO NOTHING;

    INSERT INTO lessons (id, slug, title, topic, difficulty, estimated_time_minutes, description)
    VALUES ('ec121212-1212-4121-8121-121212121212', 'lesson-12-command-line-tools', 'Building Command-Line Tools', 'Shell Scripting', 'Beginner', 90,
            'Build Bash command-line interfaces with getopts, help, validated options, preserved operands, subcommands, and stdin or file inputs.')
    ON CONFLICT (slug) DO NOTHING;
    INSERT INTO lesson_prerequisites (lesson_id, prerequisite_lesson_id)
    SELECT child.id, parent.id FROM lessons child JOIN lessons parent ON
      child.slug = 'lesson-12-command-line-tools' AND parent.slug = 'lesson-11-awk-text-reports'
    ON CONFLICT DO NOTHING;

    INSERT INTO lessons (id, slug, title, topic, difficulty, estimated_time_minutes, description) VALUES
    ('ed111111-1111-4111-8111-111111111111', 'lesson-11-disks-filesystems-mounting', 'Disks, Filesystems & Mounting', 'Linux Fundamentals', 'Beginner', 85, 'Inspect block devices, partition disk images, create Ext4 and XFS filesystems, and prepare UUID-based mount plans.')
    ON CONFLICT (slug) DO NOTHING;
    INSERT INTO lesson_prerequisites (lesson_id, prerequisite_lesson_id)
    SELECT child.id, parent.id FROM lessons child JOIN lessons parent ON
      child.slug = 'lesson-11-disks-filesystems-mounting' AND parent.slug = 'lesson-10-logs-log-rotation'
    ON CONFLICT DO NOTHING;

    INSERT INTO lessons (id, slug, title, topic, difficulty, estimated_time_minutes, description) VALUES
    ('ee121212-1212-4121-8121-121212121212', 'lesson-12-storage-administration', 'Storage Administration', 'Linux Fundamentals', 'Beginner', 95, 'Diagnose storage usage, grow filesystems safely, understand LVM and swap, and interpret quotas, RAID, and disk health.')
    ON CONFLICT (slug) DO NOTHING;
    INSERT INTO lesson_prerequisites (lesson_id, prerequisite_lesson_id)
    SELECT child.id, parent.id FROM lessons child JOIN lessons parent ON
      child.slug = 'lesson-12-storage-administration' AND parent.slug = 'lesson-11-disks-filesystems-mounting'
    ON CONFLICT DO NOTHING;

    CREATE OR REPLACE FUNCTION update_updated_at()
    RETURNS TRIGGER AS $$
    BEGIN
      NEW.updated_at = NOW();
      RETURN NEW;
    END;
    $$ LANGUAGE plpgsql;

    ALTER TABLE users
      ADD COLUMN IF NOT EXISTS bio TEXT,
      ADD COLUMN IF NOT EXISTS linkedin_url TEXT,
      ADD COLUMN IF NOT EXISTS website_url TEXT;

    CREATE TABLE IF NOT EXISTS verification_codes (
      id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
      user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      code VARCHAR(6) NOT NULL,
      type VARCHAR(32) NOT NULL DEFAULT 'profile_update',
      expires_at TIMESTAMP WITH TIME ZONE NOT NULL,
      created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
    );

    ALTER TABLE verification_codes ADD COLUMN IF NOT EXISTS target_email TEXT;

    CREATE INDEX IF NOT EXISTS idx_verification_codes_user ON verification_codes(user_id);

    CREATE TABLE IF NOT EXISTS notification_preferences (
      user_id UUID PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
      weekly_summary BOOLEAN NOT NULL DEFAULT TRUE,
      achievement_emails BOOLEAN NOT NULL DEFAULT TRUE,
      new_courses BOOLEAN NOT NULL DEFAULT TRUE,
      product_updates BOOLEAN NOT NULL DEFAULT FALSE,
      created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
      updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
    );

    ALTER TABLE notification_preferences
      ADD COLUMN IF NOT EXISTS created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
      ADD COLUMN IF NOT EXISTS updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW();

    CREATE INDEX IF NOT EXISTS idx_notification_preferences_user
      ON notification_preferences (user_id);

    DROP TRIGGER IF EXISTS notification_preferences_updated_at ON notification_preferences;
    CREATE TRIGGER notification_preferences_updated_at
      BEFORE UPDATE ON notification_preferences
      FOR EACH ROW EXECUTE FUNCTION update_updated_at();
    ALTER TABLE users
      ADD COLUMN IF NOT EXISTS email_verified BOOLEAN NOT NULL DEFAULT TRUE;

    -- Mark all existing email users as already verified (grandfathered in)
    UPDATE users SET email_verified = TRUE WHERE email_verified IS NOT DISTINCT FROM TRUE;

    CREATE TABLE IF NOT EXISTS pending_registrations (
      id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
      email TEXT NOT NULL,
      password_hash TEXT NOT NULL,
      display_name TEXT NOT NULL,
      code VARCHAR(6) NOT NULL,
      expires_at TIMESTAMP WITH TIME ZONE NOT NULL,
      created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
    );

    CREATE INDEX IF NOT EXISTS idx_pending_reg_email ON pending_registrations(email);
  `);
}

/** Convenience wrapper for parameterised queries */
export async function query<T = Record<string, unknown>>(
  text: string,
  params?: unknown[]
): Promise<T[]> {
  const result = await pool.query(text, params);
  return result.rows as T[];
}

export async function queryOne<T = Record<string, unknown>>(
  text: string,
  params?: unknown[]
): Promise<T | null> {
  const rows = await query<T>(text, params);
  return rows[0] ?? null;
}
