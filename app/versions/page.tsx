export const metadata = { title: '版本' };

export default function Versions() {
  return (
    <section className="page versions">
      <h1>版本</h1>
      <article className="version-entry">
        <time dateTime="2026-12-03">2026 年 12 月 3 日</time>
        <div>
          <h2>从写作到阅读</h2>
          <p>今天把写一篇文章、发布它，再从首页点开读完的过程连了起来。</p>
          <dl>
            <dt>写作台</dt>
            <dd>登录后可以用 Markdown 写草稿、插入图片、预览排版。发布后文章就会出现在首页和归档里，也可以随时撤回。</dd>
            <dt>文章时间轴</dt>
            <dd>沿着首页往下读，左侧的年月会跟着文章变化。想找某个月的旧文，可以直接去 Archive 按年月翻。</dd>
            <dt>阅读体验</dt>
            <dd>点开标题，一张有折痕的纸会在眼前展开。读完返回，刚才那篇文章还在原来的位置。用键盘选文章时，标题下的一条细线会提示当前位置。</dd>
            <dt>设计进度</dt>
            <dd>开屏标签堆满后一起崩塌、首页标题里轻轻跃起的 AI，还有可以拉灯绳的书桌，都已定下原型。接下来先把开屏和首页动效接入站点，再做书桌。</dd>
          </dl>
        </div>
      </article>
    </section>
  );
}
