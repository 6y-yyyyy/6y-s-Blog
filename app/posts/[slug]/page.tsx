import Link from 'next/link';
import { notFound } from 'next/navigation';
import { displayDate, findPublicPost } from '@/server/content/posts';

export const dynamic = 'force-dynamic';

export default async function PostPage({ params }: PageProps<'/posts/[slug]'>) {
  const { slug } = await params;
  const post = await findPublicPost(slug);
  if (!post) notFound();
  return (
    <article className="page">
      <Link href="/archive">← Archive</Link>
      <h1>{post.title}</h1>
      <time dateTime={post.published_at.toISOString()}>{displayDate(post.published_at)}</time>
      <div className="plain-text">{post.content}</div>
    </article>
  );
}
