import { createHash } from 'node:crypto';
import { database } from '@/server/db';

export const statuses = ['draft', 'published', 'private'] as const;
export type Status = (typeof statuses)[number];
export type Article = {
  id: string;
  slug: string;
  title: string;
  content: string;
  status: Status;
  publishedAt: string | null;
  revision: number;
};
export type Write = {
  id: string | null;
  revision: number;
  draftKey: string;
  operation: string;
  title: string;
  content: string;
  status: Status;
  publishedAt: string | null;
};
export type Saved = Pick<Article, 'id' | 'slug' | 'revision' | 'publishedAt' | 'status'>;
export class WriteError extends Error {}
export const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
export function validId(id: unknown): id is string {
  return typeof id === 'string' && /^[1-9]\d{0,18}$/.test(id) && BigInt(id) <= 9223372036854775807n;
}

export async function listArticles(status?: Status) {
  return (
    await database().query<{
      id: string;
      title: string;
      status: Status;
      created_at: Date;
      published_at: Date | null;
    }>(
      `SELECT id,title,status,created_at,published_at FROM posts
     WHERE ($1::text IS NULL OR status=$1) ORDER BY updated_at DESC,id DESC`,
      [status ?? null],
    )
  ).rows;
}
export async function readArticle(id: string): Promise<Article | undefined> {
  if (!validId(id)) return;
  const row = (
    await database().query(
      'SELECT id,slug,title,content,status,published_at,revision FROM posts WHERE id=$1',
      [id],
    )
  ).rows[0];
  if (row)
    return {
      id: row.id,
      slug: row.slug,
      title: row.title,
      content: row.content,
      status: row.status,
      revision: row.revision,
      publishedAt: row.published_at?.toISOString() ?? null,
    };
}

export async function writeArticle(input: Write): Promise<Saved> {
  if (
    !input ||
    !uuid.test(input.operation) ||
    !uuid.test(input.draftKey) ||
    (input.id !== null && !validId(input.id)) ||
    !Number.isSafeInteger(input.revision) ||
    !statuses.includes(input.status) ||
    typeof input.title !== 'string' ||
    typeof input.content !== 'string'
  )
    throw new WriteError('提交参数无效，请重新打开编辑器。');
  const title = input.title.trim();
  if (!title || title.length > 240) throw new WriteError('请填写 1–240 字的标题。');
  if (Buffer.byteLength(input.content) > 512 * 1024) throw new WriteError('单篇正文限 512 KiB。');
  if (input.status === 'published' && !input.content.trim())
    throw new WriteError('发布前请填写正文。');
  if (
    input.publishedAt !== null &&
    (typeof input.publishedAt !== 'string' || !Number.isFinite(Date.parse(input.publishedAt)))
  )
    throw new WriteError('发布时间无效。');
  const signature = createHash('sha256').update(JSON.stringify(input)).digest('hex');
  const client = await database().connect();
  try {
    await client.query('BEGIN');
    await client.query('SELECT pg_advisory_xact_lock(hashtextextended($1,0))', [input.operation]);
    const replay = (
      await client.query('SELECT signature,result FROM post_writes WHERE operation=$1', [
        input.operation,
      ])
    ).rows[0];
    if (replay) {
      if (replay.signature !== signature) throw new WriteError('这次提交标识已使用，请重新保存。');
      await client.query('COMMIT');
      return replay.result;
    }
    const values = [title, input.content, input.status, input.publishedAt];
    const result = input.id
      ? await client.query(
          `UPDATE posts SET title=$1,content=$2,status=$3,published_at=COALESCE($4::timestamptz,
          CASE WHEN $3='published' THEN COALESCE(published_at,now()) END),updated_at=now(),revision=revision+1
          WHERE id=$5 AND revision=$6 RETURNING id,slug,revision,published_at,status`,
          [...values, input.id, input.revision],
        )
      : await client.query(
          `INSERT INTO posts(title,content,status,published_at,slug)
          VALUES ($1,$2,$3,COALESCE($4::timestamptz,CASE WHEN $3='published' THEN now() END),$5)
          ON CONFLICT(slug) DO NOTHING RETURNING id,slug,revision,published_at,status`,
          [...values, input.draftKey],
        );
    const row = result.rows[0];
    if (!row)
      throw new WriteError('文章已被修改或删除。当前输入已保留，请另开窗口查看最新版后合并。');
    const ids = Array.from(
      input.content.matchAll(/\/api\/media\/([\da-f-]{36})/gi),
      (m) => m[1],
    ).filter((id) => uuid.test(id));
    await client.query(
      'UPDATE post_media SET post_id=$1,draft_key=NULL WHERE draft_key=$2 AND id=ANY($3::uuid[])',
      [row.id, input.draftKey, ids],
    );
    const saved: Saved = {
      id: row.id,
      slug: row.slug,
      revision: row.revision,
      status: row.status,
      publishedAt: row.published_at?.toISOString() ?? null,
    };
    await client.query('INSERT INTO post_writes(operation,signature,result) VALUES ($1,$2,$3)', [
      input.operation,
      signature,
      saved,
    ]);
    await client.query('COMMIT');
    return saved;
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally {
    client.release();
  }
}
export async function deleteArticle(id: string, revision: number) {
  if (!validId(id) || !Number.isSafeInteger(revision)) throw new WriteError('文章标识无效。');
  const result = await database().query('DELETE FROM posts WHERE id=$1 AND revision=$2', [
    id,
    revision,
  ]);
  if (!result.rowCount) throw new WriteError('文章已被修改或删除，请刷新后核对。');
}
