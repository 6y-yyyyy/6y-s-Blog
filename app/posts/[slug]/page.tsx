import { notFound } from 'next/navigation';
import { findPublicPost, displayDate } from '@/server/content/posts';
import Markdown from '@/features/reading/markdown';
import { ReaderBack } from '@/features/reading/reading-navigation';
import PaperTransition from '@/features/reading/paper-transition';
export const dynamic = 'force-dynamic';
export async function generateMetadata({ params }: PageProps<'/posts/[slug]'>) {
  const post = await findPublicPost((await params).slug);
  return post ? { title: post.title } : { title: '找不到这页' };
}
export default async function PostPage({ params }: PageProps<'/posts/[slug]'>) {
  const post = await findPublicPost((await params).slug);
  if (!post) notFound();
  return (
    <section className="reader">
      <article className="reading-sheet">
        <ReaderBack />
        <time dateTime={post.published_at.toISOString()}>{displayDate(post.published_at)}</time>
        <h1>{post.title}</h1>
        <Markdown text={post.content} />
      </article>
      <PaperTransition />
    </section>
  );
}
