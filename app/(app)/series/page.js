import { getAccounts, getDistinctProfiles, getSeriesWithEpisodes } from '@/lib/data';
import FilmTable from '@/components/FilmTable';

export default async function SeriesPage() {
  const [series, accounts] = await Promise.all([getSeriesWithEpisodes(), getAccounts()]);
  const items = series.map((show) => ({
    ...show,
    title: show.name,
    accountIds: [...new Set(show.episodes.map((episode) => episode.account_id).filter(Boolean))].sort(),
    profiles: [...new Set(show.episodes.map((episode) => episode.accounts?.profile).filter(Boolean))].sort(),
    languages: [...new Set(show.episodes.map((episode) => episode.language).filter(Boolean))].sort(),
  }));

  return (
    <div>
      <h1 className="font-display text-2xl font-bold mb-4">Series</h1>
      {series.length === 0 ? (
        <div className="text-center py-20 text-muted">
          <p className="mb-2">No series logged yet.</p>
          <p className="text-sm">
            Head to{' '}
            <a href="/manage" className="text-accent hover:underline">
              Manage
            </a>{' '}
            and use the &ldquo;Add Series&rdquo; tab.
          </p>
        </div>
      ) : (
        <FilmTable films={items} accounts={accounts} profiles={getDistinctProfiles(accounts)} seriesMode />
      )}
    </div>
  );
}
