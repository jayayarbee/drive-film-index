'use client';

import { useState } from 'react';
import { createClient } from '@/lib/supabase';
import AccountBadge from './AccountBadge';
import { PencilIcon, XIcon, TrashIcon } from './icons';

const inputClass =
  'w-full bg-bg3 border border-border rounded-md px-3 py-2 text-sm outline-none focus:border-accent transition-colors';

export default function FilmDetailPanel({ film, accounts, onClose, onChanged, className = '', initialEditing = false }) {
  const [editing, setEditing] = useState(initialEditing);
  const [form, setForm] = useState(() => toForm(film));
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [confirmingDelete, setConfirmingDelete] = useState(false);
  const [posterResults, setPosterResults] = useState(null);
  const [posterSearching, setPosterSearching] = useState(false);
  const [posterError, setPosterError] = useState('');
  const [posterQuery, setPosterQuery] = useState('');

  const profiles = [...new Set(accounts.map((a) => a.profile))].sort();

  function startEdit() {
    setForm(toForm(film));
    setError('');
    setConfirmingDelete(false);
    setPosterResults(null);
    setPosterError('');
    setEditing(true);
  }

  function update(field, value) {
    setForm((f) => ({ ...f, [field]: value }));
  }

  async function findPoster(queryOverride) {
    const query = (queryOverride ?? posterQuery ?? form.title).trim();
    if (!query) return;
    setPosterQuery(query);
    setPosterSearching(true);
    setPosterError('');
    setPosterResults(null);
    try {
      const params = new URLSearchParams({ title: query });
      if (form.year) params.set('year', form.year);
      const res = await fetch(`/api/tmdb?${params.toString()}`);
      const data = await res.json();
      if (!res.ok) {
        setPosterError(data.error || 'TMDB lookup failed.');
        setPosterResults([]);
        return;
      }
      setPosterResults(data.results || []);
    } catch {
      setPosterError('Could not reach TMDB.');
      setPosterResults([]);
    } finally {
      setPosterSearching(false);
    }
  }

  function openPosterSearch() {
    setPosterQuery(form.title.trim());
    findPoster(form.title.trim());
  }

  function pickPoster(candidate) {
    update('poster_path', candidate.poster_path || '');
    setPosterResults(null);
  }

  async function handleSave(e) {
    e.preventDefault();
    setError('');
    if(!form.title.trim()){setError('Title is required.');return;}
    if(form.year && (!Number.isInteger(Number(form.year)) || Number(form.year)<1 || Number(form.year)>9999)){setError('Enter a valid four-digit release year.');return;}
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
        poster_path: form.poster_path || null,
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

          {/* Poster picker */}
          <div className="flex items-center gap-3">
            {form.poster_path ? (
              <img
                src={`https://image.tmdb.org/t/p/w92${form.poster_path}`}
                alt=""
                className="w-10 h-[60px] object-cover rounded border border-border"
              />
            ) : (
              <div className="w-10 h-[60px] rounded border border-border bg-bg3 flex items-center justify-center text-muted-dim text-[0.6rem]">
                none
              </div>
            )}
            <button
              type="button"
              onClick={openPosterSearch}
              disabled={!form.title.trim() || posterSearching}
              className="text-xs px-3 py-2 rounded-md border border-border text-muted hover:text-text hover:border-border-hover transition-colors disabled:opacity-40"
            >
              {posterSearching ? 'Searching…' : form.poster_path ? 'Change poster' : 'Find poster'}
            </button>
            {form.poster_path && (
              <button
                type="button"
                onClick={() => update('poster_path', '')}
                className="text-xs text-muted-dim hover:text-danger transition-colors"
              >
                Remove
              </button>
            )}
          </div>
          {posterError && <p className="text-xs text-danger">{posterError}</p>}
          {posterResults && (
            <div className="flex flex-col gap-2 p-2 bg-bg3 border border-border rounded-md">
              <div className="flex gap-2">
                <input
                  type="text"
                  value={posterQuery}
                  onChange={(e) => setPosterQuery(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      findPoster();
                    }
                  }}
                  placeholder="Try a different title/spelling…"
                  className="flex-1 bg-bg2 border border-border rounded-md px-2 py-1.5 text-xs outline-none focus:border-accent"
                />
                <button
                  type="button"
                  onClick={() => findPoster()}
                  disabled={posterSearching || !posterQuery.trim()}
                  className="text-xs px-3 py-1.5 rounded-md bg-accent text-bg font-medium disabled:opacity-40"
                >
                  Search
                </button>
              </div>
              <div className="flex flex-wrap gap-2">
              {posterResults.length === 0 ? (
                <p className="text-xs text-muted py-1">
                  No TMDB matches for &ldquo;{posterQuery}&rdquo;. Try editing the search text above.
                </p>
              ) : (
                posterResults.map((c) => (
                  <button
                    key={c.tmdb_id}
                    type="button"
                    onClick={() => pickPoster(c)}
                    title={`${c.title}${c.year ? ` (${c.year})` : ''}`}
                    className="group flex flex-col items-center gap-1 w-14"
                  >
                    {c.poster_thumb ? (
                      <img
                        src={c.poster_thumb}
                        alt={c.title}
                        className="w-14 h-20 object-cover rounded border border-border group-hover:border-accent transition-colors"
                      />
                    ) : (
                      <div className="w-14 h-20 rounded border border-border bg-bg2 flex items-center justify-center text-[0.55rem] text-muted-dim text-center px-1">
                        no image
                      </div>
                    )}
                    <span className="text-[0.6rem] text-muted-dim">{c.year || '—'}</span>
                  </button>
                ))
              )}
              </div>
            </div>
          )}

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
    poster_path: film.poster_path || '',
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
