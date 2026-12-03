import ArticleList from '@/features/reading/article-list';
import { parseCursor, publicPage } from '@/server/content/posts';
export const dynamic = 'force-dynamic';
export default async function Home({ searchParams }: PageProps<'/'>) {
  const before = (await searchParams).before;
  const page = await publicPage(typeof before === 'string' ? parseCursor(before) : null);
  return (
    <>
      <section className="cover" aria-label="首页">
        <h1 lang="en">
          An ordinary
          <br />
          student in the AI era.
        </h1>
        <a className="cover-link" href="#articles" lang="en">
          SCROLL TO EXPLORE
        </a>
      </section>
      <ArticleList initial={page} mode="timeline" />
    </>
  );
}
