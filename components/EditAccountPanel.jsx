'use client';

import { useMemo, useState } from 'react';
import { createClient } from '@/lib/supabase';
import { profileBadgeStyle } from '@/lib/colors';

export default function EditAccountPanel({ accounts, onChanged }) {
  const [query, setQuery] = useState('');
  const [selectedId, setSelectedId] = useState(null);
  const [form, setForm] = useState(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');
  const [confirmingDelete, setConfirmingDelete] = useState(false);

  const results = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return [];
    return accounts
      .filter(
        (a) => a.id.toLowerCase().includes(q) || (a.email || '').toLowerCase().includes(q)
      )
      .slice(0, 8);
  }, [accounts, query]);

  function selectAccount(account) {
    setSelectedId(account.id);
    setForm({
      email: account.email || '',
      two_fa: account.two_fa || false,
      used_gb: account.used_gb ?? '',
    });
    setQuery('');
    setError('');
    setSuccessMsg('');
    setConfirmingDelete(false);
  }

  function update(field, value) {
    setForm((f) => ({ ...f, [field]: value }));
  }

  const usedGb = Number(form?.used_gb) || 0;
  const freeGb = Math.max(0, 15 - usedGb);

  async function handleSave(e) {
    e.preventDefault();
    setError('');
    setSuccessMsg('');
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
      .eq('id', selectedId);

    setSaving(false);

    if (updateError) {
      setError(updateError.message);
      return;
    }

    setSuccessMsg('Saved.');
    onChanged?.();
  }

  async function handleDelete() {
    setSaving(true);
    const supabase = createClient();
    const { error: deleteError } = await supabase
      .from('accounts')
      .delete()
      .eq('id', selectedId);
    setSaving(false);

    if (deleteError) {
      setError(deleteError.message);
      return;
    }

    setSelectedId(null);
    setForm(null);
    setConfirmingDelete(false);
    onChanged?.();
  }

  return (
    <div>
      <div className="relative">
        <input
          type="text"
          placeholder="Search an account by ID or email…"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          className={inputClass}
        />
        {results.length > 0 && (
          <div className="absolute z-10 top-full mt-1 left-0 right-0 bg-bg3 border border-border rounded-md overflow-hidden shadow-lg">
            {results.map((account) => (
              <button
                key={account.id}
                type="button"
                onClick={() => selectAccount(account)}
                className="w-full text-left px-3 py-2 text-sm hover:bg-bg2 transition-colors flex items-center gap-2"
              >
                <span
                  className="font-mono text-xs px-1.5 py-0.5 rounded"
                  style={profileBadgeStyle(account.profile)}
                >
                  {account.id}
                </span>
                <span className="text-muted text-xs truncate">{account.email}</span>
              </button>
            ))}
          </div>
        )}
      </div>

      {form && (
        <form onSubmit={handleSave} className="flex flex-col gap-4 mt-4">
          {error && <Banner type="error">{error}</Banner>}
          {successMsg && <Banner type="success">{successMsg}</Banner>}

          <div className="flex items-center gap-2">
            <span
              className="font-mono text-sm px-2 py-1 rounded"
              style={profileBadgeStyle(selectedId[0])}
            >
              {selectedId}
            </span>
            <span className="text-xs text-muted-dim">account ID can&apos;t be changed</span>
          </div>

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
                step="0.1"
                min="0"
                max="15"
                value={form.used_gb}
                onChange={(e) => update('used_gb', e.target.value)}
                className={inputClass}
              />
            </Field>
            <Field label="Free GB (auto)" className="w-28">
              <div className={`${inputClass} flex items-center text-muted`}>
                {freeGb.toFixed(1)}
              </div>
            </Field>
            <label className="flex items-center gap-2 text-sm cursor-pointer pb-2.5">
              <input
                type="checkbox"
                checked={form.two_fa}
                onChange={(e) => update('two_fa', e.target.checked)}
                className="accent-[var(--accent)]"
              />
              2FA enabled
            </label>
          </div>

          <div className="flex gap-2">
            <button
              type="submit"
              disabled={saving}
              className="flex-1 bg-accent text-bg font-medium text-sm rounded-md py-2.5 hover:bg-[#f0d88a] transition-colors disabled:opacity-50"
            >
              {saving ? 'Saving…' : 'Save changes'}
            </button>

            {!confirmingDelete ? (
              <button
                type="button"
                onClick={() => setConfirmingDelete(true)}
                className="px-4 rounded-md border border-danger/40 text-danger text-sm hover:bg-danger/10 transition-colors"
              >
                Delete
              </button>
            ) : (
              <button
                type="button"
                onClick={handleDelete}
                disabled={saving}
                className="px-4 rounded-md bg-danger text-bg text-sm font-medium hover:bg-danger/80 transition-colors"
              >
                Confirm delete?
              </button>
            )}
          </div>
          {confirmingDelete && (
            <p className="text-xs text-muted-dim -mt-2">
              Films assigned to this account will become unassigned, not deleted.
            </p>
          )}
        </form>
      )}
    </div>
  );
}

const inputClass =
  'w-full bg-bg3 border border-border rounded-md px-3 py-2 text-sm outline-none focus:border-accent transition-colors';

function Field({ label, children, className = '' }) {
  return (
    <div className={className}>
      <label className="block text-xs uppercase tracking-wider text-muted mb-1.5">
        {label}
      </label>
      {children}
    </div>
  );
}

function Banner({ type, children }) {
  const cls = type === 'error' ? 'bg-danger/15 text-danger' : 'bg-good/15 text-good';
  return <div className={`text-sm rounded-md px-3 py-2 ${cls}`}>{children}</div>;
}
