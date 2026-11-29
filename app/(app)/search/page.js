import Link from 'next/link';
import { getFilmsOnly, getSeriesTitles } from '@/lib/data';

export default async function LibrarySearchPage({ searchParams }) {
  const { q } = await searchParams;
  const query = typeof q === 'string' ? q.trim().slice(0, 200) : '';
  let results = [];
  if (query) {
    const [films, series] = await Promise.all([getFilmsOnly(), getSeriesTitles()]);
    const terms = query.toLowerCase().split(/\s+/);
    results = [
      ...films.map(({ id, title, year }) => ({ id, title, year, kind: 'Film', route: '/films' })),
      ...series.map(({ id, name, year }) => ({ id, title: name, year, kind: 'Series', route: '/series' })),
    ].filter(({ title, year }) => {
      const text = `${title} ${year ?? ''}`.toLowerCase();
      return terms.every((term) => text.includes(term));
    }).sort((a, b) => a.title.localeCompare(b.title) || (a.year ?? 0) - (b.year ?? 0));
  }

  return (
    <div className="space-y-4">
      <h1 className="font-display text-2xl font-bold">Search library</h1>
      <form action="/search" className="flex gap-2">
        <input name="q" aria-label="Search films and series" defaultValue={query} maxLength={200} placeholder="Search films and series…" className="min-w-0 flex-1 rounded-md border border-border bg-bg2 px-3 py-2 text-sm" />
        <button type="submit" className="shrink-0 rounded-md border border-border px-3 py-2 text-sm hover:bg-bg3">Search</button>
      </form>
      {query && (results.length > 0 ? (
        <ul className="divide-y divide-border rounded-lg border border-border bg-bg2">
          {results.map(({ id, title, year, kind, route }) => (
            <li key={`${kind}-${id}`}>
              <Link href={`${route}?item=${encodeURIComponent(id)}`} className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1 px-4 py-3 text-sm hover:bg-bg3">
                <span className="min-w-0 break-words font-medium">{title}</span>
                <span className="text-xs text-muted">{[kind, year].filter(Boolean).join(' · ')}</span>
              </Link>
            </li>
          ))}
        </ul>
      ) : <p className="text-sm text-muted">No titles match your search.</p>)}
    </div>
  );
}
