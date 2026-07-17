import { Request, Response, NextFunction } from 'express';
export interface JwtPayload {
    userId: string;
    githubUsername?: string;
    iat?: number;
    exp?: number;
}
declare global {
    namespace Express {
        interface Request {
            user?: JwtPayload;
        }
    }
}
export declare function requireAuth(req: Request, _res: Response, next: NextFunction): void;
export declare function generateToken(payload: JwtPayload): string;
//# sourceMappingURL=auth.d.ts.map