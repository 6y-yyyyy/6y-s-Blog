import { sameOrigin, session } from '@/server/auth/session';
import { uuid } from '@/server/content/manage-posts';
import { byteLimit, imageType, storeImage } from '@/server/media/storage';

export async function POST(request: Request) {
  if (!sameOrigin(request.headers.get('origin'))) return new Response(null, { status: 403 });
  if (!(await session())) return new Response(null, { status: 401 });
  const draftKey = new URL(request.url).searchParams.get('draft') ?? '';
  if (!uuid.test(draftKey) || !request.body) return new Response(null, { status: 400 });
  if (Number(request.headers.get('content-length')) > byteLimit)
    return new Response(null, { status: 413 });
  const reader = request.body.getReader(),
    chunks: Uint8Array[] = [];
  let size = 0;
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      size += value.length;
      if (size > byteLimit) {
        await reader.cancel();
        return new Response(null, { status: 413 });
      }
      chunks.push(value);
    }
  } finally {
    reader.releaseLock();
  }
  const bytes = Buffer.concat(chunks),
    mime = imageType(bytes);
  if (!mime) return new Response(null, { status: 415 });
  const id = await storeImage(draftKey, mime, bytes);
  return Response.json({ url: '/api/media/' + id }, { status: 201 });
}
