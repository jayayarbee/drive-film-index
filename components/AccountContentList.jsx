'use client';

import { useState } from 'react';
import { createClient } from '@/lib/supabase';
import { parseEpisodeInfo } from '@/lib/episodes';

export default function AccountContentList({ accountId }) {
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [films, setFilms] = useState(null);
  const [seriesGroups, setSeriesGroups] = useState(null);
  const [expandedSeries, setExpandedSeries] = useState(null);

  async function toggle() {
    if (open) {
      setOpen(false);
      return;
    }
    setOpen(true);
    if (films !== null) return; // already loaded once, don't refetch every toggle

    setLoading(true);
    setError('');

    const supabase = createClient();

    // Fetch this account's films directly (no embedded join) — mirrors the
    // same two-query approach already used on /series, which reliably shows
    // every episode. A single embedded `series:series_id(...)` select can
    // silently drop a row if the nested join doesn't resolve for it, which
    // is the likely cause of lone episodes disappearing here.
    const { data: accountFilms, error: filmsError } = await supabase
      .from('films')
      .select('id, title, year, is_series, series_id, season_number, episode_info')
      .eq('account_id', accountId)
      .order('title', { ascending: true });

    if (filmsError) {
      setLoading(false);
      setError(filmsError.message);
      return;
    }

    const standalone = (accountFilms || []).filter((f) => !f.is_series);
    const episodeRows = (accountFilms || []).filter((f) => f.is_series);

    const seriesIds = [...new Set(episodeRows.map((e) => e.series_id).filter(Boolean))];

    let seriesById = new Map();
    if (seriesIds.length > 0) {
      const { data: seriesRows, error: seriesError } = await supabase
        .from('series')
        .select('id, name, year')
        .in('id', seriesIds);

      if (seriesError) {
        setLoading(false);
        setError(seriesError.message);
        return;
      }
      seriesById = new Map((seriesRows || []).map((s) => [s.id, s]));
    }

    setLoading(false);

    // Group episode rows by series. If a row's series_id doesn't resolve to
    // a series (e.g. legacy data), still show it rather than silently
    // dropping it — grouped under its raw id with a fallback name.
    const groups = new Map();
    for (const ep of episodeRows) {
      const series = seriesById.get(ep.series_id);
      const key = ep.series_id ?? `unlinked-${ep.id}`;
      if (!groups.has(key)) {
        groups.set(key, {
          id: key,
          name: series?.name || 'Untitled series',
          year: series?.year || null,
          episodes: [],
        });
      }
      groups.get(key).episodes.push(ep);
    }
    // Sort episodes within each series by season, then episode_info text
    for (const g of groups.values()) {
      g.episodes.sort((a, b) => {
        const sa = a.season_number ?? 0;
        const sb = b.season_number ?? 0;
        if (sa !== sb) return sa - sb;
        return (a.episode_info || '').localeCompare(b.episode_info || '');
      });
    }

    setFilms(standalone);
    setSeriesGroups([...groups.values()].sort((a, b) => a.name.localeCompare(b.name)));
  }

  const isEmpty = open && films !== null && films.length === 0 && (seriesGroups || []).length === 0;

  return (
    <div>
      <button
        type="button"
        onClick={toggle}
        className="w-full flex items-center justify-between text-xs px-3 py-2 rounded-md border border-border text-muted hover:text-text hover:border-border-hover transition-colors"
      >
        <span>View Films/Series</span>
        <span>{open ? '▲' : '▼'}</span>
      </button>

      {open && (
        <div
          className="mt-2 max-h-80 overflow-y-auto flex flex-col gap-1 text-sm overscroll-contain"
          style={{ WebkitOverflowScrolling: 'touch', touchAction: 'pan-y' }}
        >
          {loading && <p className="text-xs text-muted py-2">Loading…</p>}
          {error && <p className="text-xs text-danger py-2">{error}</p>}

          {isEmpty && <p className="text-xs text-muted-dim py-2">Nothing stored on this account yet.</p>}

          {seriesGroups?.map((s) => (
            <div key={s.id} className="border border-border rounded-md overflow-hidden">
              <button
                type="button"
                onClick={() => setExpandedSeries((cur) => (cur === s.id ? null : s.id))}
                className="w-full flex items-center justify-between px-3 py-2 bg-bg3 hover:bg-bg2 transition-colors text-left"
              >
                <span className="font-medium truncate">
                  {s.name}
                  {s.year ? ` (${s.year})` : ''}
                </span>
                <span className="text-[0.65rem] text-muted-dim shrink-0 ml-2">
                  {s.episodes.length} ep · {expandedSeries === s.id ? '▲' : '▼'}
                </span>
              </button>
              {expandedSeries === s.id && (
                <div className="px-3 py-2 flex flex-col gap-1 bg-bg">
                  {s.episodes.map((ep) => {
                    const parsed = parseEpisodeInfo(ep.episode_info);
                    return (
                      <div key={ep.id} className="text-xs text-muted flex justify-between">
                        <span>{parsed.label}</span>
                        {ep.season_number ? (
                          <span className="text-muted-dim font-mono">S{String(ep.season_number).padStart(2, '0')}</span>
                        ) : null}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          ))}

          {films?.map((f) => (
            <div
              key={f.id}
              className="px-3 py-2 border border-border rounded-md flex items-center justify-between"
            >
              <span className="truncate">{f.title}</span>
              <span className="text-[0.65rem] text-muted-dim font-mono shrink-0 ml-2">{f.year || '—'}</span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
