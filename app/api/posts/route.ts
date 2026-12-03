import { parseCursor, publicPage } from '@/server/content/posts';

export async function GET(request: Request) {
  const params = new URL(request.url).searchParams;
  const raw = params.get('before'),
    cursor = raw === null ? null : parseCursor(raw);
  const year = params.get('year');
  const headers = { 'Cache-Control': 'private, no-store' };
  if ((raw !== null && !cursor) || (year !== null && !/^[1-9]\d{3}$/.test(year)))
    return new Response(null, { status: 400, headers });
  return Response.json(await publicPage(cursor, year === null ? null : Number(year)), { headers });
}
