export declare const DATABASE: string;
export declare function hashPassword(password: string): string;
export declare function sql(value: unknown): string;
export declare function runSql(command: string, options?: { remote?: boolean; persistTo?: string }): Record<string, unknown>[][];
