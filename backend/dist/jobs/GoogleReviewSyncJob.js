import { config } from '../config/index.js';
import { logger } from '../utils/logger.js';
export class GoogleReviewSyncJob {
    syncService;
    running = false;
    timer = null;
    constructor(syncService) {
        this.syncService = syncService;
    }
    start() {
        if (!config.googleBusiness.syncEnabled || this.timer)
            return;
        this.timer = setInterval(() => { void this.run(); }, config.googleBusiness.syncIntervalMs);
        this.timer.unref?.();
        logger.info('Google review sync scheduler started', { intervalMs: config.googleBusiness.syncIntervalMs });
    }
    stop() {
        if (this.timer)
            clearInterval(this.timer);
        this.timer = null;
    }
    async run() {
        if (this.running) {
            logger.warn('Google review sync skipped because another sync is running');
            return;
        }
        this.running = true;
        logger.info('Google review sync started');
        try {
            await this.syncService.sync();
        }
        catch (error) {
            logger.error('Google review sync failed', { error: error instanceof Error ? error.message : 'unknown error' });
        }
        finally {
            this.running = false;
        }
    }
}
//# sourceMappingURL=GoogleReviewSyncJob.js.map