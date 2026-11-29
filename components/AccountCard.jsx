'use client';

import { useState } from 'react';
import { profileBadgeStyle } from '@/lib/colors';
import { useRouter } from 'next/navigation';
import { accountStorage } from '@/lib/storage';
import StorageBar from './StorageBar';
import AccountDetailModal from './AccountDetailModal';

export default function AccountCard({ account }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const { id, email, two_fa, used_gb } = account;
  const { used, free, capacity, pct } = accountStorage(used_gb);
  const isEmpty = used === 0;

  return (
    <>
    <button
      type="button"
      onClick={() => setOpen(true)}
      className={`text-left w-full bg-bg2 border border-border rounded-lg p-4 transition-colors hover:border-border-hover cursor-pointer ${
        isEmpty ? 'account-empty' : ''
      }`}
    >
      <div className="flex items-center gap-2 mb-3">
        <span
          className="font-mono text-xs font-medium px-2 py-0.5 rounded"
          style={profileBadgeStyle(account.profile)}
        >
          {id}
        </span>
        <span
          className={`ml-auto text-[0.65rem] px-1.5 py-0.5 rounded ${
            two_fa ? 'bg-good/15 text-good' : 'bg-danger/15 text-danger'
          }`}
        >
          {two_fa ? '2FA on' : 'no 2FA'}
        </span>
      </div>

      <p className="text-xs text-muted truncate mb-3">{email || 'no email set'}</p>

      <div className="mb-1.5 flex flex-wrap items-baseline justify-between gap-x-2 gap-y-1 font-mono text-xs">
        <span>{used === null ? `Usage unavailable · ${capacity} GB capacity` : `${used.toFixed(2)} / ${capacity} GB used`}</span>
        {pct !== null && <span className="text-muted">{pct.toFixed(1)}% utilised</span>}
      </div>
      <StorageBar pct={pct} />
      <p className="mt-1.5 font-mono text-xs text-muted">
        {free === null ? 'Free storage unavailable' : `${free.toFixed(2)} GB free`}
      </p>
    </button>
    {open && (
      <AccountDetailModal
        account={account}
        onClose={() => setOpen(false)}
        onChanged={() => router.refresh()}
      />
    )}
    </>
  );
}
