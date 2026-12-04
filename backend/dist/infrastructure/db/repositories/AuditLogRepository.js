import { pool } from '../pool.js';
export async function purgeExpiredAuditLogs() {
    await pool.execute('DELETE FROM `admin_audit_logs` WHERE `created_at` < DATE_SUB(CURRENT_TIMESTAMP(3), INTERVAL 30 DAY)');
}
export async function deleteAllAuditLogs() {
    const [result] = await pool.execute('DELETE FROM `admin_audit_logs`');
    return result.affectedRows;
}
export async function recordAuditLog(entry) {
    await pool.execute(`INSERT INTO \`admin_audit_logs\`
      (\`actor_id\`, \`actor_email\`, \`actor_role\`, \`action\`, \`resource\`, \`record_id\`, \`changed_fields\`)
     VALUES (?, ?, ?, ?, ?, ?, ?)`, [
        entry.actorId,
        entry.actorEmail,
        entry.actorRole,
        entry.action,
        entry.resource,
        entry.recordId,
        JSON.stringify(entry.changedFields),
    ]);
}
export async function listAuditLogs(filters) {
    await purgeExpiredAuditLogs();
    const conditions = [
        '`created_at` >= DATE_SUB(CURRENT_TIMESTAMP(3), INTERVAL 30 DAY)',
    ];
    const values = [];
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
    const [countRows] = await pool.execute(`SELECT COUNT(*) AS total FROM \`admin_audit_logs\` WHERE ${whereClause}`, values);
    const total = Number(countRows[0]?.total ?? 0);
    const offset = (filters.page - 1) * filters.limit;
    const [rows] = await pool.execute(`SELECT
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
     LIMIT ? OFFSET ?`, [...values, filters.limit, offset]);
    const items = rows.map((row) => ({
        ...row,
        changedFields: Array.isArray(row.changedFields)
            ? row.changedFields
            : JSON.parse(row.changedFields || '[]'),
    }));
    return {
        items,
        page: filters.page,
        limit: filters.limit,
        total,
        totalPages: Math.ceil(total / filters.limit),
    };
}
//# sourceMappingURL=AuditLogRepository.js.map