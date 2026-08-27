'use client';

import { useState } from 'react';
import { createClient } from '@/lib/supabase';
import AccountBadge from './AccountBadge';
import { PencilIcon, XIcon, TrashIcon } from './icons';

const inputClass =
  'w-full bg-bg3 border border-border rounded-md px-3 py-2 text-sm outline-none focus:border-accent transition-colors';

export default function FilmDetailPanel({ film, accounts, onClose, onChanged, className = '' }) {
  const [editing, setEditing] = useState(false);
  const [form, setForm] = useState(() => toForm(film));
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [confirmingDelete, setConfirmingDelete] = useState(false);

  const profiles = [...new Set(accounts.map((a) => a.profile))].sort();

  function startEdit() {
    setForm(toForm(film));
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
      .eq('id', film.id);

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
    const { error: deleteError } = await supabase.from('films').delete().eq('id', film.id);
    setSaving(false);
    if (deleteError) {
      setError(deleteError.message);
      return;
    }
    onChanged?.();
    onClose?.();
  }

  return (
    <div className={`bg-bg2 border border-border rounded-lg p-4 h-fit ${className}`}>
      <div className="flex items-start justify-between mb-3 gap-2">
        <h3 className="font-display font-bold text-lg leading-tight pr-2">{film.title}</h3>
        <div className="flex items-center gap-1 shrink-0">
          {!editing && (
            <button
              onClick={startEdit}
              aria-label="Edit film"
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

      {error && <div className="text-sm rounded-md px-3 py-2 mb-3 bg-danger/15 text-danger">{error}</div>}

      {!editing ? (
        <dl className="flex flex-col gap-2 text-sm">
          <Row label="Year" value={film.year || '—'} />
          <Row label="Language" value={film.language || '—'} />
          <Row label="Genre" value={film.genre || '—'} />
          <Row label="Account" value={<AccountBadge accountId={film.account_id} size="md" />} />
          <Row label="Email" value={film.accounts?.email || '—'} />
          <div>
            <dt className="text-xs uppercase tracking-wider text-muted mb-1">Letterboxd</dt>
            <dd>
              {film.letterboxd_url ? (
                <a
                  href={film.letterboxd_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-accent2 hover:text-accent font-mono text-xs break-all"
                >
                  {film.letterboxd_url}
                </a>
              ) : (
                <span className="text-muted-dim font-mono text-xs">not set</span>
              )}
            </dd>
          </div>
        </dl>
      ) : (
        <form onSubmit={handleSave} className="flex flex-col gap-3">
          <Field label="Title">
            <input
              type="text"
              value={form.title}
              onChange={(e) => update('title', e.target.value)}
              className={inputClass}
              required
            />
          </Field>
          <div className="flex gap-2">
            <Field label="Year" className="flex-1">
              <input
                type="number"
                value={form.year}
                onChange={(e) => update('year', e.target.value)}
                className={inputClass}
              />
            </Field>
            <Field label="Language" className="flex-1">
              <input
                type="text"
                value={form.language}
                onChange={(e) => update('language', e.target.value)}
                className={inputClass}
              />
            </Field>
          </div>
          <Field label="Genre">
            <input
              type="text"
              value={form.genre}
              onChange={(e) => update('genre', e.target.value)}
              className={inputClass}
            />
          </Field>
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

          <div className="flex gap-2 mt-1">
            <button
              type="submit"
              disabled={saving}
              className="flex-1 bg-accent text-bg font-medium text-sm rounded-md py-2.5 hover:bg-[#f0d88a] transition-colors disabled:opacity-50"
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
                <TrashIcon size={14} /> Delete film
              </button>
            ) : (
              <button
                type="button"
                onClick={handleDelete}
                disabled={saving}
                className="w-full py-2 rounded-md bg-danger text-bg text-sm font-medium hover:bg-danger/80 transition-colors"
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

function toForm(film) {
  return {
    title: film.title || '',
    year: film.year ?? '',
    language: film.language || '',
    genre: film.genre || '',
    letterboxd_url: film.letterboxd_url || '',
    account_id: film.account_id || '',
  };
}

function Row({ label, value }) {
  return (
    <div className="flex items-center justify-between gap-2">
      <dt className="text-xs uppercase tracking-wider text-muted">{label}</dt>
      <dd className="text-right">{value}</dd>
    </div>
  );
}

function Field({ label, children, className = '' }) {
  return (
    <div className={className}>
      <label className="block text-xs uppercase tracking-wider text-muted mb-1.5">{label}</label>
      {children}
    </div>
  );
}
