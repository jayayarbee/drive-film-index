import Link from 'next/link';
import {
  getAccounts,
  getFilms,
  getRecentFilms,
  getDistinctProfiles,
  getSeriesCount,
} from '@/lib/data';
import StatCard from '@/components/StatCard';
import AccountBadge from '@/components/AccountBadge';
import QuickAddButton from '@/components/QuickAddButton';
import ArchivePrewarmCard from '@/components/ArchivePrewarmCard';

export default async function DashboardPage() {
  const [accounts, films, recent, seriesCount] = await Promise.all([
    getAccounts(),
    getFilms(),
    getRecentFilms(10),
    getSeriesCount(),
  ]);

  const filmCount = films.filter((f) => !f.is_series).length;
  const totalUsed = accounts.reduce((s, a) => s + Number(a.used_gb), 0);
  const totalCapacity = accounts.reduce(
    (s, a) => s + Number(a.used_gb) + Number(a.free_gb),
    0
  );
  const activeAccounts = accounts.filter((a) => Number(a.used_gb) > 0).length;
  const profileCount = getDistinctProfiles(accounts).length;

  return (
    <div>
      <h1 className="font-display text-2xl font-bold mb-6">Dashboard</h1>

      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3 mb-8">
        <StatCard label="Films" value={filmCount} />
        <StatCard label="Series" value={seriesCount} />
        <StatCard
          label="Storage used"
          value={`${totalUsed.toFixed(0)} / ${totalCapacity.toFixed(0)} GB`}
        />
        <StatCard label="Active accounts" value={`${activeAccounts} / ${accounts.length}`} />
        <StatCard label="Profiles" value={profileCount} />
      </div>

      <section>
        <h2 className="font-display text-lg font-bold mb-3">Recent additions</h2>
        {recent.length === 0 ? (
          <div className="text-center py-12 text-muted bg-bg2 border border-border rounded-lg">
            <p className="mb-2">Nothing logged yet.</p>
            <Link href="/manage" className="text-accent hover:underline text-sm">
              Add your first film or account →
            </Link>
          </div>
        ) : (
          <div className="border border-border rounded-lg divide-y divide-bg3 overflow-hidden">
            {recent.map((film) => (
              <div
                key={film.id}
                className="flex items-center gap-3 px-4 py-2.5 text-sm hover:bg-bg2 transition-colors"
              >
                <span className="flex-1 truncate">
                  {film.title}
                  {film.is_series && (
                    <span className="ml-2 text-[0.65rem] px-1.5 py-0.5 rounded bg-bg3 text-muted font-mono">
                      {film.series?.name} {film.episode_info}
                    </span>
                  )}
                </span>
                <span className="text-muted font-mono text-xs">{film.year || '—'}</span>
                <AccountBadge accountId={film.account_id} />
              </div>
            ))}
          </div>
        )}
      </section>

      <div className="mt-6">
        <ArchivePrewarmCard />
      </div>

      <QuickAddButton accounts={accounts} />
    </div>
  );
}
