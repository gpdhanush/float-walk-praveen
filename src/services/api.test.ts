import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const { startRequest, finishRequest } = vi.hoisted(() => ({
  startRequest: vi.fn(),
  finishRequest: vi.fn(),
}));

vi.mock('@/stores/loadingStore', () => ({
  useLoadingStore: {
    getState: () => ({ startRequest, finishRequest }),
  },
}));

vi.mock('@/stores/authStore', () => ({
  useAuthStore: {
    getState: () => ({
      clearSession: vi.fn(),
      setAuthenticatedUser: vi.fn(),
    }),
  },
}));

import { api } from '@/services/api';

describe('API loading indicator', () => {
  const mockFetch = vi.fn();

  beforeEach(() => {
    vi.stubGlobal('fetch', mockFetch);
    mockFetch.mockResolvedValue({
      ok: true,
      status: 200,
      headers: { get: () => 'application/json' },
      json: async () => ({ success: true, data: { user: { id: 'user-1' } } }),
    });
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    vi.clearAllMocks();
  });

  it.each(['/auth/login', '/auth/refresh'])(
    'does not show the global loader for %s',
    async (endpoint) => {
      await api.post(endpoint, {});

      expect(startRequest).not.toHaveBeenCalled();
      expect(finishRequest).not.toHaveBeenCalled();
    }
  );

  it('keeps the global loader for regular API requests', async () => {
    await api.get('/invoices');

    expect(startRequest).toHaveBeenCalledOnce();
    expect(finishRequest).toHaveBeenCalledOnce();
  });
});
