import { afterEach, beforeEach, describe, expect, it, jest } from '@jest/globals';

const executeMock = jest.fn<() => Promise<[unknown, unknown]>>();

jest.unstable_mockModule('../../infrastructure/db/pool.js', () => ({
  pool: { execute: executeMock },
}));

const { deleteAllAuditLogs } = await import(
  '../../infrastructure/db/repositories/AuditLogRepository.js'
);

describe('AuditLogRepository.deleteAllAuditLogs', () => {
  beforeEach(() => {
    executeMock.mockReset();
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  it('deletes every audit log and returns the affected row count', async () => {
    executeMock.mockResolvedValueOnce([{ affectedRows: 4 }, []]);

    await expect(deleteAllAuditLogs()).resolves.toBe(4);
    expect(executeMock).toHaveBeenCalledWith('DELETE FROM `admin_audit_logs`');
  });

  it('propagates database failures', async () => {
    const error = new Error('database unavailable');
    executeMock.mockRejectedValueOnce(error);

    await expect(deleteAllAuditLogs()).rejects.toBe(error);
  });
});
