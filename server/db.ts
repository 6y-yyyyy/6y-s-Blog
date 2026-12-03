import { Pool } from 'pg';

const runtime = globalThis as typeof globalThis & { blogDb?: Pool };

export function database(): Pool {
  if (!process.env.DATABASE_URL) throw new Error('请先配置 DATABASE_URL。');
  return runtime.blogDb ??= new Pool({
    connectionString: process.env.DATABASE_URL,
    max: 5,
    connectionTimeoutMillis: 5000,
    idleTimeoutMillis: 30000,
  });
}
