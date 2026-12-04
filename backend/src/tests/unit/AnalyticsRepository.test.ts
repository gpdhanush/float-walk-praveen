import { afterEach, beforeEach, describe, expect, it, jest } from '@jest/globals';

const selectRowsMock = jest.fn(async (_sql: string, _params?: unknown[]) => [] as unknown[]);
const executeMock = jest.fn<() => Promise<[unknown, unknown]>>();

jest.unstable_mockModule('../../infrastructure/db/pool.js', () => ({
  pool: { execute: executeMock },
  selectRows: selectRowsMock,
}));

const { AnalyticsRepository } = await import(
  '../../infrastructure/db/repositories/AnalyticsRepository.js'
);

describe('AnalyticsRepository aggregate queries', () => {
  let repository: InstanceType<typeof AnalyticsRepository>;

  beforeEach(() => {
    repository = new AnalyticsRepository();
    selectRowsMock.mockReset();
    executeMock.mockReset();
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  it('gets public counts with one parameterized aggregate query', async () => {
    jest.useFakeTimers().setSystemTime(new Date('2026-12-04T12:00:00.000Z'));
    selectRowsMock.mockResolvedValueOnce([{
      total_views: 20,
      unique_visitors: 12,
      today_views: 2,
      last_30_days_views: 8,
      current_year_views: 18,
    }]);

    await expect(repository.getPublicCount('30day')).resolves.toEqual({
      total_views: 20,
      unique_visitors: 12,
      today_views: 2,
      last_30_days_views: 8,
      current_year_views: 18,
    });

    expect(selectRowsMock).toHaveBeenCalledTimes(1);
    const [sql, params] = selectRowsMock.mock.calls[0];
    expect(sql).toContain('SUM(CASE WHEN analytics_date >= ? THEN total_views ELSE 0 END)');
    expect(sql).toContain('WHERE analytics_date >= ?');
    expect(params).toHaveLength(6);
    expect(params?.[0]).toBe(params?.[1]);
  });

  it('gets admin summary and page breakdown in two queries', async () => {
    jest.useFakeTimers().setSystemTime(new Date('2026-12-04T12:00:00.000Z'));
    selectRowsMock
      .mockResolvedValueOnce([{
        total_views: 50,
        unique_visitors: 30,
        today_views: 4,
        last_7_days_views: 20,
        last_30_days_views: 40,
      }])
      .mockResolvedValueOnce([{
        page_path: '/',
        total_views: 50,
        unique_views: 30,
        last_viewed_at: '2026-12-04',
      }]);

    const result = await repository.getPageViewsByDateRange('2026-11-01', '2026-12-04');

    expect(result.summary).toEqual({
      total_views: 50,
      unique_visitors: 30,
      today_views: 4,
      last_7_days_views: 20,
      last_30_days_views: 40,
    });
    expect(result.pages).toHaveLength(1);
    expect(selectRowsMock).toHaveBeenCalledTimes(2);
    expect(selectRowsMock.mock.calls[0][0]).toContain(
      'SUM(CASE WHEN analytics_date >= ? AND analytics_date <= ? THEN unique_views ELSE 0 END)'
    );
    expect(selectRowsMock.mock.calls[0][1]?.slice(0, 4)).toEqual([
      '2026-11-01',
      '2026-12-04',
      '2026-11-01',
      '2026-12-04',
    ]);
  });

  it('returns affected rows from MySQL delete results', async () => {
    executeMock.mockResolvedValueOnce([{ affectedRows: 7 }, undefined]);

    await expect(repository.cleanupExpiredDedup()).resolves.toBe(7);
  });

  it('treats duplicate-key errors as an existing dedup record', async () => {
    executeMock.mockRejectedValueOnce(
      Object.assign(new Error('Duplicate entry'), { code: 'ER_DUP_ENTRY' })
    );

    await expect(repository.checkAndRecordDedup('visitor', '/', 30)).resolves.toBe(false);
  });
});
