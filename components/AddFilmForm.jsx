'use client';

import LanguageInput from './LanguageInput';

import { useState } from 'react';
import { createClient } from '@/lib/supabase';
import {readAll} from '@/lib/paged-query';
import {titleKey} from '@/lib/reconcile';

const initialState = {
  title: '',
  year: '',
  language: '',
  genre: '',
  letterboxd_url: '',
  account_id: '',
  poster_path: '',
};

export default function AddFilmForm({ accounts, onAdded }) {
  const [form, setForm] = useState(initialState);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');
  const [posterResults, setPosterResults] = useState(null); // null = not searched yet, [] = no matches
  const [posterSearching, setPosterSearching] = useState(false);
  const [posterError, setPosterError] = useState('');
  const [posterQuery, setPosterQuery] = useState(''); // editable search text, separate from film title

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

  async function handleSubmit(e) {
    e.preventDefault();
    setSaveError('');
    setSuccessMsg('');

    if (!form.title.trim()) {
      setSaveError('Title is required.');
      return;
    }

    if(form.year && (!Number.isInteger(Number(form.year)) || Number(form.year)<1 || Number(form.year)>9999)){setSaveError('Enter a valid release year.');return;}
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
      poster_path: form.poster_path || null,
    };

    // Warn about possible duplicates without forbidding deliberate copies on different accounts.
    try {
      const candidates=await readAll(()=>{let q=supabase.from('films').select('id,title,year,account_id,letterboxd_url').eq('is_series',false);q=payload.year?q.eq('year',payload.year):q.is('year',null);return q.order('id');});
      const key=titleKey(payload.title,payload.year), duplicate=candidates.find(f=>key?titleKey(f.title,f.year)===key:f.title.trim().toLowerCase()===payload.title.toLowerCase());
      if(duplicate&&!window.confirm(`A similar film is already indexed (${duplicate.account_id||'unassigned'}). Add another copy?`)){setSaving(false);return;}
    }catch(e){setSaving(false);setSaveError('Could not check for existing entries: '+e.message);return;}
    try {
      const { error } = await supabase.from('films').insert(payload);
      if (error) throw error;
    } catch (failure) {
      setSaveError(`Could not confirm the film was saved. Your entries are still in this form. ${failure.message}`);
      return;
    } finally {
      setSaving(false);
    }

    setSuccessMsg(`"${payload.title}" added.`);
    setForm({ ...initialState, account_id: form.account_id }); // keep account selected for fast repeat entry
    setPosterResults(null);
    onAdded?.();
  }

  const profiles = [...new Set(accounts.map((a) => a.profile))].sort();

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-4">
      {saveError && <Banner type="error">{saveError}</Banner>}
      {successMsg && <Banner type="success">{successMsg}</Banner>}

      <div className="grid grid-cols-[minmax(0,1fr)_6rem] gap-2">
        <Field label="Title" className="min-w-0">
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

      {/* Poster picker — you choose the right regional/remake match, TMDB just supplies candidates */}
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

      {posterError && <p className="text-xs text-danger -mt-2">{posterError}</p>}

      {posterResults && (
        <div className="flex flex-col gap-2 -mt-2 p-2 bg-bg3 border border-border rounded-md">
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
                No TMDB matches for &ldquo;{posterQuery}&rdquo;. Try editing the search text above —
                e.g. drop symbols like <span className="font-mono">#</span>, or try an alternate title.
              </p>
            ) : (
              posterResults.map((c) => (
                <button
                  key={c.tmdb_id}
                  type="button"
                  onClick={() => pickPoster(c)}
                  title={`${c.title}${c.year ? ` (${c.year})` : ''}`}
                  className="group flex flex-col items-center gap-1 w-16"
                >
                  {c.poster_thumb ? (
                    <img
                      src={c.poster_thumb}
                      alt={c.title}
                      className="w-16 h-24 object-cover rounded border border-border group-hover:border-accent transition-colors"
                    />
                  ) : (
                    <div className="w-16 h-24 rounded border border-border bg-bg2 flex items-center justify-center text-[0.55rem] text-muted-dim text-center px-1">
                      no image
                    </div>
                  )}
                  <span className="text-[0.6rem] text-muted-dim">{c.year || '—'}</span>
                </button>
              ))
            )}
            <button
              type="button"
              onClick={() => setPosterResults(null)}
              className="self-start text-xs text-muted-dim hover:text-text ml-auto"
            >
              Close
            </button>
          </div>
        </div>
      )}

      <div className="grid grid-cols-2 gap-2">
        <Field label="Language" className="min-w-0">
          <LanguageInput value={form.language} onChange={(value) => update('language', value)} className={inputClass} />
        </Field>
        <Field label="Genre" className="min-w-0">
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
        className="mt-1 bg-accent text-bg font-medium text-sm rounded-md py-2.5 hover:opacity-85 transition-colors disabled:opacity-50"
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
