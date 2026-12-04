import { pool } from '../pool.js';
import type { ResultSetHeader } from 'mysql2';

export type AuditAction = 'CREATE' | 'UPDATE' | 'DELETE';

export interface AuditLogEntry {
  actorId: string;
  actorEmail: string;
  actorRole: string;
  action: AuditAction;
  resource: string;
  recordId: string | null;
  changedFields: string[];
}

export interface AuditLogFilters {
  page: number;
  limit: number;
  action?: AuditAction;
  resource?: string;
  search?: string;
}

export interface AuditLogRow {
  id: number;
  actorId: string;
  actorEmail: string;
  actorRole: string;
  action: AuditAction;
  resource: string;
  recordId: string | null;
  changedFields: string[];
  createdAt: string;
}

export async function purgeExpiredAuditLogs(): Promise<void> {
  await pool.execute(
    'DELETE FROM `admin_audit_logs` WHERE `created_at` < DATE_SUB(CURRENT_TIMESTAMP(3), INTERVAL 30 DAY)'
  );
}

export async function deleteAllAuditLogs(): Promise<number> {
  const [result] = await pool.execute<ResultSetHeader>(
    'DELETE FROM `admin_audit_logs`'
  );
  return result.affectedRows;
}

export async function recordAuditLog(entry: AuditLogEntry): Promise<void> {
  await pool.execute(
    `INSERT INTO \`admin_audit_logs\`
      (\`actor_id\`, \`actor_email\`, \`actor_role\`, \`action\`, \`resource\`, \`record_id\`, \`changed_fields\`)
     VALUES (?, ?, ?, ?, ?, ?, ?)`,
    [
      entry.actorId,
      entry.actorEmail,
      entry.actorRole,
      entry.action,
      entry.resource,
      entry.recordId,
      JSON.stringify(entry.changedFields),
    ]
  );
}

export async function listAuditLogs(filters: AuditLogFilters): Promise<{
  items: AuditLogRow[];
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}> {
  await purgeExpiredAuditLogs();

  const conditions = [
    '`created_at` >= DATE_SUB(CURRENT_TIMESTAMP(3), INTERVAL 30 DAY)',
  ];
  const values: Array<string | number> = [];

  if (filters.action) {
    conditions.push('`action` = ?');
    values.push(filters.action);
  }
  if (filters.resource) {
    conditions.push('`resource` = ?');
    values.push(filters.resource);
  }
  if (filters.search) {
    conditions.push('(`actor_email` LIKE ? OR `resource` LIKE ? OR `record_id` LIKE ?)');
    const searchTerm = `%${filters.search}%`;
    values.push(searchTerm, searchTerm, searchTerm);
  }

  const whereClause = conditions.join(' AND ');
  const [countRows] = await pool.execute(
    `SELECT COUNT(*) AS total FROM \`admin_audit_logs\` WHERE ${whereClause}`,
    values
  );
  const total = Number((countRows as Array<{ total: number }>)[0]?.total ?? 0);
  const offset = (filters.page - 1) * filters.limit;
  const [rows] = await pool.execute(
    `SELECT
       \`id\`,
       \`actor_id\` AS \`actorId\`,
       \`actor_email\` AS \`actorEmail\`,
       \`actor_role\` AS \`actorRole\`,
       \`action\`,
       \`resource\`,
       \`record_id\` AS \`recordId\`,
       \`changed_fields\` AS \`changedFields\`,
       \`created_at\` AS \`createdAt\`
     FROM \`admin_audit_logs\`
     WHERE ${whereClause}
     ORDER BY \`created_at\` DESC, \`id\` DESC
     LIMIT ? OFFSET ?`,
    [...values, filters.limit, offset]
  );

  const items = (rows as Array<AuditLogRow & { changedFields: string | string[] }>).map((row) => ({
    ...row,
    changedFields: Array.isArray(row.changedFields)
      ? row.changedFields
      : JSON.parse(row.changedFields || '[]') as string[],
  }));

  return {
    items,
    page: filters.page,
    limit: filters.limit,
    total,
    totalPages: Math.ceil(total / filters.limit),
  };
}
