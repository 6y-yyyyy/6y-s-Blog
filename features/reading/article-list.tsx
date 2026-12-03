'use client';
import { useEffect, useLayoutEffect, useRef, useState, type MouseEvent } from 'react';
import type { ArticleRow, ArticlePage } from '@/server/content/posts';
import {
  rememberArticle,
  refreshOnHistoryRestore,
  type ReturnPosition,
} from './reading-navigation';

const months = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
];
const monthName = (day: string) => months[Number(day.slice(5, 7)) - 1];
type Props = {
  mode: 'timeline' | 'archive';
  initial: ArticlePage;
  years?: number[];
  year?: number | null;
};

export default function ArticleList({ mode, initial, years = [], year = null }: Props) {
  const [rows, setRows] = useState(initial.rows),
    [next, setNext] = useState(initial.next);
  const [active, setActive] = useState(0),
    [busy, setBusy] = useState(false),
    [error, setError] = useState(false);
  const [restore, setRestore] = useState<ReturnPosition | null>(null);
  const container = useRef<HTMLElement>(null),
    pages = useRef(1),
    request = useRef<AbortController | null>(null);
  const timeline = mode === 'timeline';
  useLayoutEffect(() => {
    const position = history.state?.readingPosition;
    if (position && typeof position.slug === 'string') setRestore(position);
    const reset = () => setRestore(null);
    const rememberViewport = () => {
      const previous: ReturnPosition | undefined = history.state?.readingPosition;
      if (!previous) return;
      const anchor = container.current?.querySelector<HTMLElement>('[data-slug="' + CSS.escape(previous.slug) + '"]');
      if (anchor) history.replaceState({...history.state, readingPosition: {
        slug: previous.slug, top: anchor.getBoundingClientRect().top, scroll: window.scrollY, pages: pages.current,
      }}, '');
    };
    window.addEventListener('pagehide', rememberViewport);
    window.addEventListener('pageshow', refreshOnHistoryRestore);
    window.addEventListener('wheel', reset, { passive: true });
    window.addEventListener('touchstart', reset, { passive: true });
    return () => {
      request.current?.abort();
      window.removeEventListener('pagehide', rememberViewport);
      window.removeEventListener('pageshow', refreshOnHistoryRestore);
      window.removeEventListener('wheel', reset);
      window.removeEventListener('touchstart', reset);
    };
  }, []);
  async function loadOlder() {
    if (request.current || !next) return;
    const controller = new AbortController();
    request.current = controller;
    setBusy(true);
    setError(false);
    try {
      const params = new URLSearchParams({ before: next });
      if (year) params.set('year', String(year));
      const res = await fetch('/api/posts?' + params, {
        signal: controller.signal,
        cache: 'no-store',
      });
      if (!res.ok) throw new Error();
      const page: ArticlePage = await res.json();
      setRows((old) => {
        const existing = new Set(old.map((r) => r.slug));
        return [...old, ...page.rows.filter((r) => !existing.has(r.slug))];
      });
      pages.current++;
      setNext(page.next);
    } catch {
      if (!controller.signal.aborted) setError(true);
    } finally {
      request.current = null;
      if (!controller.signal.aborted) setBusy(false);
    }
  }
  useLayoutEffect(() => {
    if (!restore || !container.current) return;
    const row = container.current.querySelector<HTMLAnchorElement>(
      '[data-slug="' + CSS.escape(restore.slug) + '"]',
    );
    if (!row && next && pages.current <= restore.pages && !error) {
      void loadOlder();
      return;
    }
    if (error) return;
    const frame = requestAnimationFrame(() => {
      if (row) {
        window.scrollBy(0, row.getBoundingClientRect().top - restore.top);
        row.focus({ preventScroll: true });
      } else window.scrollTo(0, restore.scroll);
      setRestore(null);
    });
    return () => cancelAnimationFrame(frame);
  }, [restore, rows, next, error]);
  useEffect(() => {
    const nodes = container.current?.querySelectorAll<HTMLAnchorElement>('a[data-slug]');
    if (!nodes?.length) return;
    let frame = 0;
    const update = () => {
      frame = 0;
      const line = innerHeight * 0.44;
      const middle = (i: number) => {
        const r = nodes[i].getBoundingClientRect();
        return r.top + r.height / 2;
      };
      let lo = 0,
        hi = nodes.length - 1;
      while (lo < hi) {
        const mid = (lo + hi) >> 1;
        if (middle(mid) < line) lo = mid + 1;
        else hi = mid;
      }
      setActive(
        lo > 0 && Math.abs(middle(lo - 1) - line) < Math.abs(middle(lo) - line) ? lo - 1 : lo,
      );
    };
    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };
    update();
    window.addEventListener('scroll', schedule, { passive: true });
    window.addEventListener('resize', schedule);
    const observer = new ResizeObserver(schedule);
    observer.observe(container.current!);
    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
      window.removeEventListener('scroll', schedule);
      window.removeEventListener('resize', schedule);
    };
  }, [rows]);
  const current = rows[active] ?? rows[0];
  function rowLink(row: ArticleRow) {
    return (
      <a
        data-slug={row.slug}
        className={'chron-entry' + (row === current ? ' current' : '')}
        href={'/posts/' + encodeURIComponent(row.slug)}
        onClick={(event) => rememberArticle(event, row.slug, pages.current)}
      >
        <time dateTime={row.day}>{row.day.slice(5).replace('-', '.')}</time>
        <span>{row.title}</span>
      </a>
    );
  }
  const byMonth = new Map<string, ArticleRow[]>();
  if (!timeline)
    for (const row of rows) {
      const k = row.day.slice(0, 7);
      if (!byMonth.has(k)) byMonth.set(k, []);
      byMonth.get(k)!.push(row);
    }
  function jumpYear(event: MouseEvent<HTMLAnchorElement>, y: number) {
    const anchor = document.getElementById('year-' + y);
    if (anchor && !event.metaKey && !event.ctrlKey && !event.altKey && !event.shiftKey) {
      event.preventDefault();
      anchor.scrollIntoView();
      anchor.focus({ preventScroll: true });
    }
  }
  const more = new URLSearchParams();
  if (next) more.set('before', next);
  if (year) more.set('year', String(year));
  return (
    <section
      ref={container}
      id="articles"
      aria-label={timeline ? '文章时间轴' : '文章归档'}
      className={'chronicle ' + mode}
    >
      {timeline && <h2 className="visually-hidden">文章时间轴</h2>}
      {current && (
        <aside className="period-index">
          {timeline ? (
            <div className="period" aria-hidden="true">
              <span>{current.day.slice(0, 4)}</span>
              <i lang="en">{monthName(current.day)}</i>
            </div>
          ) : (
            <nav aria-label="按年份浏览">
              {years.map((y) => (
                <a
                  key={y}
                  aria-current={String(y) === current.day.slice(0, 4) ? 'date' : undefined}
                  href={'/archive?year=' + y + '#year-' + y}
                  onClick={(e) => jumpYear(e, y)}
                >
                  {y}
                </a>
              ))}
            </nav>
          )}
        </aside>
      )}
      <div className="chron-records">
        {rows.length === 0 ? (
          <p>还没有公开文章。</p>
        ) : timeline ? (
          <ol className="chron-rail">
            {rows.map((row) => (
              <li key={row.slug}>{rowLink(row)}</li>
            ))}
          </ol>
        ) : (
          Array.from(byMonth, ([key, items], index) => {
            const y = key.slice(0, 4),
              first = index === 0 || rows[rows.indexOf(items[0]) - 1]?.day.slice(0, 4) !== y;
            return (
              <section key={key} className="archive-month">
                {first && (
                  <h2 id={'year-' + y} tabIndex={-1}>
                    {y}
                  </h2>
                )}
                <h3 lang="en">{monthName(items[0].day)}</h3>
                <ul>
                  {items.map((row) => (
                    <li key={row.slug}>{rowLink(row)}</li>
                  ))}
                </ul>
              </section>
            );
          })
        )}
        {next && (
          <a
            className="older"
            href={'?' + more + '#articles'}
            aria-disabled={busy}
            onClick={(e) => {
              if (e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return;
              e.preventDefault();
              void loadOlder();
            }}
          >
            {busy ? '加载中…' : error ? '重试加载' : '加载更早的文章'}
          </a>
        )}
        {error && <p role="status">文章暂时未能加载。</p>}
      </div>
    </section>
  );
}
