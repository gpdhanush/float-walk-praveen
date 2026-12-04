import { jest } from '@jest/globals';
import type { Request, Response, NextFunction } from 'express';
import { config } from '../../config/index.js';
import { verifyCookieOrigin } from '../../interfaces/middlewares/verifyCookieOrigin.js';

describe('verifyCookieOrigin', () => {
  const allowedOrigin = 'https://admin.example.test';
  const originalOrigins = [...config.cors.origins];

  beforeEach(() => {
    config.cors.origins.splice(0, config.cors.origins.length, allowedOrigin);
  });

  afterEach(() => {
    config.cors.origins.splice(0, config.cors.origins.length, ...originalOrigins);
  });

  it('rejects cookie-authenticated mutations from an untrusted origin', () => {
    const req = {
      method: 'POST',
      cookies: { accessToken: 'signed-cookie' },
      get: jest.fn().mockReturnValue('https://attacker.example.test'),
    } as unknown as Request;
    const next = jest.fn() as jest.MockedFunction<NextFunction>;

    verifyCookieOrigin(req, {} as Response, next);

    expect(next).toHaveBeenCalledWith(expect.objectContaining({ statusCode: 403 }));
  });

  it('accepts cookie-authenticated mutations from a configured origin', () => {
    const req = {
      method: 'POST',
      cookies: { refreshToken: 'signed-cookie' },
      get: jest.fn().mockReturnValue(allowedOrigin),
    } as unknown as Request;
    const next = jest.fn() as jest.MockedFunction<NextFunction>;

    verifyCookieOrigin(req, {} as Response, next);

    expect(next).toHaveBeenCalledWith();
  });
});
