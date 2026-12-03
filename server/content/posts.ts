import { database } from '@/server/db';

interface PostSummary {
  slug: string;
  title: string;
  published_at: Date;
}
interface Post extends PostSummary {
  content: string;
}

const visible = "status = 'published' AND published_at <= now()";

export async function recentPosts(): Promise<PostSummary[]> {
  const { rows } = await database().query<PostSummary>(
    `SELECT slug, title, published_at FROM posts WHERE ${visible}
     ORDER BY published_at DESC, id DESC LIMIT 50`
  );
  return rows;
}

export async function findPublicPost(slug: string): Promise<Post | undefined> {
  const { rows } = await database().query<Post>(
    `SELECT slug, title, published_at, content FROM posts WHERE ${visible} AND slug = $1`, [slug]
  );
  return rows[0];
}

export function displayDate(date: Date): string {
  return new Intl.DateTimeFormat('zh-CN', {
    year: 'numeric', month: '2-digit', day: '2-digit', timeZone: 'Asia/Shanghai',
  }).format(date);
}
