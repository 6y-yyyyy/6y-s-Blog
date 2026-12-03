import { randomUUID } from 'node:crypto';
import { database } from '@/server/db';

export const byteLimit = 5 * 1024 * 1024;
export function imageType(bytes: Buffer) {
  if (bytes.subarray(0, 8).equals(Buffer.from('89504e470d0a1a0a', 'hex'))) return 'image/png';
  if (bytes[0] === 255 && bytes[1] === 216 && bytes[2] === 255) return 'image/jpeg';
  if (bytes.toString('ascii', 0, 4) === 'RIFF' && bytes.toString('ascii', 8, 12) === 'WEBP')
    return 'image/webp';
}
export async function storeImage(draftKey: string, mime: string, bytes: Buffer) {
  const client = await database().connect();
  const id = randomUUID();
  try {
    await client.query('BEGIN');
    await client.query(
      "DELETE FROM post_media WHERE post_id IS NULL AND created_at < now() - interval '7 days'",
    );
    await client.query(
      'INSERT INTO post_media(id,object_key,mime,byte_size,draft_key) VALUES ($1,lo_from_bytea(0,$2),$3,$4,$5)',
      [id, bytes, mime, bytes.length, draftKey],
    );
    await client.query('COMMIT');
    return id;
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally {
    client.release();
  }
}
export async function readImage(id: string, owner: boolean) {
  return (
    await database().query<{ mime: string; bytes: Buffer }>(
      `SELECT m.mime,lo_get(m.object_key) AS bytes
    FROM post_media m LEFT JOIN posts p ON p.id=m.post_id
    WHERE m.id=$1 AND ($2 OR (p.status='published' AND p.published_at<=now()))`,
      [id, owner],
    )
  ).rows[0];
}
