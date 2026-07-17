interface ValidationTask {
    id: string;
    description: string;
    passed: boolean;
    message: string;
}
interface ValidationResult {
    passed: boolean;
    score: number;
    output: string;
    tasks: ValidationTask[];
}
export declare const validationService: {
    validate(opts: {
        containerId: string;
        lessonSlug: string;
        mode?: "standard" | "challenge";
    }): Promise<ValidationResult>;
};
export {};
//# sourceMappingURL=validation.service.d.ts.map