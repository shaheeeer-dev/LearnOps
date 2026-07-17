import Docker from 'dockerode';
interface CreateContainerOptions {
    sessionId: string;
    lessonSlug: string;
    userId: string;
    mode?: 'standard' | 'challenge';
}
export declare const dockerService: {
    createLabContainer(opts: CreateContainerOptions): Promise<string>;
    destroyContainer(containerId: string): Promise<void>;
    getContainer(containerId: string): Promise<Docker.Container>;
    resetInactivityTimer(containerId: string): void;
    _resetInactivityTimer(containerId: string): void;
    _copyLessonScripts(containerId: string, lessonDir: string, mode?: "standard" | "challenge"): Promise<void>;
    _copyFileToContainer(containerId: string, sourcePath: string, destPath: string): Promise<void>;
    _execInContainer(containerId: string, cmd: string[]): Promise<string>;
};
export {};
//# sourceMappingURL=docker.service.d.ts.map