import type { Request, Response, NextFunction } from 'express';
import { GoogleBusinessAuthService } from '../../application/services/GoogleBusinessAuthService.js';
import { GoogleBusinessResourceService } from '../../application/services/GoogleBusinessResourceService.js';
import { GoogleReviewSyncService } from '../../application/services/GoogleReviewSyncService.js';
export declare class GoogleBusinessController {
    private readonly auth;
    private readonly resources;
    private readonly syncService;
    constructor(auth: GoogleBusinessAuthService, resources: GoogleBusinessResourceService, syncService: GoogleReviewSyncService);
    authUrl: (_req: Request, res: Response, next: NextFunction) => Promise<void>;
    callback: (req: Request, res: Response, next: NextFunction) => Promise<void>;
    status: (_req: Request, res: Response, next: NextFunction) => Promise<void>;
    disconnect: (_req: Request, res: Response, next: NextFunction) => Promise<void>;
    accounts: (_req: Request, res: Response, next: NextFunction) => Promise<void>;
    locations: (req: Request, res: Response, next: NextFunction) => Promise<void>;
    selectLocation: (req: Request, res: Response, next: NextFunction) => Promise<void>;
    sync: (_req: Request, res: Response, next: NextFunction) => Promise<void>;
}
//# sourceMappingURL=GoogleBusinessController.d.ts.map