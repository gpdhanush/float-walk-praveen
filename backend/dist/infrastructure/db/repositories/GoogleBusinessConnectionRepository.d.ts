export interface GoogleBusinessConnection {
    id: number;
    google_account_id: string | null;
    google_location_id: string | null;
    access_token: string;
    refresh_token: string;
    token_expires_at: string;
    is_connected: number;
    created_at: string;
    updated_at: string;
}
export type GoogleBusinessConnectionInput = Omit<GoogleBusinessConnection, 'id' | 'created_at' | 'updated_at'>;
export declare class GoogleBusinessConnectionRepository {
    getActive(): Promise<GoogleBusinessConnection | null>;
    save(input: GoogleBusinessConnectionInput): Promise<GoogleBusinessConnection>;
    updateTokens(id: number, accessToken: string, expiresAt: Date): Promise<void>;
    selectLocation(accountId: string, locationId: string): Promise<void>;
    disconnect(): Promise<void>;
    private getById;
}
//# sourceMappingURL=GoogleBusinessConnectionRepository.d.ts.map