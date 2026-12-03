import type { Metadata } from 'next';
import Link from 'next/link';
import './globals.css';

export const metadata: Metadata = {
  title: { default: "6y's Blog", template: "%s · 6y's Blog" },
  description: '一个计算机专业学生在 AI 时代的学习与生活记录。',
};

export default function Layout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="zh-CN">
      <body>
        <a className="skip" href="#content">跳到正文</a>
        <header className="masthead">
          <Link className="brand" href="/">6y's Blog</Link>
          <nav aria-label="站点导航">
            <Link href="/archive">Archive</Link>
            <Link href="/about">About</Link>
            <Link href="/versions">Updates</Link>
          </nav>
        </header>
        <main id="content">{children}</main>
      </body>
    </html>
  );
}
