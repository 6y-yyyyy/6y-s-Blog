import { betterAuth } from 'better-auth';
import { headers } from 'next/headers';
import { redirect } from 'next/navigation';
import { database } from '@/server/db';

function configure() {
  const url = new URL(process.env.BETTER_AUTH_URL ?? '');
  const local = ['localhost', '127.0.0.1', '[::1]'].includes(url.hostname);
  if (url.protocol !== 'https:' && !(local && url.protocol === 'http:'))
    throw new Error('管理端需要 HTTPS。');
  const secret = process.env.BETTER_AUTH_SECRET;
  if (!secret || secret.length < 32) throw new Error('请配置至少 32 字符的 BETTER_AUTH_SECRET。');
  return betterAuth({
    appName: "6y's Blog",
    baseURL: url.origin,
    secret,
    database: database(),
    emailAndPassword: { enabled: true, disableSignUp: true },
    session: { expiresIn: 60 * 60 * 24, cookieCache: { enabled: false } },
    advanced: { useSecureCookies: url.protocol === 'https:', cookiePrefix: 'sixy-blog' },
  });
}
let instance: ReturnType<typeof configure> | undefined;
export function auth() {
  return (instance ??= configure());
}
export async function session() {
  return auth().api.getSession({ headers: await headers() });
}
export async function requireOwner() {
  const owner = await session();
  if (!owner) redirect('/admin/login');
  return owner;
}
export function sameOrigin(origin: string | null) {
  return !!origin && origin === new URL(process.env.BETTER_AUTH_URL!).origin;
}
