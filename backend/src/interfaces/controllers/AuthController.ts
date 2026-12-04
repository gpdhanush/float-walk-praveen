import type { Request, Response, NextFunction } from 'express';
import { authService } from '../../container.js';
import { AppError, ErrorCodes } from '../../utils/errors.js';

const ACCESS_COOKIE = 'accessToken';
const REFRESH_COOKIE = 'refreshToken';
const API_COOKIE_PATH = '/api';
const REFRESH_COOKIE_PATH = '/api/auth';
const REFRESH_COOKIE_MAX_AGE = 7 * 24 * 60 * 60 * 1000;

const baseCookieOptions = {
  httpOnly: true,
  secure: process.env.NODE_ENV === 'production',
  sameSite: process.env.NODE_ENV === 'production' ? 'none' as const : 'lax' as const,
};

function setAuthCookies(
  res: Response,
  result: Awaited<ReturnType<typeof authService.login>>
): void {
  res.clearCookie(REFRESH_COOKIE, { ...baseCookieOptions, path: '/' });
  const persistentOptions = result.rememberMe
    ? { maxAge: result.expiresIn * 1000 }
    : {};

  res.cookie(ACCESS_COOKIE, result.accessToken, {
    ...baseCookieOptions,
    path: API_COOKIE_PATH,
    ...persistentOptions,
  });
  res.cookie(REFRESH_COOKIE, result.refreshToken, {
    ...baseCookieOptions,
    path: REFRESH_COOKIE_PATH,
    ...(result.rememberMe ? { maxAge: REFRESH_COOKIE_MAX_AGE } : {}),
  });
}

function clearAuthCookies(res: Response): void {
  res.clearCookie(ACCESS_COOKIE, { ...baseCookieOptions, path: API_COOKIE_PATH });
  res.clearCookie(REFRESH_COOKIE, { ...baseCookieOptions, path: REFRESH_COOKIE_PATH });
  res.clearCookie(REFRESH_COOKIE, { ...baseCookieOptions, path: '/' });
}

export async function login(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const { email, password, rememberMe } = req.body;
    const result = await authService.login(email, password, rememberMe);
    setAuthCookies(res, result);
    res.json({
      success: true,
      data: {
        user: result.user,
      },
    });
  } catch (e) {
    next(e);
  }
}

export async function logout(_req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    clearAuthCookies(res);
    res.json({ success: true });
  } catch (e) {
    next(e);
  }
}

export async function refresh(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const token = req.cookies?.[REFRESH_COOKIE];
    if (!token) throw new AppError(ErrorCodes.UNAUTHORIZED, 'Refresh token required', 401);
    const result = await authService.refreshTokens(token);
    setAuthCookies(res, result);
    res.json({
      success: true,
      data: {
        user: result.user,
      },
    });
  } catch (e) {
    if (e instanceof AppError && e.statusCode === 401) {
      clearAuthCookies(res);
    }
    next(e);
  }
}
