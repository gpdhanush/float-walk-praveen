import { createApp } from './app.js';
import { config } from './config/index.js';
import { logger } from './utils/logger.js';
import { mkdir } from 'fs/promises';
import { googleReviewSyncJob } from './container.js';
import { purgeExpiredAuditLogs } from './infrastructure/db/repositories/AuditLogRepository.js';
async function main() {
    await mkdir('logs', { recursive: true }).catch(() => { });
    const app = createApp();
    const cleanupAuditLogs = () => {
        void purgeExpiredAuditLogs().catch((error) => {
            logger.error('Failed to purge expired audit logs', {
                error: error instanceof Error ? error.message : String(error),
            });
        });
    };
    cleanupAuditLogs();
    const auditLogCleanupInterval = setInterval(cleanupAuditLogs, 24 * 60 * 60 * 1000);
    auditLogCleanupInterval.unref();
    app.listen(config.port, () => {
        logger.info(`Server listening on port ${config.port} (${config.env})`);
        logger.info(`API docs: ${config.apiBaseUrl || `:${config.port}`}/api-docs`);
        googleReviewSyncJob.start();
    });
}
main().catch((err) => {
    logger.error(err);
    process.exit(1);
});
//# sourceMappingURL=index.js.map