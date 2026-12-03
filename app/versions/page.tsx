export const metadata = { title: 'Updates' };

export default function Versions() {
  return (
    <section className="page versions">
      <h1 lang="en">Updates</h1>
      <article className="version-entry">
        <time dateTime="2026-12-03">2026 年 12 月 3 日</time>
        <div>
          <p>完成写作台、文章时间轴和按月归档。</p>
          <p>加入文章展开动效，读完返回时可回到原来的位置。</p>
        </div>
      </article>
    </section>
  );
}
