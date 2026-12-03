import { randomUUID } from 'node:crypto';
import { notFound } from 'next/navigation';
import { requireOwner } from '@/server/auth/session';
import { readArticle } from '@/server/content/manage-posts';
import PostEditor from '@/features/admin/post-editor';

export default async function EditArticle({ params }: PageProps<'/admin/posts/[id]/edit'>) {
  await requireOwner();
  const article = await readArticle((await params).id);
  if (!article) notFound();
  return <PostEditor key={article.id} initial={article} draftKey={randomUUID()} />;
}
