import fs from 'fs/promises';
import path from 'path';

export const LESSONS_DIR = path.resolve(
    process.env.LESSONS_PATH || path.join(__dirname, '../../lessons')
);

export function formatCourseTitle(folderName: string): string {
    return folderName
        .replace(/^\d+[-_]?/, '')
        .replace(/[-_]+/g, ' ')
        .replace(/\b\w/g, (char) => char.toUpperCase())
        .trim();
}

export function getCourseSlugFromLessonPath(lessonPath: string): string | null {
    const relativePath = path.relative(LESSONS_DIR, lessonPath);
    const [courseName] = relativePath.split(path.sep);

    return courseName || null;
}

export function getCourseTitleFromLessonPath(lessonPath: string): string | null {
    const courseSlug = getCourseSlugFromLessonPath(lessonPath);

    return courseSlug ? formatCourseTitle(courseSlug) : null;
}

export async function getDirectoryEntries(directoryPath: string) {
    return fs.readdir(directoryPath, { withFileTypes: true });
}

export async function getDirectoryNames(directoryPath: string): Promise<string[]> {
    const entries = await getDirectoryEntries(directoryPath);
    return entries.filter((entry) => entry.isDirectory()).map((entry) => entry.name);
}

export async function findLessonDirectory(
    lessonSlug: string,
    rootDirectory: string = LESSONS_DIR
): Promise<string | null> {
    async function search(directoryPath: string, depth: number): Promise<string | null> {
        const entries = await getDirectoryEntries(directoryPath).catch(() => []);

        for (const entry of entries) {
            if (!entry.isDirectory()) continue;

            const entryPath = path.join(directoryPath, entry.name);
            if (entry.name === lessonSlug) return entryPath;

            if (depth > 0) {
                const nested = await search(entryPath, depth - 1);
                if (nested) return nested;
            }
        }

        return null;
    }

    return search(rootDirectory, 2);
}

export async function resolveLessonLocation(
    lessonSlug: string,
    rootDirectory: string = LESSONS_DIR
): Promise<{ lessonDir: string; courseSlug: string | null; courseTitle: string | null } | null> {
    const lessonDir = await findLessonDirectory(lessonSlug, rootDirectory);

    if (!lessonDir) return null;

    return {
        lessonDir,
        courseSlug: getCourseSlugFromLessonPath(lessonDir),
        courseTitle: getCourseTitleFromLessonPath(lessonDir),
    };
}
