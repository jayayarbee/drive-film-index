'use client';

import { useState } from 'react';
import { createClient } from '@/lib/supabase';

const initialState = {
  title: '',
  year: '',
  language: '',
  genre: '',
  letterboxd_url: '',
  account_id: '',
};

export default function AddFilmForm({ accounts, onAdded }) {
  const [form, setForm] = useState(initialState);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  function update(field, value) {
    setForm((f) => ({ ...f, [field]: value }));
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setSaveError('');
    setSuccessMsg('');

    if (!form.title.trim()) {
      setSaveError('Title is required.');
      return;
    }

    setSaving(true);
    const supabase = createClient();

    const payload = {
      title: form.title.trim(),
      year: form.year ? Number(form.year) : null,
      language: form.language || null,
      genre: form.genre || null,
      letterboxd_url: form.letterboxd_url || null,
      is_series: false,
      account_id: form.account_id || null,
    };

    const { error } = await supabase.from('films').insert(payload);
    setSaving(false);

    if (error) {
      setSaveError(error.message);
      return;
    }

    setSuccessMsg(`"${payload.title}" added.`);
    setForm({ ...initialState, account_id: form.account_id }); // keep account selected for fast repeat entry
    onAdded?.();
  }

  const profiles = [...new Set(accounts.map((a) => a.profile))].sort();

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-4">
      {saveError && <Banner type="error">{saveError}</Banner>}
      {successMsg && <Banner type="success">{successMsg}</Banner>}

      <div className="flex gap-2">
        <Field label="Title" className="flex-1">
          <input
            type="text"
            value={form.title}
            onChange={(e) => update('title', e.target.value)}
            className={inputClass}
            required
            autoFocus
          />
        </Field>
        <Field label="Year">
          <input
            type="number"
            value={form.year}
            onChange={(e) => update('year', e.target.value)}
            className={`${inputClass} w-24`}
          />
        </Field>
      </div>

      <div className="flex gap-2">
        <Field label="Language" className="flex-1">
          <input
            type="text"
            value={form.language}
            onChange={(e) => update('language', e.target.value)}
            className={inputClass}
            placeholder="Malayalam"
          />
        </Field>
        <Field label="Genre" className="flex-1">
          <input
            type="text"
            value={form.genre}
            onChange={(e) => update('genre', e.target.value)}
            className={inputClass}
            placeholder="Drama, Thriller"
          />
        </Field>
      </div>

      <Field label="Letterboxd URL">
        <input
          type="text"
          value={form.letterboxd_url}
          onChange={(e) => update('letterboxd_url', e.target.value)}
          className={inputClass}
        />
      </Field>

      <Field label="Account">
        <select
          value={form.account_id}
          onChange={(e) => update('account_id', e.target.value)}
          className={`${inputClass} cursor-pointer`}
        >
          <option value="">Unassigned</option>
          {profiles.map((profile) => (
            <optgroup key={profile} label={`Profile ${profile}`}>
              {accounts
                .filter((a) => a.profile === profile)
                .map((a) => (
                  <option key={a.id} value={a.id}>
                    {a.id} {a.email ? `— ${a.email}` : ''}
                  </option>
                ))}
            </optgroup>
          ))}
        </select>
      </Field>

      <button
        type="submit"
        disabled={saving}
        className="mt-1 bg-accent text-bg font-medium text-sm rounded-md py-2.5 hover:bg-[#f0d88a] transition-colors disabled:opacity-50"
      >
        {saving ? 'Saving…' : 'Add film'}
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
