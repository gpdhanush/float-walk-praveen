import { GoogleReviewSyncService } from '../application/services/GoogleReviewSyncService.js';
export declare class GoogleReviewSyncJob {
    private readonly syncService;
    private running;
    private timer;
    constructor(syncService: GoogleReviewSyncService);
    start(): void;
    stop(): void;
    run(): Promise<void>;
}
//# sourceMappingURL=GoogleReviewSyncJob.d.ts.map