import Link from 'next/link';

export default function NotFound() {
  return <section className="page"><h1>找不到这页</h1><p>这里没有可供阅读的公开内容。</p><Link href="/archive">返回文章归档</Link></section>;
}
