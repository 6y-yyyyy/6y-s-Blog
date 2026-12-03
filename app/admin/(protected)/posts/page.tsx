import Link from 'next/link';
import { requireOwner } from '@/server/auth/session';
import { listArticles, statuses } from '@/server/content/manage-posts';
import { displayDate } from '@/server/content/posts';

const labels = { draft: '草稿', published: '已发布', private: '私密' };
export default async function PostList({ searchParams }: PageProps<'/admin/posts'>) {
  await requireOwner();
  const selected = (await searchParams).status;
  const filter = statuses.find((value) => value === selected);
  const posts = await listArticles(filter);
  return (
    <section>
      <h1>文章管理</h1>
      <nav aria-label="筛选文章" className="filters">
        <Link href="/admin/posts" aria-current={!filter ? 'page' : undefined}>
          全部
        </Link>
        {statuses.map((s) => (
          <Link
            key={s}
            aria-current={s === filter ? 'page' : undefined}
            href={'/admin/posts?status=' + s}
          >
            {labels[s]}
          </Link>
        ))}
      </nav>
      {posts.length === 0 ? (
        <p>这里还没有文章。</p>
      ) : (
        <ul className="entries">
          {posts.map((post) => (
            <li key={post.id}>
              <a href={'/admin/posts/' + post.id + '/edit'}>{post.title}</a>
              <span>{labels[post.status]}</span>
              <time>{displayDate(post.published_at ?? post.created_at)}</time>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
