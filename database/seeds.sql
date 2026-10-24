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
  'Bash & Your First Script',
  'Shell Scripting',
  'Beginner',
  60,
  'Create and run Bash scripts, choose an interpreter with a shebang, manage executable permissions, check syntax, and inspect exit status.'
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

-- Shell Scripting sequence.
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
INSERT INTO lesson_prerequisites (lesson_id, prerequisite_lesson_id) VALUES ('ed111111-1111-4111-8111-111111111111', 'b1010101-1010-4010-8010-101010101010') ON CONFLICT DO NOTHING;

INSERT INTO lessons (id, slug, title, topic, difficulty, estimated_time_minutes, description) VALUES
('ee121212-1212-4121-8121-121212121212', 'lesson-12-storage-administration', 'Storage Administration', 'Linux Fundamentals', 'Beginner', 95, 'Diagnose storage usage, grow filesystems safely, understand LVM and swap, and interpret quotas, RAID, and disk health.')
ON CONFLICT (slug) DO NOTHING;
INSERT INTO lesson_prerequisites (lesson_id, prerequisite_lesson_id)
SELECT child.id, parent.id FROM lessons child JOIN lessons parent ON
  child.slug = 'lesson-12-storage-administration' AND parent.slug = 'lesson-11-disks-filesystems-mounting'
ON CONFLICT DO NOTHING;
