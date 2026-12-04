import { pool, selectRows } from '../pool.js';
export class GoogleBusinessConnectionRepository {
    async getActive() {
        const rows = await selectRows('SELECT * FROM google_business_connections WHERE is_connected = 1 ORDER BY id DESC LIMIT 1');
        return rows[0] ?? null;
    }
    async save(input) {
        const [result] = await pool.execute(`INSERT INTO google_business_connections
       (google_account_id, google_location_id, access_token, refresh_token, token_expires_at, is_connected)
       VALUES (?, ?, ?, ?, ?, 1)
       ON DUPLICATE KEY UPDATE
       google_account_id = VALUES(google_account_id),
       google_location_id = VALUES(google_location_id),
       access_token = VALUES(access_token),
       refresh_token = VALUES(refresh_token),
       token_expires_at = VALUES(token_expires_at),
       is_connected = 1,
       updated_at = CURRENT_TIMESTAMP(3)`, [input.google_account_id, input.google_location_id, input.access_token, input.refresh_token, input.token_expires_at]);
        const insertId = Number(result.insertId);
        if (insertId) {
            const saved = await this.getById(insertId);
            if (saved)
                return saved;
        }
        const saved = await this.getActive();
        if (!saved)
            throw new Error('Google connection could not be loaded after saving');
        return saved;
    }
    async updateTokens(id, accessToken, expiresAt) {
        await pool.execute('UPDATE google_business_connections SET access_token = ?, token_expires_at = ?, updated_at = CURRENT_TIMESTAMP(3) WHERE id = ?', [accessToken, expiresAt, id]);
    }
    async selectLocation(accountId, locationId) {
        await pool.execute('UPDATE google_business_connections SET google_account_id = ?, google_location_id = ?, updated_at = CURRENT_TIMESTAMP(3) WHERE is_connected = 1', [accountId, locationId]);
    }
    async disconnect() {
        await pool.execute('UPDATE google_business_connections SET is_connected = 0, google_account_id = NULL, google_location_id = NULL, updated_at = CURRENT_TIMESTAMP(3) WHERE is_connected = 1');
    }
    async getById(id) {
        const rows = await selectRows('SELECT * FROM google_business_connections WHERE id = ?', [id]);
        return rows[0] ?? null;
    }
}
//# sourceMappingURL=GoogleBusinessConnectionRepository.js.map