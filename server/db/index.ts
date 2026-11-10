import { drizzle } from 'drizzle-orm/node-postgres';
import pg from 'pg';
import * as schema from './schema';

const globalForDb = globalThis as unknown as {
  pgPool: pg.Pool | undefined;
};

function getConnectionString(): string {
  try {
    const config = useRuntimeConfig();
    if (config.databaseUrl) return config.databaseUrl;
  } catch {
    // Fallback to process.env when running outside Nitro runtime (e.g., CLI seed script)
  }

  const envUrl = process.env.DATABASE_URL;
  if (!envUrl) {
    throw new Error('متغیر محیطی DATABASE_URL در فایل .env تعریف نشده است!');
  }
  return envUrl;
}

const pool =
  globalForDb.pgPool ??
  new pg.Pool({
    connectionString: getConnectionString(),
    max: 10,
    idleTimeoutMillis: 30000,
    connectionTimeoutMillis: 5000,
  });

if (process.env.NODE_ENV !== 'production') {
  globalForDb.pgPool = pool;
}

export const db = drizzle(pool, { schema });
export type DbClient = typeof db;
export type DbTransaction = Parameters<Parameters<typeof db.transaction>[0]>[0];
