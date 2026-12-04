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
export declare function purgeExpiredAuditLogs(): Promise<void>;
export declare function deleteAllAuditLogs(): Promise<number>;
export declare function recordAuditLog(entry: AuditLogEntry): Promise<void>;
export declare function listAuditLogs(filters: AuditLogFilters): Promise<{
    items: AuditLogRow[];
    page: number;
    limit: number;
    total: number;
    totalPages: number;
}>;
//# sourceMappingURL=AuditLogRepository.d.ts.map