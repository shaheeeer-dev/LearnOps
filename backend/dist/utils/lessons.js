"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.LESSONS_DIR = void 0;
exports.formatCourseTitle = formatCourseTitle;
exports.getCourseSlugFromLessonPath = getCourseSlugFromLessonPath;
exports.getCourseTitleFromLessonPath = getCourseTitleFromLessonPath;
exports.getDirectoryEntries = getDirectoryEntries;
exports.getDirectoryNames = getDirectoryNames;
exports.findLessonDirectory = findLessonDirectory;
exports.resolveLessonLocation = resolveLessonLocation;
const promises_1 = __importDefault(require("fs/promises"));
const path_1 = __importDefault(require("path"));
exports.LESSONS_DIR = path_1.default.resolve(process.env.LESSONS_PATH || path_1.default.join(__dirname, '../../lessons'));
function formatCourseTitle(folderName) {
    return folderName
        .replace(/^\d+[-_]?/, '')
        .replace(/[-_]+/g, ' ')
        .replace(/\b\w/g, (char) => char.toUpperCase())
        .trim();
}
function getCourseSlugFromLessonPath(lessonPath) {
    const relativePath = path_1.default.relative(exports.LESSONS_DIR, lessonPath);
    const [courseName] = relativePath.split(path_1.default.sep);
    return courseName || null;
}
function getCourseTitleFromLessonPath(lessonPath) {
    const courseSlug = getCourseSlugFromLessonPath(lessonPath);
    return courseSlug ? formatCourseTitle(courseSlug) : null;
}
async function getDirectoryEntries(directoryPath) {
    return promises_1.default.readdir(directoryPath, { withFileTypes: true });
}
async function getDirectoryNames(directoryPath) {
    const entries = await getDirectoryEntries(directoryPath);
    return entries.filter((entry) => entry.isDirectory()).map((entry) => entry.name);
}
async function findLessonDirectory(lessonSlug, rootDirectory = exports.LESSONS_DIR) {
    async function search(directoryPath, depth) {
        const entries = await getDirectoryEntries(directoryPath).catch(() => []);
        for (const entry of entries) {
            if (!entry.isDirectory())
                continue;
            const entryPath = path_1.default.join(directoryPath, entry.name);
            if (entry.name === lessonSlug)
                return entryPath;
            if (depth > 0) {
                const nested = await search(entryPath, depth - 1);
                if (nested)
                    return nested;
            }
        }
        return null;
    }
    return search(rootDirectory, 2);
}
async function resolveLessonLocation(lessonSlug, rootDirectory = exports.LESSONS_DIR) {
    const lessonDir = await findLessonDirectory(lessonSlug, rootDirectory);
    if (!lessonDir)
        return null;
    return {
        lessonDir,
        courseSlug: getCourseSlugFromLessonPath(lessonDir),
        courseTitle: getCourseTitleFromLessonPath(lessonDir),
    };
}
//# sourceMappingURL=lessons.js.map