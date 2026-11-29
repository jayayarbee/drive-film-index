import Link from 'next/link';
import Image from 'next/image';
import {
  getAccounts,
  getFilmCount,
  getRecentFilms,
  getDistinctProfiles,
  getSeriesCount,
} from '@/lib/data';
import AccountBadge from '@/components/AccountBadge';
import ArchiveStatus from '@/components/ArchiveStatus';
import QuickAddButton from '@/components/QuickAddButton';
import { storageTotals } from '@/lib/storage';
export default async function DashboardPage() {
  const [accounts, filmCount, recent, seriesCount] = await Promise.all([
    getAccounts(),
    getFilmCount(),
    getRecentFilms(10),
    getSeriesCount(),
  ]);
  const profiles = getDistinctProfiles(accounts).length,
    active = accounts.filter((a) => Number(a.used_gb) > 0).length;
  const { used, capacity, free, pct } = storageTotals(accounts);
  const metrics = [
    ['Films', filmCount, '/films', 'Standalone titles'],
    ['Series', seriesCount, '/series', 'Series in library'],
    ['Accounts', accounts.length, '/storage', `${active} in use`],
    ['Profiles', profiles, '/storage', 'Storage groups'],
  ];
  return (
    <div className="dashboard">
      <div className="flex items-start justify-between gap-3 mb-6">
        <div>
          <p className="text-xs text-muted mb-2">Workspace / Overview</p>
          <h1 className="font-display text-3xl font-bold">Overview</h1>
          <p className="text-sm text-muted mt-1">
            Your personal media library.
          </p>
        </div>
        <Link
          className="bg-accent text-bg rounded-lg px-4 py-2.5 text-sm font-medium shrink-0"
          href="/manage"
        >
          + Add item
        </Link>
      </div>
      <div className="metric-grid">
        {metrics.map(([label, value, href, sub]) => (
          <Link
            key={label}
            href={href}
            className="metric hover:border-border-hover"
          >
            <div className="metric-label">{label}</div>
            <div className="metric-value mt-2">{value}</div>
            <p className="text-xs text-muted mt-1">{sub}</p>
          </Link>
        ))}
      </div>
      <div className="dashboard-split">
        <section className="section-card">
          <div className="flex justify-between items-center gap-2 mb-3">
            <h2 className="font-medium">Storage utilisation</h2>
            <Link
              href="/storage"
              className="text-xs text-muted hover:underline"
            >
              Details ↗
            </Link>
          </div>
          <div className="flex flex-wrap gap-1 items-baseline">
            <span className="metric-value">{used.toFixed(0)}</span>
            <span className="text-muted text-sm">
              {' '}
              / {capacity.toFixed(0)} GB
            </span>
          </div>
          <div className="h-2 rounded-full overflow-hidden bg-bg3 mt-4">
            <div
              className="h-full rounded-full"
              style={{
                width: `${Math.min(100, pct)}%`,
                background:
                  pct >= 95
                    ? 'var(--danger)'
                    : pct >= 80
                      ? 'var(--warn)'
                      : 'var(--good)',
              }}
            />
          </div>
          <div className="flex justify-between gap-2 text-xs mt-3 text-muted">
            <span>{free.toFixed(1)} GB available</span>
            <span>{pct.toFixed(1)}% used</span>
          </div>
        </section>
        <section className="section-card">
          <h2 className="font-medium">Archive catalogue</h2>
          <p className="text-sm text-muted mt-2">
            <ArchiveStatus />
          </p>
          <Link
            href="/archive"
            className="mt-4 inline-flex border border-border rounded-lg px-3 py-2 text-sm hover:bg-bg3"
          >
            Open Archive manager ↗
          </Link>
        </section>
      </div>
      <section>
        <div className="flex justify-between items-center mb-3">
          <h2 className="font-display text-lg font-bold">Recent additions</h2>
          <Link href="/films" className="text-xs text-muted hover:underline">
            View library ↗
          </Link>
        </div>
        {!recent.length ? (
          <div className="section-card text-muted text-sm">
            No titles indexed yet.
          </div>
        ) : (
          <div className="bg-bg2 border border-border rounded-xl divide-y divide-border overflow-hidden">
            {recent.map((f) => {
              const posterPath = f.series?.poster_path ?? f.poster_path;
              return (
                <div key={f.id} className="flex gap-3 items-center px-4 py-3">
                  <div className="aspect-[2/3] w-10 shrink-0 overflow-hidden rounded bg-bg3">
                    {posterPath && (
                      <Image
                        src={`https://image.tmdb.org/t/p/w92${posterPath}`}
                        alt=""
                        width={40}
                        height={60}
                        unoptimized
                        className="h-full w-full object-contain"
                      />
                    )}
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-medium truncate">{f.title}</p>
                    <p className="text-xs text-muted truncate">
                      {[
                        f.year,
                        f.is_series
                          ? `${f.series?.name || ''} ${f.episode_info || ''}`
                          : f.language,
                      ]
                        .filter(Boolean)
                        .join(' · ') || '—'}
                    </p>
                  </div>
                  <AccountBadge accountId={f.account_id} />
                </div>
              );
            })}
          </div>
        )}
      </section>
      <QuickAddButton accounts={accounts} />
    </div>
  );
}
