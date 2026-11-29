'use client';

import Image from 'next/image';
import { useState } from 'react';

export default function SeriesPosterPicker({
  title, year, value, onChange, canSave,
  unavailableMessage = 'Poster selection requires the series poster database update.',
}) {
  const [results, setResults] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  async function search() {
    setBusy(true);
    setError('');
    setResults(null);
    try {
      const params = new URLSearchParams({ title: title.trim(), type: 'tv' });
      if (/^\d{4}$/.test(String(year))) params.set('year', String(year));
      const response = await fetch(`/api/tmdb?${params}`);
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'Poster search failed.');
      setResults(data.results.filter((item) => item.poster_path));
    } catch (failure) {
      setError(failure.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-2">
      <div className="text-xs uppercase tracking-wider text-muted">Series poster</div>
      <div className="flex flex-wrap items-center gap-2">
        {value && (
          <Image src={`https://image.tmdb.org/t/p/w92${value}`} width={40} height={60} alt="Selected series poster" unoptimized className="aspect-[2/3] w-10 shrink-0 rounded object-contain" />
        )}
        <button
          type="button"
          onClick={search}
          disabled={busy || !title.trim() || !canSave}
          className="rounded-md border border-border px-3 py-2 text-sm disabled:opacity-50"
        >
          {busy ? 'Searching…' : 'Find posters on TMDB'}
        </button>
        {value && canSave && (
          <button type="button" onClick={() => onChange('')} className="px-3 py-2 text-sm text-muted hover:text-text">
            Remove poster
          </button>
        )}
      </div>
      {!canSave && unavailableMessage && <p className="text-xs text-muted">{unavailableMessage}</p>}
      {error && <p role="alert" className="text-sm text-danger">{error}</p>}
      {results?.length === 0 && <p role="status" className="text-sm text-muted">No matching posters found.</p>}
      {results?.length > 0 && (
        <div className="grid grid-cols-[repeat(auto-fill,minmax(5rem,1fr))] gap-2">
          {results.map((result) => (
            <button
              key={result.tmdb_id}
              type="button"
              disabled={!canSave}
              onClick={() => { onChange(result.poster_path); setResults(null); }}
              aria-pressed={result.poster_path === value}
              className="rounded-md border border-border p-2 text-xs hover:bg-bg3"
            >
              <Image src={result.poster_thumb} width={64} height={96} alt="" unoptimized className="mx-auto aspect-[2/3] w-16 rounded object-contain" />
              <span className="mt-1 block break-words">{result.title}{result.year ? ` (${result.year})` : ''}</span>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
