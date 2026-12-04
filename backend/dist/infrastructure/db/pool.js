import mysql from 'mysql2/promise.js';
import { config } from '../../config/index.js';
export const pool = mysql.createPool({
    host: config.mysql.host,
    port: config.mysql.port,
    user: config.mysql.user,
    password: config.mysql.password,
    database: config.mysql.database,
    waitForConnections: true,
    connectionLimit: 10,
    queueLimit: 0,
    enableKeepAlive: true,
    keepAliveInitialDelay: 0,
});
function toExecuteValue(value) {
    if (value === null ||
        typeof value === 'string' ||
        typeof value === 'number' ||
        typeof value === 'bigint' ||
        typeof value === 'boolean' ||
        value instanceof Date ||
        (typeof Blob !== 'undefined' && value instanceof Blob) ||
        ArrayBuffer.isView(value)) {
        return value;
    }
    if (value instanceof ArrayBuffer)
        return new Uint8Array(value);
    if (Array.isArray(value))
        return value.map(toExecuteValue);
    if (typeof value === 'object' && value !== null) {
        const prototype = Object.getPrototypeOf(value);
        if (prototype !== Object.prototype && prototype !== null) {
            throw new TypeError('Unsupported object type in MySQL query parameters');
        }
        const normalized = {};
        for (const [key, nestedValue] of Object.entries(value)) {
            if (nestedValue !== undefined)
                normalized[key] = toExecuteValue(nestedValue);
        }
        return normalized;
    }
    throw new TypeError(`Unsupported MySQL query parameter type: ${typeof value}`);
}
export async function execute(sql, params) {
    return pool.execute(sql, params?.map(toExecuteValue));
}
export async function query(sql, params) {
    const [rows] = await execute(sql, params);
    return rows;
}
/** Execute SELECT and return rows (avoids mysql2 generic constraint). */
export async function selectRows(sql, params) {
    const [rows] = await execute(sql, params);
    return rows ?? [];
}
export async function getConnection() {
    return pool.getConnection();
}
//# sourceMappingURL=pool.js.map