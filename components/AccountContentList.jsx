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
    const { data, error: fetchError } = await supabase
      .from('films')
      .select('id, title, year, is_series, season_number, episode_info, series:series_id(id, name, year)')
      .eq('account_id', accountId)
      .order('title', { ascending: true });

    setLoading(false);

    if (fetchError) {
      setError(fetchError.message);
      return;
    }

    const standalone = (data || []).filter((f) => !f.is_series);
    const episodes = (data || []).filter((f) => f.is_series && f.series);

    // Group episode rows by series
    const groups = new Map();
    for (const ep of episodes) {
      const key = ep.series.id;
      if (!groups.has(key)) {
        groups.set(key, { id: key, name: ep.series.name, year: ep.series.year, episodes: [] });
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
        <div className="mt-2 max-h-64 overflow-y-auto flex flex-col gap-1 text-sm">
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
