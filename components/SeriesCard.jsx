'use client';

import { useState } from 'react';
import AccountBadge from './AccountBadge';
import { parseEpisodeInfo } from '@/lib/episodes';

export default function SeriesCard({ series }) {
  const [expanded, setExpanded] = useState(false);
  const { name, year, genre, letterboxd_url, episodes } = series;

  const accountsUsed = [...new Set(episodes.map((e) => e.account_id).filter(Boolean))];
  const seasons = [...new Set(episodes.map((e) => e.season_number).filter(Boolean))].sort(
    (a, b) => a - b
  );
  const seasonCount = seasons.length;
  const groups = [...seasons, ...(episodes.some(e=>e.season_number==null || e.season_number===0)?[null]:[])];

  return (
    <div className="bg-bg2 border border-border rounded-lg overflow-hidden">
      <button
        onClick={() => setExpanded((v) => !v)}
        className="w-full flex flex-wrap items-center gap-3 px-4 py-3 text-left hover:bg-bg3 transition-colors"
      >
        <span className="font-display font-bold text-lg flex-1">
          {name}
          {year ? <span className="text-muted font-sans text-sm ml-2">({year})</span> : null}
        </span>
        <span className="font-mono text-xs text-muted text-right">
          {seasonCount} season{seasonCount !== 1 ? 's' : ''} · {episodes.length} episode
          {episodes.length !== 1 ? 's' : ''} · {accountsUsed.length} account
          {accountsUsed.length !== 1 ? 's' : ''}
        </span>
        <span className="text-muted text-xs">{expanded ? '▲' : '▼'}</span>
      </button>

      {expanded && (
        <div className="border-t border-border">
          {(genre || letterboxd_url) && (
            <div className="px-4 py-2.5 border-b border-bg3 flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted">
              {genre && <span>{genre}</span>}
              {letterboxd_url && (
                <a
                  href={letterboxd_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-accent2 hover:text-accent"
                >
                  Serializd ↗
                </a>
              )}
            </div>
          )}

          {groups.map((seasonNum) => {
            const seasonEpisodes = episodes
              .filter((e) => seasonNum===null ? !e.season_number : e.season_number === seasonNum)
              .map((e) => ({ ...e, parsed: parseEpisodeInfo(e.episode_info) }))
              .sort((a, b) => (a.episode_info || '').localeCompare(b.episode_info || ''));

            return (
              <div key={seasonNum ?? 'unspecified'}>
                <div className="px-4 py-1.5 bg-bg3/50 text-xs font-mono text-muted uppercase tracking-wider">
                  {seasonNum ? `Season ${String(seasonNum).padStart(2, '0')}` : 'Unspecified season'} ·{' '}
                  {seasonEpisodes.length}
                </div>
                <div className="divide-y divide-bg3">
                  {seasonEpisodes.map((ep) => (
                    <div
                      key={ep.id}
                      className="flex items-center justify-between gap-3 px-4 py-2.5 text-sm"
                    >
                      <span
                        className={`text-xs min-w-0 flex-1 ${
                          ep.parsed.kind === 'whole'
                            ? 'text-accent2 italic'
                            : 'font-mono text-muted'
                        }`}
                      >
                        {ep.parsed.label}
                      </span>
                      <div className="flex items-center gap-2">
                        <AccountBadge accountId={ep.account_id} />
                        {ep.accounts?.email && (
                          <span className="text-xs text-muted-dim hidden sm:inline">
                            {ep.accounts.email}
                          </span>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
