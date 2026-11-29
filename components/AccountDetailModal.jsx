'use client';

import { useState } from 'react';
import { createClient } from '@/lib/supabase';
import { accountStorage, validUsed, freeSpace } from '@/lib/storage';
import { profileBadgeStyle } from '@/lib/colors';
import StorageBar from './StorageBar';
import { PencilIcon, XIcon, TrashIcon } from './icons';
import AccountContentList from './AccountContentList';

const inputClass =
  'w-full bg-bg3 border border-border rounded-md px-3 py-2 text-sm outline-none focus:border-accent transition-colors';

export default function AccountDetailModal({ account, onClose, onChanged, initialEditing = false }) {
  const [editing, setEditing] = useState(initialEditing);
  const [form, setForm] = useState(() => toForm(account));
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [confirmingDelete, setConfirmingDelete] = useState(false);

  const usedGb = Number(form.used_gb) || 0;
  const freeGb = freeSpace(usedGb);
  const recordedStorage = accountStorage(account.used_gb);

  function startEdit() {
    setForm(toForm(account));
    setError('');
    setConfirmingDelete(false);
    setEditing(true);
  }

  function update(field, value) {
    setForm((f) => ({ ...f, [field]: value }));
  }

  async function handleSave(e) {
    e.preventDefault();
    setError('');
    if (!validUsed(form.used_gb)) { setError('Used storage must be between 0 and 15 GB.'); return; }
    setSaving(true);

    const supabase = createClient();
    const { error: updateError } = await supabase
      .from('accounts')
      .update({
        email: form.email.trim() || null,
        two_fa: form.two_fa,
        used_gb: usedGb,
        free_gb: freeGb,
      })
      .eq('id', account.id);

    setSaving(false);
    if (updateError) {
      setError(updateError.message);
      return;
    }
    setEditing(false);
    onChanged?.();
  }

  async function handleDelete() {
    setSaving(true);
    const supabase = createClient();
    const { error: deleteError } = await supabase.from('accounts').delete().eq('id', account.id);
    setSaving(false);
    if (deleteError) {
      setError(deleteError.message);
      return;
    }
    onChanged?.();
    onClose?.();
  }

  return (
    <div
      className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        className="bg-bg2 border border-border rounded-lg p-4 w-full max-w-sm max-h-[85vh] overflow-y-auto"
        style={{ WebkitOverflowScrolling: 'touch' }}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between mb-3 gap-2">
          <span
            className="font-mono text-sm font-medium px-2 py-1 rounded"
            style={profileBadgeStyle(account.profile)}
          >
            {account.id}
          </span>
          <div className="flex items-center gap-1 shrink-0">
            {!editing && (
              <button
                onClick={startEdit}
                aria-label="Edit account"
                className="p-1.5 rounded-md text-muted hover:text-accent hover:bg-bg3 transition-colors"
              >
                <PencilIcon size={16} />
              </button>
            )}
            <button
              onClick={onClose}
              aria-label="Close"
              className="p-1.5 rounded-md text-muted hover:text-text hover:bg-bg3 transition-colors"
            >
              <XIcon size={16} />
            </button>
          </div>
        </div>

        {error && (
          <div className="text-sm rounded-md px-3 py-2 mb-3 bg-danger/15 text-danger">{error}</div>
        )}

        {!editing ? (
          <>
            <p className="text-sm text-muted truncate mb-3">{account.email || 'no email set'}</p>
            <StorageBar pct={recordedStorage.pct} />
            <div className="flex justify-between mt-1.5 font-mono text-xs text-muted mb-3">
              <span>{recordedStorage.used === null ? 'Usage unavailable' : `${recordedStorage.used.toFixed(2)} GB used`}</span>
              <span>{recordedStorage.free === null ? 'Free storage unavailable' : `${recordedStorage.free.toFixed(2)} GB free`}</span>
            </div>
            <span
              className={`inline-block text-[0.65rem] px-1.5 py-0.5 rounded ${
                account.two_fa ? 'bg-good/15 text-good' : 'bg-danger/15 text-danger'
              }`}
            >
              {account.two_fa ? '2FA on' : 'no 2FA'}
            </span>

            <div className="mt-3">
              <AccountContentList accountId={account.id} />
            </div>
          </>
        ) : (
          <form onSubmit={handleSave} className="flex flex-col gap-3">
            <Field label="Email">
              <input
                type="email"
                value={form.email}
                onChange={(e) => update('email', e.target.value)}
                className={inputClass}
              />
            </Field>

            <div className="flex gap-2 items-end">
              <Field label="Used GB" className="w-28">
                <input
                  type="number"
                  step="0.01"
                  min="0"
                  max="15"
                  value={form.used_gb}
                  onChange={(e) => update('used_gb', e.target.value)}
                  className={inputClass}
                />
              </Field>
              <Field label="Free GB (auto)" className="w-28">
                <div className={`${inputClass} flex items-center text-muted`}>
                  {freeGb.toFixed(2)}
                </div>
              </Field>
              <label className="flex items-center gap-2 text-sm cursor-pointer pb-2.5">
                <input
                  type="checkbox"
                  checked={form.two_fa}
                  onChange={(e) => update('two_fa', e.target.checked)}
                  className="accent-[var(--accent)]"
                />
                2FA
              </label>
            </div>

            <div className="flex gap-2 mt-1">
              <button
                type="submit"
                disabled={saving}
                className="flex-1 bg-accent text-bg font-medium text-sm rounded-md py-2.5 hover:opacity-85 transition-colors disabled:opacity-50"
              >
                {saving ? 'Saving…' : 'Save changes'}
              </button>
              <button
                type="button"
                onClick={() => setEditing(false)}
                className="px-4 rounded-md border border-border text-sm text-muted hover:text-text transition-colors"
              >
                Cancel
              </button>
            </div>

            <div className="pt-2 border-t border-border">
              {!confirmingDelete ? (
                <button
                  type="button"
                  onClick={() => setConfirmingDelete(true)}
                  className="w-full flex items-center justify-center gap-1.5 py-2 rounded-md border border-danger/40 text-danger text-sm hover:bg-danger/10 transition-colors"
                >
                  <TrashIcon size={14} /> Delete account
                </button>
              ) : (
                <>
                  <button
                    type="button"
                    onClick={handleDelete}
                    disabled={saving}
                    className="w-full py-2 rounded-md bg-danger text-bg text-sm font-medium hover:bg-danger/80 transition-colors"
                  >
                    Confirm delete?
                  </button>
                  <p className="text-xs text-muted-dim mt-1.5">
                    Films assigned to this account will become unassigned, not deleted.
                  </p>
                </>
              )}
            </div>
          </form>
        )}
      </div>
    </div>
  );
}

function toForm(account) {
  return {
    email: account.email || '',
    two_fa: account.two_fa || false,
    used_gb: account.used_gb ?? '',
  };
}

function Field({ label, children, className = '' }) {
  return (
    <div className={className}>
      <label className="block text-xs uppercase tracking-wider text-muted mb-1.5">{label}</label>
      {children}
    </div>
  );
}
