-- LearnOps Seed Data
-- Seeds the 3 Phase 1 lessons

INSERT INTO lessons (id, slug, title, topic, difficulty, estimated_time_minutes, description) VALUES
(
  '11111111-1111-1111-1111-111111111111',
  'lesson-1-linux-basics',
  'Linux Basics',
  'Linux Fundamentals',
  'Beginner',
  90,
  'Master the foundation of Linux: file systems, navigation, file operations, and text searching. Every DevOps engineer starts here.'
),
(
  '22222222-2222-2222-2222-222222222222',
  'lesson-2-linux-permissions',
  'Linux Permissions',
  'Linux Fundamentals',
  'Beginner',
  75,
  'Understand how Linux controls access to files and directories. Learn chmod, chown, chgrp, and why permissions are critical in production systems.'
),
(
  '33333333-3333-3333-3333-333333333333',
  'lesson-3-users-groups',
  'Users & Groups',
  'Linux Fundamentals',
  'Beginner',
  80,
  'Learn how Linux manages user accounts and groups. Master useradd, usermod, sudo, and sudoers — essential for multi-user systems.'
)
ON CONFLICT (slug) DO NOTHING;

-- Prerequisites: Lesson 2 requires Lesson 1, Lesson 3 requires Lesson 2
INSERT INTO lesson_prerequisites (lesson_id, prerequisite_lesson_id) VALUES
('22222222-2222-2222-2222-222222222222', '11111111-1111-1111-1111-111111111111'),
('33333333-3333-3333-3333-333333333333', '22222222-2222-2222-2222-222222222222')
ON CONFLICT DO NOTHING;
