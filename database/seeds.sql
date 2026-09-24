-- LearnOps Seed Data
-- Seeds Phase 1 lessons (Linux Fundamentals + Shell Scripting)

INSERT INTO lessons (id, slug, title, topic, difficulty, estimated_time_minutes, description) VALUES
(
  '11111111-1111-1111-1111-111111111111',
  'lesson-1-linux-basics',
  'Linux Basics & Filesystem',
  'Linux Fundamentals',
  'Beginner',
  45,
  'Explore Linux distributions, command help, directory structure, navigation, absolute and relative paths, and hidden files.'
),
(
  '55555555-5555-5555-5555-555555555555',
  'lesson-2-files-directories-links',
  'Files, Directories & Links',
  'Linux Fundamentals',
  'Beginner',
  60,
  'Create and organize files, inspect types and timestamps, and understand inodes, hard links, and symbolic links.'
),
(
  '66666666-6666-6666-6666-666666666666',
  'lesson-3-reading-editing-finding',
  'Reading, Editing & Finding Files',
  'Linux Fundamentals',
  'Beginner',
  60,
  'Read and edit text, search filenames and contents, compare file versions, and save command output safely.'
),
(
  '22222222-2222-2222-2222-222222222222',
  'lesson-4-linux-permissions',
  'Linux Permissions',
  'Linux Fundamentals',
  'Beginner',
  75,
  'Understand how Linux controls access to files and directories. Learn chmod, chown, chgrp, and why permissions are critical in production systems.'
),
(
  '33333333-3333-3333-3333-333333333333',
  'lesson-6-users-groups',
  'Users & Groups',
  'Linux Fundamentals',
  'Beginner',
  80,
  'Learn how Linux manages user accounts and groups. Master useradd, usermod, sudo, and sudoers — essential for multi-user systems.'
),
(
  '44444444-4444-4444-4444-444444444444',
  'lesson-1-bash-basics',
  'Introduction to Bash',
  'Shell Scripting',
  'Beginner',
  60,
  'Learn the fundamentals of Bash scripting by understanding the shell, creating and running your first scripts, using the shebang, managing executable permissions, and exploring environment variables.'
)
ON CONFLICT (slug) DO NOTHING;

-- Published sequence: Basics -> Files & Links -> Reading -> Permissions -> Users.
-- Lesson 5 will be inserted into this chain when authored.
-- Shell Scripting lesson-1 has no prerequisites
INSERT INTO lesson_prerequisites (lesson_id, prerequisite_lesson_id) VALUES
(
  '55555555-5555-5555-5555-555555555555',
  '11111111-1111-1111-1111-111111111111'
),
(
  '66666666-6666-6666-6666-666666666666',
  '55555555-5555-5555-5555-555555555555'
),
(
  '22222222-2222-2222-2222-222222222222',
  '66666666-6666-6666-6666-666666666666'
),
(
  '33333333-3333-3333-3333-333333333333',
  '22222222-2222-2222-2222-222222222222'
)
ON CONFLICT DO NOTHING;
