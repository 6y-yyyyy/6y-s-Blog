'use server';
import { headers } from 'next/headers';
import { revalidatePath } from 'next/cache';
import { sameOrigin, session } from '@/server/auth/session';
import { writeArticle, deleteArticle, WriteError, type Write } from '@/server/content/manage-posts';

async function authorized() {
  return sameOrigin((await headers()).get('origin')) && !!(await session());
}
function failure(error: unknown) {
  if (!(error instanceof WriteError))
    console.error('Article write failed', error instanceof Error ? error.name : 'unknown');
  return {
    ok: false,
    error: error instanceof WriteError ? error.message : '保存操作失败，请稍后重试。',
  } as const;
}
export async function save(input: Write) {
  if (!(await authorized()))
    return { ok: false, error: '会话已失效，请在新标签登录后重试。' } as const;
  try {
    const saved = await writeArticle(input);
    revalidatePath('/');
    revalidatePath('/archive');
    revalidatePath('/posts/' + saved.slug);
    revalidatePath('/admin/posts');
    return { ok: true, saved } as const;
  } catch (error) {
    return failure(error);
  }
}
export async function remove(id: string, revision: number) {
  if (!(await authorized())) return { ok: false, error: '请重新登录。' } as const;
  try {
    await deleteArticle(id, revision);
    revalidatePath('/');
    revalidatePath('/archive');
    revalidatePath('/admin/posts');
    return { ok: true } as const;
  } catch (error) {
    return failure(error);
  }
}
