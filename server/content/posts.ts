import { cache } from 'react';
import { database } from '@/server/db';

export type ArticleRow = { slug: string; title: string; day: string };
export type ArticlePage = { rows: ArticleRow[]; next: string | null };
type Cursor = { stamp: string; id: string };
const visible = "status = 'published' AND published_at <= now()";
const pageSize = 50;

// PostgreSQL timestamps retain six fractional digits; JavaScript Date would truncate the cursor.
export function parseCursor(value: string): Cursor | null {
  const match = /^(\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{6}Z)~([1-9]\d{0,18})$/.exec(value);
  if (!match || match[1].startsWith('0000') || BigInt(match[2]) > 9223372036854775807n) return null;
  const date = new Date(match[1]);
  if (Number.isNaN(date.valueOf()) || date.toISOString().slice(0, 23) !== match[1].slice(0, 23))
    return null;
  return { stamp: match[1], id: match[2] };
}

export async function publicPage(
  cursor: Cursor | null = null,
  year: number | null = null,
): Promise<ArticlePage> {
  const { rows } = await database().query<ArticleRow & { id: string; stamp: string }>(
    `
    SELECT id, slug, title, to_char(published_at AT TIME ZONE 'Asia/Shanghai','YYYY-MM-DD') AS day,
      to_char(published_at AT TIME ZONE 'UTC','YYYY-MM-DD"T"HH24:MI:SS.US"Z"') AS stamp
    FROM posts WHERE ${visible}
      AND ($1::timestamptz IS NULL OR (published_at,id) < ($1::timestamptz,$2::bigint))
      AND ($3::int IS NULL OR published_at < make_timestamptz($3+1,1,1,0,0,0,'Asia/Shanghai'))
    ORDER BY published_at DESC,id DESC LIMIT $4`,
    [cursor?.stamp ?? null, cursor?.id ?? null, year, pageSize + 1],
  );
  const displayed = rows.slice(0, pageSize),
    last = displayed.at(-1);
  return {
    rows: displayed.map(({ slug, title, day }) => ({ slug, title, day })),
    next: rows.length > pageSize && last ? last.stamp + '~' + last.id : null,
  };
}
export async function publicYears(): Promise<number[]> {
  const { rows } = await database().query<{ year: number }>(
    `SELECT DISTINCT EXTRACT(YEAR FROM published_at AT TIME ZONE 'Asia/Shanghai')::int AS year FROM posts WHERE ${visible} ORDER BY year DESC`,
  );
  return rows.map((row) => row.year);
}
export const findPublicPost = cache(async (slug: string) => {
  const { rows } = await database().query<{
    slug: string;
    title: string;
    published_at: Date;
    content: string;
  }>(`SELECT slug,title,published_at,content FROM posts WHERE ${visible} AND slug=$1`, [slug]);
  return rows[0];
});
export function displayDate(date: Date): string {
  return new Intl.DateTimeFormat('zh-CN', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    timeZone: 'Asia/Shanghai',
  }).format(date);
}
