import Link from 'next/link';
import { displayDate, recentPosts } from '@/server/content/posts';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Archive' };

export default async function Archive() {
  const posts = await recentPosts();
  return (
    <section className="page">
      <h1 lang="en">Archive</h1>
      {posts.length === 0 ? <p>还没有公开文章。</p> :
        <ul className="post-list">{posts.map(post =>
          <li key={post.slug}><time dateTime={post.published_at.toISOString()}>{displayDate(post.published_at)}</time>
            <Link href={'/posts/' + encodeURIComponent(post.slug)}>{post.title}</Link></li>
        )}</ul>}
    </section>
  );
}
