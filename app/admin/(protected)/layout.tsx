import Link from 'next/link';
import { requireOwner } from '@/server/auth/session';

export const metadata = { title: '写作台', robots: { index: false } };
export const dynamic = 'force-dynamic';
export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  await requireOwner();
  return (
    <div className="studio">
      <aside>
        <h2>写作台</h2>
        <nav aria-label="后台导航">
          <Link href="/admin/posts">文章管理</Link>
          <a href="/admin/posts/new">新建文章</a>
          <span aria-disabled="true" title="站点设置将在 M6 开放">站点设置</span>
          <Link href="/">返回博客</Link>
        </nav>
        <form action="/api/auth/sign-out" method="post">
          <button>退出登录</button>
        </form>
      </aside>
      <div className="studio-body">{children}</div>
    </div>
  );
}
