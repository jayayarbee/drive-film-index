import { getAccounts, getDistinctProfiles } from '@/lib/data';
import { profileColor } from '@/lib/colors';
import {storageTotals} from '@/lib/storage';
import AccountCard from '@/components/AccountCard';

export default async function StoragePage() {
  const accounts = await getAccounts();
  const profiles = getDistinctProfiles(accounts);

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
      {profiles.map((profile) => {
        const profileAccounts = accounts.filter((a) => a.profile === profile);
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

            <div className="grid grid-cols-[repeat(auto-fill,minmax(220px,1fr))] gap-3">
              {profileAccounts.map((account) => (
                <AccountCard key={account.id} account={account} />
              ))}
            </div>
          </section>
        );
      })}
    </div>
  );
}
