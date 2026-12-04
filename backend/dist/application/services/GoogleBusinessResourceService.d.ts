import { GoogleBusinessAuthService } from './GoogleBusinessAuthService.js';
import { GoogleBusinessConnectionRepository } from '../../infrastructure/db/repositories/GoogleBusinessConnectionRepository.js';
export declare class GoogleBusinessResourceService {
    private readonly auth;
    private readonly connections;
    private accountsCache;
    private accountsRequest;
    private readonly locationsCache;
    private readonly locationsRequests;
    constructor(auth: GoogleBusinessAuthService, connections: GoogleBusinessConnectionRepository);
    private get;
    private resourceId;
    accounts(): Promise<unknown[]>;
    locations(accountId: string): Promise<unknown[]>;
    selectLocation(accountId: string, locationId: string): Promise<void>;
}
//# sourceMappingURL=GoogleBusinessResourceService.d.ts.map