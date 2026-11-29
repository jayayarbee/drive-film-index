import AccountBadge from './AccountBadge';
import { parseEpisodeInfo } from '@/lib/episodes';

export default function SeriesCard({ series }) {
  const { genre, letterboxd_url, episodes } = series;
  const seasons = new Map();
  for (const episode of episodes) {
    const season = episode.season_number || null;
    if (!seasons.has(season)) seasons.set(season, []);
    seasons.get(season).push(episode);
  }
  const groups = [...seasons].sort(([a], [b]) => (a ?? Infinity) - (b ?? Infinity));

  return (
    <div className="overflow-hidden rounded-lg border border-border bg-bg2">
      {(genre || letterboxd_url) && (
        <div className="flex flex-wrap gap-x-4 gap-y-1 border-b border-border px-4 py-2.5 text-xs text-muted">
          {genre && <span>{genre}</span>}
          {letterboxd_url && (
            <a href={letterboxd_url} target="_blank" rel="noopener noreferrer" className="text-accent2 hover:text-accent">
              Serializd ↗
            </a>
          )}
        </div>
      )}
      {groups.length === 0 && <p className="px-4 py-3 text-sm text-muted">No episodes logged yet.</p>}
      {groups.map(([season, seasonEpisodes]) => (
        <div key={season ?? 'unspecified'}>
          <h3 className="bg-bg3/50 px-4 py-1.5 font-mono text-xs uppercase tracking-wider text-muted">
            {season === null ? 'Unspecified season' : 'Season ' + String(season).padStart(2, '0')} · {seasonEpisodes.length}
          </h3>
          <div className="divide-y divide-bg3">
            {seasonEpisodes
              .sort((a, b) => (a.episode_info || '').localeCompare(b.episode_info || ''))
              .map((episode) => {
                const parsed = parseEpisodeInfo(episode.episode_info);
                return (
                  <div key={episode.id} className="flex flex-wrap items-center justify-between gap-2 px-4 py-2.5 text-sm">
                    <span className={parsed.kind === 'whole' ? 'text-xs italic text-accent2' : 'font-mono text-xs text-muted'}>
                      {parsed.label}
                    </span>
                    <div className="flex min-w-0 items-center gap-2">
                      <AccountBadge accountId={episode.account_id} />
                      {episode.accounts?.email && (
                        <span className="hidden break-all text-xs text-muted-dim sm:inline">{episode.accounts.email}</span>
                      )}
                    </div>
                  </div>
                );
              })}
          </div>
        </div>
      ))}
    </div>
  );
}
