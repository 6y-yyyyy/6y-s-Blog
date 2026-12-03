import { session } from '@/server/auth/session';
import { uuid } from '@/server/content/manage-posts';
import { readImage } from '@/server/media/storage';

export async function GET(_req: Request, { params }: RouteContext<'/api/media/[id]'>) {
  const { id } = await params;
  const headers = new Headers({
    'Cache-Control': 'private, no-store',
    Vary: 'Cookie',
    'X-Content-Type-Options': 'nosniff',
  });
  const item = uuid.test(id) ? await readImage(id, !!(await session())) : undefined;
  if (!item) return new Response(null, { status: 404, headers });
  headers.set('Content-Type', item.mime);
  return new Response(new Uint8Array(item.bytes), { headers });
}
