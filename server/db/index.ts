import { drizzle } from 'drizzle-orm/node-postgres';
import pg from 'pg';
import * as schema from './schema';
import { resolveServerConfig } from '../utils/db-helpers';

const globalForDb = globalThis as unknown as {
  pgPool: pg.Pool | undefined;
};

function getConnectionString(): string {
  const { databaseUrl } = resolveServerConfig();
  if (!databaseUrl) {
    throw new Error('متغیر محیطی DATABASE_URL در فایل .env تعریف نشده است!');
  }

  if (
    databaseUrl.includes('sslmode=') &&
    !databaseUrl.includes('uselibpqcompat=') &&
    !databaseUrl.includes('sslmode=verify-full')
  ) {
    const separator = databaseUrl.includes('?') ? '&' : '?';
    return `${databaseUrl}${separator}uselibpqcompat=true`;
  }

  return databaseUrl;
}

export const pool =
  globalForDb.pgPool ??
  new pg.Pool({
    connectionString: getConnectionString(),
    max: 10,
    idleTimeoutMillis: 30000,
    connectionTimeoutMillis: 30000,
    keepAlive: true,
  });

if (process.env.NODE_ENV !== 'production') {
  globalForDb.pgPool = pool;
}

export const db = drizzle(pool, { schema });
export type DbClient = typeof db;
export type DbTransaction = Parameters<Parameters<typeof db.transaction>[0]>[0];
