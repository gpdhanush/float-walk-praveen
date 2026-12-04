import { getAuditAction, getChangedFieldNames } from '../../interfaces/middlewares/auditLog.js';

describe('Audit log middleware helpers', () => {
  it('records only changed field names and excludes sensitive fields', () => {
    expect(getChangedFieldNames({
      name: 'Updated',
      password: 'secret',
      accessToken: 'token',
      notes: 'private value',
    })).toEqual(['name', 'notes']);
  });

  it('maps supported write methods to audit actions', () => {
    expect(getAuditAction('POST')).toBe('CREATE');
    expect(getAuditAction('PATCH')).toBe('UPDATE');
    expect(getAuditAction('PUT')).toBe('UPDATE');
    expect(getAuditAction('DELETE')).toBe('DELETE');
    expect(getAuditAction('GET')).toBeNull();
  });
});
