import nextEnv from '@next/env';
import pg from 'pg';
import { randomUUID } from 'node:crypto';
import { hashPassword } from 'better-auth/crypto';

nextEnv.loadEnvConfig(process.cwd(), process.env.NODE_ENV !== 'production');
const email = process.env.BLOG_ADMIN_EMAIL?.trim().toLowerCase();
const password = process.env.BLOG_ADMIN_PASSWORD;
if (
  !email ||
  !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ||
  !password ||
  password.length < 12 ||
  password.length > 128
)
  throw new Error('请提供有效的 BLOG_ADMIN_EMAIL 与 12–128 字符的 BLOG_ADMIN_PASSWORD。');
if (!process.env.DATABASE_URL) throw new Error('请配置 DATABASE_URL。');
const client = new pg.Client({ connectionString: process.env.DATABASE_URL });
await client.connect();
try {
  await client.query('BEGIN');
  await client.query('LOCK TABLE "user" IN EXCLUSIVE MODE');
  const owner = (await client.query('SELECT email FROM "user" LIMIT 1')).rows[0];
  if (owner && owner.email !== email) throw new Error('此库已配置其他博主。');
  if (!owner) {
    const id = randomUUID();
    const digest = await hashPassword(password);
    await client.query('INSERT INTO "user"(id,name,email,"emailVerified") VALUES ($1,$2,$3,true)', [
      id,
      '6y',
      email,
    ]);
    await client.query(
      'INSERT INTO account(id,"accountId","providerId","userId",password) VALUES($1,$2,$3,$2,$4)',
      [randomUUID(), id, 'credential', digest],
    );
  }
  await client.query('COMMIT');
  console.log(owner ? '账号已存在，保留原密码。' : '博主账号已建立。');
} catch (error) {
  await client.query('ROLLBACK');
  throw error;
} finally {
  await client.end();
}
