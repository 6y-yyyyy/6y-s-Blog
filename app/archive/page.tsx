import ArticleList from '@/features/reading/article-list';
import { publicPage, publicYears, parseCursor } from '@/server/content/posts';
export const dynamic = 'force-dynamic';
export const metadata = { title: 'Archive' };
export default async function Archive({ searchParams }: PageProps<'/archive'>) {
  const { year: raw, before } = await searchParams;
  const year = typeof raw === 'string' && /^[1-9]\d{3}$/.test(raw) ? Number(raw) : null;
  const [page, years] = await Promise.all([
    publicPage(typeof before === 'string' ? parseCursor(before) : null, year),
    publicYears(),
  ]);
  return (
    <div className="archive-page">
      <h1 lang="en">Archive</h1>
      <ArticleList
        key={String(year) + '/' + String(before)}
        mode="archive"
        initial={page}
        years={years}
        year={year}
      />
    </div>
  );
}
