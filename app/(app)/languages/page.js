import { getFilmsOnly, getDistinctProfiles, getAccounts } from '@/lib/data';
import LangChart from '@/components/LangChart';

export default async function LanguagesPage() {
  const [films, accounts] = await Promise.all([getFilmsOnly(), getAccounts()]);
  const profiles = getDistinctProfiles(accounts);

  return (
    <div>
      <h1 className="font-display text-2xl font-bold mb-6">Languages</h1>
      {films.length === 0 ? (
        <div className="text-center py-20 text-muted">No films logged yet.</div>
      ) : (
        <LangChart films={films} profiles={profiles} />
      )}
    </div>
  );
}
