export declare const LESSONS_DIR: string;
export declare function formatCourseTitle(folderName: string): string;
export declare function getCourseSlugFromLessonPath(lessonPath: string): string | null;
export declare function getCourseTitleFromLessonPath(lessonPath: string): string | null;
export declare function getDirectoryEntries(directoryPath: string): Promise<import("fs").Dirent<string>[]>;
export declare function getDirectoryNames(directoryPath: string): Promise<string[]>;
export declare function findLessonDirectory(lessonSlug: string, rootDirectory?: string): Promise<string | null>;
export declare function resolveLessonLocation(lessonSlug: string, rootDirectory?: string): Promise<{
    lessonDir: string;
    courseSlug: string | null;
    courseTitle: string | null;
} | null>;
//# sourceMappingURL=lessons.d.ts.map