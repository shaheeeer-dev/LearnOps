export interface User {
  id: string;
  email: string | null;
  github_id?: string | null;
  github_username?: string | null;
  github_avatar?: string | null;
  avatar_url?: string | null;
  display_name?: string | null;
  bio?: string | null;
  linkedin_url?: string | null;
  website_url?: string | null;
  created_at?: string;
}

export interface LessonProgress {
  status: 'not_started' | 'in_progress' | 'completed';
  quiz_passed?: boolean;
  score: number | null;
}

export interface CourseLesson extends Lesson {
  created_at: string;
}

export interface CourseSummary {
  slug: string;
  title: string;
  lessonCount: number;
  completedCount: number;
  inProgressCount: number;
  completionPercentage: number;
  nextLesson: CourseLesson | null;
  lessons: CourseLesson[];
}

export interface Lesson {
  id: string;
  slug: string;
  title: string;
  topic: string;
  difficulty: string;
  estimated_time_minutes: number;
  description?: string;
  prerequisites: string[];
  progress: LessonProgress | null;
  xp?: {
    quiz: number;
    lab: number;
    scenario: number;
    total: number;
  };
  courseSlug?: string | null;
  courseTitle?: string | null;
  content?: string;
  quiz?: Quiz;
  scenarios?: Scenarios;
  learningObjectives?: string[];
  labTasks?: string[];
  labCredentials?: { username: string; password: string };
}

export interface QuizQuestion {
  id: string;
  question: string;
  options: string[];
  answer: string;
  explanation: string;
  points: number;
}

export interface Quiz {
  questions: QuizQuestion[];
}

export interface Scenarios {
  interviewQuestions: Array<{
    id: string;
    question: string;
    keyPoints: string[];
    answer?: string;
  }>;
  realWorldScenario: {
    title: string;
    description: string;
    setup?: string;
    steps?: string[];
    investigation?: string[];
    solution?: string;
    errorMessage?: string;
    expectedFinding?: string;
    lesson: string;
  };
  challengeLab: {
    title: string;
    description: string;
    tasks?: string[];
    requirements?: string[];
    structure?: Record<string, string>;
    noHints?: boolean;
  };
}

export interface ProgressSummary {
  totalLessons: number;
  completed: number;
  inProgress: number;
  completionPercentage: number;
  totalXp?: number;
  streak?: number;
}

export interface ProgressItem {
  id: string;
  lesson_id: string;
  slug: string;
  title: string;
  difficulty: string;
  estimated_time_minutes: number;
  status: string;
  score: number | null;
  xp_earned?: number;
  started_at: string | null;
  completed_at: string | null;
  time_spent_minutes: number | null;
}

export interface ValidationTask {
  id: string;
  description: string;
  passed: boolean;
  message: string;
}

export interface LabStartResponse {
  success: boolean;
  sessionId: string;
  containerId: string;
  message: string;
}

export interface ActiveLabSession {
  success: boolean;
  active: boolean;
  session: {
    sessionId: string;
    containerId: string | null;
    status: string;
    startedAt: string;
  } | null;
}

export interface ProfileUpdateResponse {
  success: boolean;
  user: User;
}

export interface NotificationPreferences {
  user_id: string;
  weekly_summary: boolean;
  achievement_emails: boolean;
  new_courses: boolean;
  product_updates: boolean;
  created_at: string;
  updated_at: string;
}

export interface NotificationPreferencesResponse {
  success: boolean;
  preferences: NotificationPreferences;
}

export interface ValidationResponse {
  success: boolean;
  passed: boolean;
  score: number;
  output: string;
  tasks: ValidationTask[];
}

export interface QuizResult {
  success: boolean;
  score: number;
  correct: number;
  total: number;
  results: Array<{ questionId: string; correct: boolean; points: number }>;
}
