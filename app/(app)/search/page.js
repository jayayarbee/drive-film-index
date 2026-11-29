import { getFilmTitles, getSeriesTitles } from '@/lib/data';
import LibrarySearch from '@/components/LibrarySearch';

export default async function LibrarySearchPage({ searchParams }) {
  const [{ q }, films, series] = await Promise.all([
    searchParams,
    getFilmTitles(),
    getSeriesTitles(),
  ]);
  const initialQuery = typeof q === 'string' ? q.trim().slice(0, 200) : '';
  const entries = [
    ...films.map((film) => ({ ...film, kind: 'Film', route: '/films' })),
    ...series.map(({ id, name, year }) => ({ id, title: name, year, kind: 'Series', route: '/series' })),
  ].sort((a, b) => a.title.localeCompare(b.title) || (a.year ?? 0) - (b.year ?? 0));

  return <LibrarySearch key={initialQuery} initialQuery={initialQuery} entries={entries} />;
}
