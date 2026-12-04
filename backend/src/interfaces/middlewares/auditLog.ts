import type { NextFunction, Request, Response } from 'express';
import type { TokenPayload } from '../../application/services/AuthService.js';
import { recordAuditLog, type AuditAction } from '../../infrastructure/db/repositories/AuditLogRepository.js';
import { logger } from '../../utils/logger.js';

type AuthenticatedRequest = Request & { user?: TokenPayload };

const sensitiveFieldPattern = /(password|token|secret|authorization|credential)/i;

export function getChangedFieldNames(body: unknown): string[] {
  if (!body || typeof body !== 'object' || Array.isArray(body)) return [];

  return Object.keys(body)
    .filter((field) => !sensitiveFieldPattern.test(field))
    .slice(0, 50);
}

export function getAuditAction(method: string): AuditAction | null {
  if (method === 'POST') return 'CREATE';
  if (method === 'PUT' || method === 'PATCH') return 'UPDATE';
  if (method === 'DELETE') return 'DELETE';
  return null;
}

function getRecordId(req: Request, resource: string): string | null {
  if (
    resource === 'account profile' ||
    resource === 'store settings' ||
    resource === 'store status' ||
    resource === 'google business settings'
  ) {
    return null;
  }

  const pathSegments = req.path.split('/').filter(Boolean);
  if (pathSegments.length === 0) return null;

  if (resource === 'website content') {
    return pathSegments.length > 1 ? pathSegments[1] : null;
  }

  return pathSegments[0];
}

export function auditWriteMiddleware(resource: string, actionOverride?: AuditAction) {
  return (req: AuthenticatedRequest, res: Response, next: NextFunction): void => {
    const action = actionOverride ?? getAuditAction(req.method);
    if (!action) {
      next();
      return;
    }

    const actor = req.user;
    const recordId = getRecordId(req, resource);
    const changedFields = getChangedFieldNames(req.body);

    res.once('finish', () => {
      if (!actor || res.statusCode < 200 || res.statusCode >= 300) return;

      void recordAuditLog({
        actorId: actor.userId,
        actorEmail: actor.email,
        actorRole: actor.role,
        action,
        resource,
        recordId,
        changedFields,
      }).catch((error: unknown) => {
        logger.error('Failed to write admin audit log', {
          error: error instanceof Error ? error.message : String(error),
          resource,
          action,
        });
      });
    });

    next();
  };
}
