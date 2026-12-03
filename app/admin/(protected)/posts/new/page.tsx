import { randomUUID } from 'node:crypto';
import { requireOwner } from '@/server/auth/session';
import PostEditor from '@/features/admin/post-editor';

export default async function NewArticle() {
  await requireOwner();
  return <PostEditor draftKey={randomUUID()} />;
}
