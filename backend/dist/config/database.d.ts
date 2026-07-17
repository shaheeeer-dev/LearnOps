import { Pool } from 'pg';
export declare const pool: Pool;
export declare function connectDB(): Promise<void>;
/** Convenience wrapper for parameterised queries */
export declare function query<T = Record<string, unknown>>(text: string, params?: unknown[]): Promise<T[]>;
export declare function queryOne<T = Record<string, unknown>>(text: string, params?: unknown[]): Promise<T | null>;
//# sourceMappingURL=database.d.ts.map