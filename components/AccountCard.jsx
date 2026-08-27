'use client';

import { useState } from 'react';
import { profileBadgeStyle } from '@/lib/colors';
import { useRouter } from 'next/navigation';
import StorageBar from './StorageBar';
import AccountDetailModal from './AccountDetailModal';

export default function AccountCard({ account }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const { id, email, two_fa, used_gb, free_gb } = account;
  const isEmpty = Number(used_gb) === 0;
  const total = Number(used_gb) + Number(free_gb);
  const pct = total > 0 ? (Number(used_gb) / total) * 100 : 0;

  return (
    <>
    <button
      type="button"
      onClick={() => setOpen(true)}
      className={`text-left w-full bg-bg2 border border-border rounded-lg p-4 transition-colors hover:border-border-hover cursor-pointer ${
        isEmpty ? 'opacity-40' : ''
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

      <StorageBar usedGb={Number(used_gb)} freeGb={Number(free_gb)} />

      <div className="flex justify-between mt-1.5 font-mono text-xs text-muted">
        <span>{Number(used_gb).toFixed(2)} GB used</span>
        <span>{pct.toFixed(0)}%</span>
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
