'use client';
import { useEffect, useState, type MouseEvent } from 'react';

export type ReturnPosition = { slug: string; top: number; scroll: number; pages: number };
type Entry = { source: string; path: string; x: number; y: number; at: number };
const entryKey = 'sixy-reading-entry';

export function rememberArticle(event: MouseEvent<HTMLAnchorElement>, slug: string, pages: number) {
  if (
    event.defaultPrevented ||
    event.button !== 0 ||
    event.metaKey ||
    event.ctrlKey ||
    event.altKey ||
    event.shiftKey
  )
    return;
  const anchor = event.currentTarget,
    rect = anchor.getBoundingClientRect();
  const position: ReturnPosition = { slug, top: rect.top, scroll: window.scrollY, pages };
  const entry: Entry = {
    source: location.pathname + location.search + location.hash,
    path: new URL(anchor.href).pathname,
    x: event.detail ? event.clientX : rect.left + rect.width / 2,
    y: event.detail ? event.clientY : rect.top + rect.height / 2,
    at: Date.now(),
  };
  try {
    history.replaceState({ ...history.state, readingPosition: position }, '');
    sessionStorage.setItem(entryKey, JSON.stringify(entry));
  } catch {
    /* The ordinary hyperlink remains usable when storage is unavailable. */
  }
}
export function takeEntry(): Entry | null {
  try {
    const raw = sessionStorage.getItem(entryKey);
    sessionStorage.removeItem(entryKey);
    if (!raw) return null;
    const entry = JSON.parse(raw) as Entry;
    const source = new URL(entry.source, location.origin);
    const ref = document.referrer ? new URL(document.referrer) : null;
    if (
      source.origin !== location.origin ||
      !['/', '/archive'].includes(source.pathname) ||
      source.pathname !== ref?.pathname ||
      ref.origin !== source.origin ||
      entry.path !== location.pathname ||
      Date.now() - entry.at > 60_000 ||
      !Number.isFinite(entry.x) ||
      !Number.isFinite(entry.y)
    )
      return null;
    history.replaceState({ ...history.state, readingSource: entry.source }, '');
    return entry;
  } catch {
    return null;
  }
}
export function refreshOnHistoryRestore(event: PageTransitionEvent) {
  if (event.persisted) location.reload();
}
export function ReaderBack() {
  const [source, setSource] = useState('/archive');
  useEffect(() => {
    setSource(history.state?.readingSource || '/archive');
    window.addEventListener('pageshow', refreshOnHistoryRestore);
    return () => window.removeEventListener('pageshow', refreshOnHistoryRestore);
  }, []);
  return (
    <a
      className="reading-back"
      href={source}
      onClick={(event) => {
        if (
          history.state?.readingSource &&
          history.length > 1 &&
          !event.ctrlKey &&
          !event.metaKey &&
          !event.shiftKey &&
          !event.altKey
        ) {
          event.preventDefault();
          history.back();
        }
      }}
    >
      ← Back
    </a>
  );
}
