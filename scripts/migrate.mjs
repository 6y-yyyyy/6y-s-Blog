import { createHash } from 'node:crypto';
import { readdir, readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import nextEnv from '@next/env';
import pg from 'pg';

nextEnv.loadEnvConfig(process.cwd(), process.env.NODE_ENV !== 'production');
if (!process.env.DATABASE_URL) throw new Error('请先配置 DATABASE_URL。');
const directory = fileURLToPath(new URL('../db/migrations/', import.meta.url));
const files = (await readdir(directory)).filter(name => /^\d+_[a-z0-9_]+\.sql$/.test(name)).sort();
const client = new pg.Client({ connectionString: process.env.DATABASE_URL, connectionTimeoutMillis: 5000 });
await client.connect();
try {
  await client.query('BEGIN');
  await client.query('SELECT pg_advisory_xact_lock(620240001)');
  await client.query(`CREATE TABLE IF NOT EXISTS schema_migrations (
    name text PRIMARY KEY, checksum text NOT NULL, applied_at timestamptz NOT NULL DEFAULT now()
  )`);
  const { rows } = await client.query('SELECT name, checksum FROM schema_migrations ORDER BY name');
  for (const [index, applied] of rows.entries()) {
    if (files[index] !== applied.name) throw new Error('迁移历史与当前目录不一致，请检查已有版本。');
  }
  for (const [index, name] of files.entries()) {
    const sql = await readFile(new URL('../db/migrations/' + name, import.meta.url), 'utf8');
    const checksum = createHash('sha256').update(sql.replace(/\r\n/g, '\n')).digest('hex');
    if (rows[index]) {
      if (rows[index].checksum !== checksum) throw new Error('已执行的迁移有改动：' + name);
      continue;
    }
    await client.query(sql);
    await client.query('INSERT INTO schema_migrations (name, checksum) VALUES ($1, $2)', [name, checksum]);
  }
  await client.query('COMMIT');
  console.log('迁移完成，本次应用 ' + (files.length - rows.length) + ' 项。');
} catch (error) {
  await client.query('ROLLBACK');
  throw error;
} finally {
  await client.end();
}
