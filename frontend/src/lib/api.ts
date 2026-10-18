import axios from 'axios';
import type {
  ActiveLabSession,
  CourseSummary,
  LabStartResponse,
  Lesson,
  ProgressItem,
  ProgressSummary,
  NotificationPreferences,
  NotificationPreferencesResponse,
  ProfileUpdateResponse,
  QuizResult,
  User,
  ValidationResponse,
} from './types';

const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3000/api';

export const api = axios.create({
  baseURL: API_URL,
  headers: { 'Content-Type': 'application/json' },
});

export function setAuthToken(token: string | null) {
  if (token) {
    api.defaults.headers.common.Authorization = `Bearer ${token}`;
  } else {
    delete api.defaults.headers.common.Authorization;
  }
}

export function getStoredToken(): string | null {
  if (typeof window === 'undefined') return null;
  return localStorage.getItem('learnops_token');
}

export function storeToken(token: string) {
  localStorage.setItem('learnops_token', token);
  setAuthToken(token);
}

export function clearToken() {
  localStorage.removeItem('learnops_token');
  setAuthToken(null);
}

export async function login(email: string, password: string) {
  const { data } = await api.post<{ success: boolean; token: string; user: User }>(
    '/auth/login',
    { email, password }
  );
  return data;
}

export async function register(email: string, password: string, displayName?: string) {
  const { data } = await api.post<{ success: boolean; token: string; user: User }>(
    '/auth/register',
    { email, password, displayName }
  );
  return data;
}

export async function registerInitiate(email: string, password: string, displayName?: string) {
  const { data } = await api.post<{ success: boolean; message: string }>(
    '/auth/register-initiate',
    { email, password, displayName }
  );
  return data;
}

export async function registerVerify(email: string, code: string) {
  const { data } = await api.post<{ success: boolean; token: string; user: User }>(
    '/auth/register-verify',
    { email, code }
  );
  return data;
}

export async function fetchMe() {
  const { data } = await api.get<{ success: boolean; user: User }>('/auth/me');
  return data.user;
}

export async function logout() {
  try {
    await api.post('/auth/logout');
  } catch {
    /* ignore */
  }
  clearToken();
}

export async function fetchLessons() {
  const { data } = await api.get<{ success: boolean; lessons: Lesson[] }>('/lessons');
  return data.lessons;
}

export async function fetchCourses() {
  const { data } = await api.get<{ success: boolean; courses: CourseSummary[] }>('/lessons/courses');
  return data.courses;
}

export async function fetchLesson(slug: string) {
  const { data } = await api.get<{ success: boolean; lesson: Lesson }>(`/lessons/${slug}`);
  return data.lesson;
}

export async function fetchActiveLab(lessonSlug: string) {
  const { data } = await api.get<ActiveLabSession>(`/labs/active/${lessonSlug}`);
  return data;
}

export async function checkPrerequisites(slug: string) {
  const { data } = await api.get<{
    success: boolean;
    canAccess: boolean;
    missingPrerequisites: string[];
  }>(`/lessons/${slug}/check-prerequisites`);
  return data;
}

export async function fetchProgress() {
  const { data } = await api.get<{
    success: boolean;
    summary: ProgressSummary;
    progress: ProgressItem[];
  }>('/progress');
  return data;
}

export async function startLab(lessonSlug: string) {
  const { data } = await api.post<LabStartResponse>('/labs/start', { lessonSlug });
  return data;
}

export async function validateLab(sessionId: string) {
  const { data } = await api.post<ValidationResponse>('/labs/validate', { sessionId });
  return data;
}

export async function stopLab(sessionId: string) {
  const { data } = await api.post<{ success: boolean; message: string }>('/labs/stop', {
    sessionId,
  });
  return data;
}

export async function submitQuiz(slug: string, answers: Record<string, string>) {
  const { data } = await api.post<QuizResult>(`/progress/${slug}/quiz`, { answers });
  return data;
}

export async function updateProfile(input: {
  displayName?: string;
  email?: string | null;
  githubUsername?: string | null;
  bio?: string | null;
  linkedinUrl?: string | null;
  websiteUrl?: string | null;
  verificationCode?: string;
}) {
  const { data } = await api.patch<ProfileUpdateResponse>('/auth/me', input);
  return data.user;
}

export async function checkAvailability(params: { email?: string; githubUsername?: string }) {
  const { data } = await api.get<{ success: boolean; emailTaken: boolean; githubTaken: boolean }>(
    '/auth/check-availability',
    { params }
  );
  return data;
}

export async function sendVerificationCode(email?: string) {
  const { data } = await api.post<{ success: boolean; message: string }>('/auth/send-verification-code', email ? { email } : {});
  return data;
}

export async function changePassword(currentPassword: string, newPassword: string, verificationCode?: string) {
  const { data } = await api.post<{ success: boolean; message: string }>('/auth/change-password', {
    currentPassword,
    newPassword,
    verificationCode,
  });
  return data;
}

export async function fetchNotificationPreferences() {
  const { data } = await api.get<NotificationPreferencesResponse>('/auth/preferences');
  return data.preferences;
}

export async function updateNotificationPreferences(input: Partial<NotificationPreferences>) {
  const { data } = await api.patch<NotificationPreferencesResponse>('/auth/preferences', input);
  return data.preferences;
}

export function getGitHubLoginUrl() {
  const base = API_URL.replace(/\/api$/, '');
  return `${base}/api/auth/github`;
}

export async function getGitHubConnectUrl(): Promise<string> {
  const { data } = await api.post<{ success: boolean; url: string }>(
    '/auth/github/link', {}, { withCredentials: true }
  );
  return data.url;
}

export async function unlinkGitHub() {
  const { data } = await api.delete<{ success: boolean; user: User }>('/auth/github');
  return data.user;
}

export async function fetchAvatarUploadSignature(): Promise<{
  signature: string;
  timestamp: number;
  api_key: string;
  cloud_name: string;
  folder: string;
  public_id: string;
  transformation: string;
  overwrite: boolean;
  invalidate: boolean;
  upload_preset?: string;
  upload_url: string;
}> {
  const { data } = await api.post('/auth/me/avatar');
  return data;
}

export async function saveAvatarUrl(avatarUrl: string) {
  const { data } = await api.patch<{ success: boolean; user: User }>('/auth/me/avatar', { avatarUrl });
  return data.user;
}

export async function deleteAvatar() {
  const { data } = await api.delete<{ success: boolean; user: User }>('/auth/me/avatar');
  return data.user;
}


export async function fetchAppInfo() {
  const { data } = await api.get<{
    version: string;
    releaseDate: string;
    repository: string;
    documentation: string;
    backend: string;
  }>('/health/app-info');
  return data;
}

export async function submitLessonFeedback(slug: string, rating: number) {
  const { data } = await api.post<{ success: boolean; message: string }>(`/lessons/${slug}/feedback`, { rating });
  return data;
}

export async function submitScenarioFeedback(slug: string, scenarioId: string, feedback: string) {
  const { data } = await api.post<{ success: boolean; message: string }>(`/lessons/${slug}/scenarios/feedback`, {
    scenarioId,
    feedback,
  });
  return data;
}

// Restore token after page refresh
if (typeof window !== 'undefined') {
  const token = localStorage.getItem('learnops_token');

  if (token) {
    setAuthToken(token);
  }
}