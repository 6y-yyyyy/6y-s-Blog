import Link from 'next/link';
import { displayDate, recentPosts } from '@/server/content/posts';

export const dynamic = 'force-dynamic';

export default async function Home() {
  const posts = await recentPosts();
  return (
    <>
    <section className="cover" aria-label="首页">
      <h1 lang="en">An ordinary<br />student in the AI era.</h1>
      <a className="cover-link" href="#articles" lang="en">SCROLL TO EXPLORE</a>
    </section>
    <section className="page" id="articles" aria-labelledby="articles-heading">
      <h2 id="articles-heading">文章</h2>
      {posts.length === 0 ? <p>还没有公开文章。</p> :
        <ul className="post-list">{posts.map(post =>
          <li key={post.slug}><time dateTime={post.published_at.toISOString()}>{displayDate(post.published_at)}</time>
            <Link href={'/posts/' + encodeURIComponent(post.slug)}>{post.title}</Link></li>
        )}</ul>}
    </section>
    </>
  );
}
