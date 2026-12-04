import type { Request, Response, NextFunction } from 'express';
import { config } from '../../config/index.js';
import { AppError, ErrorCodes } from '../../utils/errors.js';

const SAFE_METHODS = new Set(['GET', 'HEAD', 'OPTIONS']);

export function verifyCookieOrigin(req: Request, _res: Response, next: NextFunction): void {
  if (SAFE_METHODS.has(req.method)) {
    next();
    return;
  }

  const hasAuthCookie = Boolean(req.cookies?.accessToken || req.cookies?.refreshToken);
  const origin = req.get('origin');
  if (!origin && !hasAuthCookie) {
    next();
    return;
  }

  if (origin && config.cors.origins.includes(origin)) {
    next();
    return;
  }

  next(new AppError(ErrorCodes.FORBIDDEN, 'Untrusted request origin', 403));
}
