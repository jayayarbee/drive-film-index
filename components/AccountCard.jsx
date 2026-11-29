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
      <div className="mb-2 flex items-center gap-2">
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

      <div className="font-mono text-xs text-muted">
        <p className="mb-2 truncate">{email || 'no email set'}</p>
        <p className="mb-1">
          {used === null ? `Usage unavailable · ${capacity} GB capacity` : `${used.toFixed(2)} / ${capacity} GB used`}
        </p>
        <StorageBar pct={pct} />
        <div className="mt-1 flex items-baseline justify-between gap-2">
          <span>{free === null ? 'Free storage unavailable' : `${free.toFixed(2)} GB free`}</span>
          {pct !== null && <span className="shrink-0">{pct.toFixed(1)}%</span>}
        </div>
      </div>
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
