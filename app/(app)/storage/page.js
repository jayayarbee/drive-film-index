import { getAccounts, getDistinctProfiles } from '@/lib/data';
import { profileColor } from '@/lib/colors';
import { accountStorage, storageTotals } from '@/lib/storage';
import AccountCard from '@/components/AccountCard';

export default async function StoragePage({ searchParams }) {
  const [accounts, params] = await Promise.all([getAccounts(), searchParams]);
  const profiles = getDistinctProfiles(accounts);
  const sort = params.sort === 'free' ? 'free' : 'profile';
  const minimum = ['0', '1', '2', '5', '10'].includes(params.free) ? params.free : '';
  const available = new Map(accounts.map((account) => [account.id, accountStorage(account.used_gb).free]));
  const visible = accounts.filter(({ id }) => minimum === '' ||
    (available.get(id) !== null && (minimum === '0' ? available.get(id) > 0 : available.get(id) >= Number(minimum))));
  const sorted = [...visible].sort((a, b) => (available.get(b.id) ?? -1) - (available.get(a.id) ?? -1) || a.id.localeCompare(b.id));
  const gridClass = 'grid grid-cols-[repeat(auto-fill,minmax(220px,1fr))] gap-3';

  if (accounts.length === 0) {
    return (
      <div className="text-center py-20 text-muted">
        <p className="mb-2">No accounts yet.</p>
        <p className="text-sm">
          Head to{' '}
          <a href="/manage" className="text-accent hover:underline">
            Manage
          </a>{' '}
          to add your first account.
        </p>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-8"><div><h1 className="font-display text-3xl font-bold">Storage</h1><p className="text-sm text-muted mt-1">Account capacity and allocation</p></div>
      <form action="/storage" key={`${sort}:${minimum}`} className="flex flex-wrap items-end gap-2 text-sm">
        <label className="grid gap-1">Sort by
          <select name="sort" defaultValue={sort} className="rounded-md border border-border bg-bg2 px-3 py-2">
            <option value="profile">Profile</option>
            <option value="free">Most free space</option>
          </select>
        </label>
        <label className="grid gap-1">Available space
          <select name="free" defaultValue={minimum} className="rounded-md border border-border bg-bg2 px-3 py-2">
            <option value="">All accounts</option>
            <option value="0">Any free space</option>
            {[1, 2, 5, 10].map((n) => <option key={n} value={n}>{n} GB or more</option>)}
          </select>
        </label>
        <button type="submit" className="rounded-md border border-border px-3 py-2 hover:bg-bg3">Apply</button>
      </form>
      {visible.length === 0 && <p className="text-sm text-muted">No accounts meet the available-space filter.</p>}
      {sort === 'free' && visible.length > 0 && (
        <div className={gridClass}>{sorted.map((account) => <AccountCard key={account.id} account={account} />)}</div>
      )}
      {sort === 'profile' && profiles.map((profile) => {
        const profileAccounts = accounts.filter((a) => a.profile === profile);
        const profileVisible = visible.filter((account) => account.profile === profile);
        if (!profileVisible.length) return null;
        const {used:totalUsed,capacity:totalCapacity}=storageTotals(profileAccounts);
        const activeCount = profileAccounts.filter((a) => Number(a.used_gb) > 0).length;

        return (
          <section key={profile}>
            <div className="flex items-baseline gap-3 mb-3 pb-2 border-b border-border">
              <h2
                className="font-display text-xl font-bold"
                style={{ color: profileColor(profile) }}
              >
                Profile {profile}
              </h2>
              <div className="flex gap-4 text-sm text-muted ml-auto font-mono">
                <span>
                  <span className="text-text">{activeCount}</span>/{profileAccounts.length} active
                </span>
                <span>
                  <span className="text-text">{totalUsed.toFixed(1)}</span> /{' '}
                  {totalCapacity.toFixed(0)} GB
                </span>
              </div>
            </div>

            <div className={gridClass}>
              {profileVisible.map((account) => (
                <AccountCard key={account.id} account={account} />
              ))}
            </div>
          </section>
        );
      })}
    </div>
  );
}
