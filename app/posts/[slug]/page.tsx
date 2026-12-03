import Link from 'next/link';
import { notFound } from 'next/navigation';
import { displayDate, findPublicPost } from '@/server/content/posts';
import Markdown from '@/features/reading/markdown';

export const dynamic = 'force-dynamic';

export default async function PostPage({ params }: PageProps<'/posts/[slug]'>) {
  const post = await findPublicPost((await params).slug);
  if (!post) notFound();
  return (
    <article className="page">
      <Link href="/archive">← Archive</Link>
      <h1>{post.title}</h1>
      <time dateTime={post.published_at.toISOString()}>{displayDate(post.published_at)}</time>
      <Markdown text={post.content} />
    </article>
  );
}
