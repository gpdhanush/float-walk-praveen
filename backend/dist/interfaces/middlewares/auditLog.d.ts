import type { NextFunction, Request, Response } from 'express';
import type { TokenPayload } from '../../application/services/AuthService.js';
import { type AuditAction } from '../../infrastructure/db/repositories/AuditLogRepository.js';
type AuthenticatedRequest = Request & {
    user?: TokenPayload;
};
export declare function getChangedFieldNames(body: unknown): string[];
export declare function getAuditAction(method: string): AuditAction | null;
export declare function auditWriteMiddleware(resource: string, actionOverride?: AuditAction): (req: AuthenticatedRequest, res: Response, next: NextFunction) => void;
export {};
//# sourceMappingURL=auditLog.d.ts.map