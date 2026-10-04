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
  'Permissions & Ownership',
  'Linux Fundamentals',
  'Beginner',
  60,
  'Understand file and directory permissions, numeric and symbolic chmod, ownership, recursive changes, and umask defaults.'
),
(
  '77777777-7777-7777-7777-777777777777', 'lesson-5-advanced-permissions', 'Advanced Permissions',
  'Linux Fundamentals', 'Beginner', 65,
  'Manage ACLs, effective masks, default access, special permission bits, and file attributes.'
),
(
  '33333333-3333-3333-3333-333333333333',
  'lesson-6-users-groups',
  'Users, Groups & Sudo',
  'Linux Fundamentals',
  'Beginner',
  80,
  'Manage users and groups, primary and supplementary membership, password aging and expiration, service accounts, and restricted sudo access.'
),
(
  '44444444-4444-4444-4444-444444444444',
  'lesson-1-bash-basics',
  'Introduction to Bash',
  'Shell Scripting',
  'Beginner',
  60,
  'Learn the fundamentals of Bash scripting by understanding the shell, creating and running your first scripts, using the shebang, managing executable permissions, and exploring environment variables.'
),
('88888888-8888-8888-8888-888888888888', 'lesson-7-package-management', 'Package Management', 'Linux Fundamentals', 'Beginner', 70, 'Use APT and DNF/YUM, inspect packages and repositories, verify signing keys, manage installations and upgrades, and troubleshoot dependencies.'),
('99999999-9999-9999-9999-999999999999', 'lesson-8-processes-terminal-sessions', 'Processes & Terminal Sessions', 'Linux Fundamentals', 'Beginner', 75, 'Inspect process hierarchy and states, control signals and shell jobs, adjust niceness, and preserve terminal work with nohup and tmux.'),
('a9999999-9999-4999-8999-999999999999', 'lesson-9-boot-process-systemd', 'Boot Process & Systemd', 'Linux Fundamentals', 'Beginner', 85, 'Trace the Linux boot process, understand systemd units and targets, manage service enablement and masking, create drop-in overrides, and troubleshoot startup failures.'),
('b1010101-1010-4010-8010-101010101010', 'lesson-10-logs-log-rotation', 'Logs & Log Rotation', 'Linux Fundamentals', 'Beginner', 85, 'Inspect text and compressed logs, query the systemd journal by unit and time, understand log retention, and configure and verify real log rotation.')
ON CONFLICT (slug) DO NOTHING;

-- Published sequence: Basics -> Files & Links -> Reading -> Permissions -> Advanced Permissions -> Users -> Packages -> Processes -> Boot & Systemd -> Logs & Rotation.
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
  '77777777-7777-7777-7777-777777777777',
  '22222222-2222-2222-2222-222222222222'
),
(
  '33333333-3333-3333-3333-333333333333',
  '77777777-7777-7777-7777-777777777777'
),
('88888888-8888-8888-8888-888888888888', '33333333-3333-3333-3333-333333333333'),
('99999999-9999-9999-9999-999999999999', '88888888-8888-8888-8888-888888888888'),
('a9999999-9999-4999-8999-999999999999', '99999999-9999-9999-9999-999999999999'),
('b1010101-1010-4010-8010-101010101010', 'a9999999-9999-4999-8999-999999999999')
ON CONFLICT DO NOTHING;
