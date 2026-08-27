'use client';

import { useMemo, useState } from 'react';
import { createClient } from '@/lib/supabase';

export default function EditFilmPanel({ films, accounts, onChanged }) {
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
    return films.filter((f) => f.title.toLowerCase().includes(q)).slice(0, 8);
  }, [films, query]);

  function selectFilm(film) {
    setSelectedId(film.id);
    setForm({
      title: film.title || '',
      year: film.year ?? '',
      language: film.language || '',
      genre: film.genre || '',
      letterboxd_url: film.letterboxd_url || '',
      account_id: film.account_id || '',
    });
    setQuery('');
    setError('');
    setSuccessMsg('');
    setConfirmingDelete(false);
  }

  function update(field, value) {
    setForm((f) => ({ ...f, [field]: value }));
  }

  async function handleSave(e) {
    e.preventDefault();
    setError('');
    setSuccessMsg('');
    setSaving(true);

    const supabase = createClient();
    const { error: updateError } = await supabase
      .from('films')
      .update({
        title: form.title.trim(),
        year: form.year ? Number(form.year) : null,
        language: form.language || null,
        genre: form.genre || null,
        letterboxd_url: form.letterboxd_url || null,
        account_id: form.account_id || null,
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
    const { error: deleteError } = await supabase.from('films').delete().eq('id', selectedId);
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

  const profiles = [...new Set(accounts.map((a) => a.profile))].sort();

  return (
    <div>
      <div className="relative">
        <input
          type="text"
          placeholder="Search a film to edit…"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          className={inputClass}
        />
        {results.length > 0 && (
          <div className="absolute z-10 top-full mt-1 left-0 right-0 bg-bg3 border border-border rounded-md overflow-hidden shadow-lg">
            {results.map((film) => (
              <button
                key={film.id}
                type="button"
                onClick={() => selectFilm(film)}
                className="w-full text-left px-3 py-2 text-sm hover:bg-bg2 transition-colors flex items-center justify-between"
              >
                <span>{film.title}</span>
                <span className="text-xs text-muted font-mono">{film.year || ''}</span>
              </button>
            ))}
          </div>
        )}
      </div>

      {form && (
        <form onSubmit={handleSave} className="flex flex-col gap-4 mt-4">
          {error && <Banner type="error">{error}</Banner>}
          {successMsg && <Banner type="success">{successMsg}</Banner>}

          <div className="flex gap-2">
            <Field label="Title" className="flex-1">
              <input
                type="text"
                value={form.title}
                onChange={(e) => update('title', e.target.value)}
                className={inputClass}
                required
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
              />
            </Field>
            <Field label="Genre" className="flex-1">
              <input
                type="text"
                value={form.genre}
                onChange={(e) => update('genre', e.target.value)}
                className={inputClass}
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
