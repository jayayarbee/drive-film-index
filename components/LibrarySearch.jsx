'use client';

import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';
import { filterLibraryTitles } from '@/lib/title-search';

export default function LibrarySearch({ initialQuery, entries }) {
  const [query, setQuery] = useState(initialQuery);
  const searchInput = useRef(null);
  const results = filterLibraryTitles(entries, query);

  useEffect(() => {
    searchInput.current?.focus({ preventScroll: true });
  }, []);

  function updateQuery(value) {
    setQuery(value);
    const url = new URL(window.location.href);
    if (value.trim()) url.searchParams.set('q', value.trim());
    else url.searchParams.delete('q');
    if (url.href !== window.location.href) window.history.replaceState(null, '', url);
  }

  return (
    <div className="space-y-4">
      <h1 className="font-display text-2xl font-bold">Search library</h1>
      <input
        id="library-search-input"
        ref={searchInput}
        type="search"
        aria-label="Search films and series"
        value={query}
        onChange={(event) => updateQuery(event.target.value)}
        maxLength={200}
        placeholder="Search films and series…"
        className="w-full rounded-md border border-border bg-bg2 px-3 py-2 text-sm"
      />
      {query.trim() && (results.length > 0 ? (
        <ul className="divide-y divide-border rounded-lg border border-border bg-bg2">
          {results.map(({ id, title, year, kind, route }) => (
            <li key={`${kind}-${id}`}>
              <Link prefetch={false} href={`${route}?item=${encodeURIComponent(id)}`} className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1 px-4 py-3 text-sm hover:bg-bg3">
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
