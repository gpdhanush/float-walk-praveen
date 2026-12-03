import { GoogleBusinessAuthService } from './GoogleBusinessAuthService.js';
import { GoogleBusinessConnectionRepository } from '../../infrastructure/db/repositories/GoogleBusinessConnectionRepository.js';
import { AppError, ErrorCodes } from '../../utils/errors.js';
import { logger } from '../../utils/logger.js';

const RESOURCE_CACHE_TTL_MS = 5 * 60 * 1000;

type CacheEntry<T> = { value: T; expiresAt: number };

function googleErrorSummary(body: string): string {
  try {
    const parsed = JSON.parse(body) as {
      error?: { status?: string; message?: string; details?: Array<{ reason?: string }> };
    };
    const error = parsed.error;
    const reason = error?.details?.find((detail) => detail.reason)?.reason;
    return [error?.status, reason, error?.message].filter(Boolean).join(': ') || 'Unknown Google error';
  } catch {
    return 'Unparseable Google error response';
  }
}

export class GoogleBusinessResourceService {
  private accountsCache: CacheEntry<unknown[]> | null = null;
  private accountsRequest: Promise<unknown[]> | null = null;
  private readonly locationsCache = new Map<string, CacheEntry<unknown[]>>();
  private readonly locationsRequests = new Map<string, Promise<unknown[]>>();

  constructor(private readonly auth: GoogleBusinessAuthService, private readonly connections: GoogleBusinessConnectionRepository) {}

  private async get<T>(url: string): Promise<T> {
    logger.info('Google Business API request started', { url });
    const { token } = await this.auth.getAccessToken();
    logger.info('Google Business access token obtained');
    const response = await fetch(url, { headers: { Authorization: `Bearer ${token}` } });
    if (!response.ok) {
      const body = await response.text();
      logger.error('Google Business API request failed', {
        status: response.status,
        retryAfter: response.headers.get('retry-after'),
        body,
        url,
      });
      const summary = googleErrorSummary(body);
      throw new AppError(ErrorCodes.INTERNAL_ERROR, `Google Business request failed (${response.status}): ${summary}`, response.status === 429 ? 429 : 502);
    }
    logger.info('Google Business API request succeeded', { status: response.status, url });
    return response.json() as Promise<T>;
  }

  private resourceId(value: string, prefix: 'accounts' | 'locations'): string {
    const id = value.startsWith(`${prefix}/`) ? value.slice(prefix.length + 1) : value;
    if (!/^[A-Za-z0-9_-]+$/.test(id)) throw new AppError(ErrorCodes.VALIDATION_ERROR, `Invalid Google ${prefix.slice(0, -1)} id`, 400);
    return `${prefix}/${id}`;
  }

  async accounts(): Promise<unknown[]> {
    if (this.accountsCache && this.accountsCache.expiresAt > Date.now()) {
      logger.info('Google Business accounts served from cache', { count: this.accountsCache.value.length });
      return this.accountsCache.value;
    }
    if (this.accountsRequest) return this.accountsRequest;

    this.accountsRequest = this.get<{ accounts?: unknown[] }>('https://mybusinessaccountmanagement.googleapis.com/v1/accounts')
      .then((data) => {
        const accounts = data.accounts ?? [];
        this.accountsCache = { value: accounts, expiresAt: Date.now() + RESOURCE_CACHE_TTL_MS };
        logger.info('Google Business accounts loaded', { count: accounts.length, cacheTtlMs: RESOURCE_CACHE_TTL_MS });
        return accounts;
      })
      .finally(() => { this.accountsRequest = null; });
    return this.accountsRequest;
  }

  async locations(accountId: string): Promise<unknown[]> {
    const account = this.resourceId(accountId, 'accounts');
    const cached = this.locationsCache.get(account);
    if (cached && cached.expiresAt > Date.now()) {
      logger.info('Google Business locations served from cache', { account, count: cached.value.length });
      return cached.value;
    }
    const pending = this.locationsRequests.get(account);
    if (pending) return pending;

    const request = this.get<{ locations?: unknown[] }>(`https://mybusinessbusinessinformation.googleapis.com/v1/${account}/locations?readMask=name,title,storefrontAddress`)
      .then((data) => {
        const locations = data.locations ?? [];
        this.locationsCache.set(account, { value: locations, expiresAt: Date.now() + RESOURCE_CACHE_TTL_MS });
        logger.info('Google Business locations loaded', { account, count: locations.length, cacheTtlMs: RESOURCE_CACHE_TTL_MS });
        return locations;
      })
      .finally(() => { this.locationsRequests.delete(account); });
    this.locationsRequests.set(account, request);
    return request;
  }

  async selectLocation(accountId: string, locationId: string): Promise<void> {
    const account = this.resourceId(accountId, 'accounts');
    const location = this.resourceId(locationId, 'locations');
    const connection = await this.connections.getActive();
    if (!connection) throw new AppError(ErrorCodes.BAD_REQUEST, 'Google Business Profile is not connected', 400);
    await this.connections.selectLocation(account, location);
    this.accountsCache = null;
    this.locationsCache.clear();
    logger.info('Google Business location selected', { account, location });
  }
}
