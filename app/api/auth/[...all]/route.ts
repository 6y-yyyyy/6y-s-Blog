import { auth, sameOrigin } from '@/server/auth/session';
import { database } from '@/server/db';

export async function POST(request: Request, { params }: RouteContext<'/api/auth/[...all]'>) {
  const path = (await params).all.join('/');
  if (!['sign-in/email', 'sign-out'].includes(path)) return new Response(null, { status: 404 });
  if (!sameOrigin(request.headers.get('origin'))) return new Response(null, { status: 403 });
  if (path === 'sign-in/email') {
    // Single-author site: a shared window also works behind a proxy without trusting forwarded IPs.
    const { rows } = await database().query(`INSERT INTO login_window AS w VALUES (true, now(), 1)
      ON CONFLICT (singleton) DO UPDATE SET
      attempts = CASE WHEN w.since <= now() - interval '1 minute' THEN 1 ELSE w.attempts + 1 END,
      since = CASE WHEN w.since <= now() - interval '1 minute' THEN now() ELSE w.since END
      RETURNING attempts`);
    if (rows[0].attempts > 20)
      return new Response(null, { status: 429, headers: { 'Retry-After': '60' } });
  }
  if (
    path === 'sign-out' &&
    request.headers.get('content-type')?.startsWith('application/x-www-form-urlencoded')
  ) {
    const response = await auth().handler(
      new Request(request.url, {
        method: 'POST',
        headers: {
          origin: request.headers.get('origin')!,
          cookie: request.headers.get('cookie') ?? '',
          'content-type': 'application/json',
        },
        body: '{}',
      }),
    );
    if (!response.ok) return response;
    const headers = new Headers({ location: '/admin/login', 'cache-control': 'no-store' });
    for (const cookie of response.headers.getSetCookie()) headers.append('set-cookie', cookie);
    return new Response(null, { status: 303, headers });
  }
  return auth().handler(request);
}
