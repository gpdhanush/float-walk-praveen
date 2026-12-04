import { GoogleBusinessConnectionRepository } from '../../infrastructure/db/repositories/GoogleBusinessConnectionRepository.js';
export declare class GoogleBusinessAuthService {
    private readonly connections;
    constructor(connections: GoogleBusinessConnectionRepository);
    private oauthClient;
    createAuthorizationUrl(): string;
    handleCallback(code: string, state: string): Promise<void>;
    getAccessToken(): Promise<{
        token: string;
        connectionId: number;
    }>;
    status(): Promise<{
        connected: boolean;
        account_id: string | null;
        location_id: string | null;
    }>;
    disconnect(): Promise<void>;
}
//# sourceMappingURL=GoogleBusinessAuthService.d.ts.map