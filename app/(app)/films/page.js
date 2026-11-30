import { getFilmsOnly, getDistinctProfiles, getAccounts } from '@/lib/data';
import FilmTable from '@/components/FilmTable';
import LibraryTabs from '@/components/LibraryTabs';

export default async function FilmsPage() {
  const [films, accounts] = await Promise.all([getFilmsOnly(), getAccounts()]);
  const profiles = getDistinctProfiles(accounts);

  return (
    <div>
      <LibraryTabs current="Films" />
      {films.length === 0 ? (
        <>
          <h1 className="font-display text-2xl font-bold mb-4">Films</h1>
          <div className="text-center py-20 text-muted">
            <p className="mb-2">No films logged yet.</p>
            <p className="text-sm">
              Head to{' '}
              <a href="/manage" className="text-accent hover:underline">
                Manage
              </a>{' '}
              to add your first film.
            </p>
          </div>
        </>
      ) : (
        <FilmTable films={films} accounts={accounts} profiles={profiles} />
      )}
    </div>
  );
}
