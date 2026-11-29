'use client';

import { useState } from 'react';
import { createClient } from '@/lib/supabase';
import {validUsed,freeSpace} from '@/lib/storage';

const initialState = { id: '', email: '', two_fa: false, used_gb: '' };

export default function AddAccountForm({ onAdded }) {
  const [form, setForm] = useState(initialState);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  function update(field, value) {
    if (field === 'id') {
      value = value.toUpperCase();
    }
    setForm((f) => ({ ...f, [field]: value }));
  }

  const detectedProfile = form.id ? form.id[0]?.toUpperCase() : '';
  const usedGb = Number(form.used_gb) || 0;
  const freeGb = freeSpace(usedGb);

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    setSuccessMsg('');

    const id = form.id.trim().toUpperCase();
    if (!/^[A-Z]\d{2}$/.test(id)) {
      setError('ID should look like "A00", "F05", etc. (letter + 2 digits).');
      return;
    }

    if (!validUsed(form.used_gb)) { setError('Used storage must be between 0 and 15 GB.'); return; }
    setSaving(true);
    const supabase = createClient();

    try {
      const { error: insertError } = await supabase.from('accounts').insert({
        id,
        email: form.email.trim() || null,
        two_fa: form.two_fa,
        used_gb: usedGb,
        free_gb: freeGb,
      });
      if (insertError) throw insertError;
    } catch (failure) {
      setError(
        failure.code === '23505'
          ? `Account "${id}" already exists.`
          : `Could not confirm the account was saved. Your entries are still in this form. ${failure.message}`
      );
      return;
    } finally {
      setSaving(false);
    }

    setSuccessMsg(`Account "${id}" added.`);
    setForm(initialState);
    onAdded?.();
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-4">
      {error && <Banner type="error">{error}</Banner>}
      {successMsg && <Banner type="success">{successMsg}</Banner>}

      <div className="grid grid-cols-2 gap-2 sm:grid-cols-[7rem_7rem_minmax(0,1fr)]">
        <Field label="Account ID">
          <input
            type="text"
            value={form.id}
            onChange={(e) => update('id', e.target.value)}
            className={inputClass}
            placeholder="F05"
            required
          />
        </Field>
        <Field label="Profile (auto)">
          <div className={`${inputClass} flex items-center text-muted`}>
            {detectedProfile || '—'}
          </div>
        </Field>
        <Field label="Email" className="col-span-2 min-w-0 sm:col-span-1">
          <input
            type="email"
            value={form.email}
            onChange={(e) => update('email', e.target.value)}
            className={inputClass}
          />
        </Field>
      </div>

      <div className="grid grid-cols-2 items-end gap-2 sm:grid-cols-[7rem_7rem_minmax(0,1fr)]">
        <Field label="Used GB">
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
        <Field label="Free GB (auto)">
          <div className={`${inputClass} flex items-center text-muted`}>
            {freeGb.toFixed(1)}
          </div>
        </Field>
        <label className="col-span-2 flex cursor-pointer items-center gap-2 py-2 text-sm sm:col-span-1">
          <input
            type="checkbox"
            checked={form.two_fa}
            onChange={(e) => update('two_fa', e.target.checked)}
            className="accent-[var(--accent)]"
          />
          2FA enabled
        </label>
      </div>

      <button
        type="submit"
        disabled={saving}
        className="mt-1 bg-accent text-bg font-medium text-sm rounded-md py-2.5 hover:opacity-85 transition-colors disabled:opacity-50"
      >
        {saving ? 'Saving…' : 'Add account'}
      </button>
    </form>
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
