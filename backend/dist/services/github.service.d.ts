import { Octokit } from 'octokit';
interface LessonCompletion {
    userId: string;
    lessonSlug: string;
    lessonTitle: string;
    score: number;
    timeSpentMinutes: number;
    tasksCompleted: string[];
}
export declare const githubService: {
    pushProgressCommit(completion: LessonCompletion): Promise<string | null>;
    _ensureRepo(octokit: Octokit, owner: string, repoName: string): Promise<void>;
    _pushFile(octokit: Octokit, owner: string, repo: string, path: string, content: string, lessonTitle: string): Promise<string>;
    _buildSubmissionMarkdown(opts: {
        lessonTitle: string;
        completedAt: string;
        timeSpentMinutes: number;
        score: number;
        tasksCompleted: string[];
    }): string;
};
export {};
//# sourceMappingURL=github.service.d.ts.map