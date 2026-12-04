import mysql from 'mysql2/promise.js';
import type { ExecuteValues } from 'mysql2';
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

function toExecuteValue(value: unknown): ExecuteValues {
  if (
    value === null ||
    typeof value === 'string' ||
    typeof value === 'number' ||
    typeof value === 'bigint' ||
    typeof value === 'boolean' ||
    value instanceof Date ||
    (typeof Blob !== 'undefined' && value instanceof Blob) ||
    ArrayBuffer.isView(value)
  ) {
    return value;
  }

  if (value instanceof ArrayBuffer) return new Uint8Array(value);

  if (Array.isArray(value)) return value.map(toExecuteValue);

  if (typeof value === 'object' && value !== null) {
    const prototype = Object.getPrototypeOf(value);
    if (prototype !== Object.prototype && prototype !== null) {
      throw new TypeError('Unsupported object type in MySQL query parameters');
    }

    const normalized: Record<string, ExecuteValues> = {};
    for (const [key, nestedValue] of Object.entries(value)) {
      if (nestedValue !== undefined) normalized[key] = toExecuteValue(nestedValue);
    }
    return normalized;
  }

  throw new TypeError(`Unsupported MySQL query parameter type: ${typeof value}`);
}

export async function execute(sql: string, params?: unknown[]) {
  return pool.execute(sql, params?.map(toExecuteValue));
}

export async function query<T = unknown>(sql: string, params?: unknown[]): Promise<T> {
  const [rows] = await execute(sql, params);
  return rows as T;
}

/** Execute SELECT and return rows (avoids mysql2 generic constraint). */
export async function selectRows<T = Record<string, unknown>>(
  sql: string,
  params?: unknown[]
): Promise<T[]> {
  const [rows] = await execute(sql, params);
  return ((rows as unknown) as T[]) ?? [];
}

export async function getConnection() {
  return pool.getConnection();
}
