import Image from 'next/image';
import AccountBadge from './AccountBadge';

function Poster({ path }) {
  return (
    <span className="block aspect-[2/3] w-10 shrink-0 overflow-hidden rounded bg-bg3">
      {path && (
        <Image
          src={`https://image.tmdb.org/t/p/w92${path}`}
          alt=""
          width={40}
          height={60}
          unoptimized
          className="h-full w-full object-contain"
        />
      )}
    </span>
  );
}

function seasonLabel(number) {
  return number == null ? 'Unspecified season' : `Season ${number}`;
}

export default function RecentAdditions({ entries }) {
  return (
    <div className="divide-y divide-border overflow-hidden rounded-xl border border-border bg-bg2">
      {entries.map((entry) => {
        if (entry.kind === 'film') {
          return (
            <div key={entry.key} className="flex items-center gap-3 px-4 py-3">
              <Poster path={entry.poster_path} />
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-medium">{entry.title}</p>
                <p className="truncate text-xs text-muted">
                  {[entry.year, entry.language].filter(Boolean).join(' · ') || '—'}
                </p>
              </div>
              <AccountBadge accountId={entry.account_id} />
            </div>
          );
        }

        const seasons = entry.seasons.map(({ number }) => seasonLabel(number)).join(', ');
        const count = entry.episodeCount ?? entry.episodes.length;
        const unit = entry.episodeCount == null ? 'entry' : 'episode';
        const added = `${count} ${count === 1 ? unit : unit === 'entry' ? 'entries' : 'episodes'} added`;
        return (
          <details key={entry.key} className="group">
            <summary className="flex cursor-pointer list-none items-center gap-3 px-4 py-3 hover:bg-bg3/50 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-accent [&::-webkit-details-marker]:hidden">
              <Poster path={entry.poster_path} />
              <span className="min-w-0 flex-1 self-center">
                <span className="block break-words text-sm font-medium">{entry.title}</span>
                <span className="mt-0.5 block text-xs text-muted">
                  {[entry.year, seasons, added].filter(Boolean).join(' · ')}
                </span>
              </span>
              <span className="flex max-w-[40%] shrink-0 items-center gap-1.5">
                <svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" className="shrink-0 text-muted transition-transform group-open:rotate-180 motion-reduce:transition-none">
                  <path d="m6 9 6 6 6-6" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
                <span className="flex min-w-0 flex-wrap justify-end gap-1">
                  {entry.accountIds.map((id) => <AccountBadge key={id ?? 'unassigned'} accountId={id} />)}
                </span>
              </span>
            </summary>
            <div className="border-t border-border bg-bg3/30 px-4 py-2">
              {entry.seasons.map(({ number, episodes }) => (
                <div key={number ?? 'unspecified'} className="py-1">
                  {entry.seasons.length > 1 && (
                    <p className="pb-1 text-xs font-medium text-muted">{seasonLabel(number)}</p>
                  )}
                  <ul className="divide-y divide-border">
                    {episodes.map((episode) => (
                      <li key={episode.id} className="flex items-center justify-between gap-2 py-1.5 text-xs">
                        <span className="min-w-0 break-words">{episode.label}</span>
                        <AccountBadge accountId={episode.accountId} />
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          </details>
        );
      })}
    </div>
  );
}
