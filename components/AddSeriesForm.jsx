'use client';

import { useState } from 'react';
import { createClient } from '@/lib/supabase';
import LanguageInput from './LanguageInput';
import SeriesPosterPicker from './SeriesPosterPicker';
import { readAll } from '@/lib/paged-query';

const initialState = {
  series_name: '',
  year: '',
  genre: '',
  language: '',
  poster_path: '',
  series_url: '',
  season_number: '',
  episode_count: '',
};

export default function AddSeriesForm({ accounts, onAdded }) {
  const [form, setForm] = useState(initialState);
  const [mode, setMode] = useState('single'); // 'single' | 'scattered'
  const [singleAccount, setSingleAccount] = useState('');
  const [perEpisodeAccounts, setPerEpisodeAccounts] = useState({}); // { 1: 'F01', 2: 'F01', ... }
  const [saving, setSaving] = useState(false);
  const [savedSeries, setSavedSeries] = useState(null);
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  function update(field, value) {
    setForm((f) => ({
      ...f,
      [field]: value,
      ...(['series_name', 'year'].includes(field) ? { poster_path: '' } : {}),
    }));
  }

  const episodeCount = Math.min(1000, Math.max(0, parseInt(form.episode_count, 10) || 0));
  const seasonNum = parseInt(form.season_number, 10) || 0;
  const seasonPadded = form.season_number ? `S${String(seasonNum).padStart(2, '0')}` : '';
  const profiles = [...new Set(accounts.map((a) => a.profile))].sort();

  function setEpisodeAccount(epNum, accountId) {
    setPerEpisodeAccounts((prev) => ({ ...prev, [epNum]: accountId }));
  }

  function applySingleToAll() {
    if (!singleAccount) return;
    const next = {};
    for (let i = 1; i <= episodeCount; i++) next[i] = singleAccount;
    setPerEpisodeAccounts(next);
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    setSuccessMsg('');

    if (!form.series_name.trim()) {
      setError('Series name is required.');
      return;
    }
    if (!Number.isInteger(Number(form.season_number)) || seasonNum < 1 || seasonNum > 99) {
      setError('Season number must be an integer from 1 to 99.');
      return;
    }
    if (!Number.isInteger(Number(form.episode_count)) || Number(form.episode_count)>1000 || episodeCount < 1) {
      setError('Episode count must be an integer from 1 to 1000.');
      return;
    }

    const accountFor = (epNum) =>
      mode === 'single' ? singleAccount : perEpisodeAccounts[epNum];

    const missing = [];
    for (let i = 1; i <= episodeCount; i++) {
      if (!accountFor(i)) missing.push(i);
    }
    if (missing.length > 0) {
      setError(
        mode === 'single'
          ? 'Pick an account to apply to all episodes.'
          : `Missing account for episode${missing.length > 1 ? 's' : ''}: ${missing.join(', ')}`
      );
      return;
    }

    setSaving(true);
    let series = savedSeries;
    try {
      const supabase = createClient();
      const name = form.series_name.trim();
      if (!series) {
        const { data: existing, error: lookupError } = await supabase
          .from('series').select('id').eq('name', name).maybeSingle();
        if (lookupError) throw lookupError;
        if (existing) {
          setError('A series with this name already exists. Open Edit → Series to add seasons or episodes.');
          return;
        }

        const { data, error: seriesError } = await supabase
          .from('series')
          .insert({
            name,
            year: form.year ? Number(form.year) : null,
            genre: form.genre || null,
            letterboxd_url: form.series_url || null,
            ...(form.poster_path ? { poster_path: form.poster_path } : {}),
          })
          .select('id')
          .single();
        if (seriesError) throw seriesError;
        series = data;
        setSavedSeries(series);
      }

      // On retry, an earlier request may have committed even if its response
      // was interrupted. Existing episodes keep their original assignments.
      const existingEpisodes = savedSeries ? await readAll(() => supabase
        .from('films')
        .select('episode_info')
        .eq('series_id', series.id)
        .eq('is_series', true)
        .eq('season_number', seasonNum)
        .order('id')) : [];
      const recorded = new Set(existingEpisodes.map(({ episode_info }) => episode_info));
      const rows = [];
      for (let i = 1; i <= episodeCount; i++) {
        const episodeInfo = seasonPadded + 'E' + String(i).padStart(2, '0');
        if (recorded.has(episodeInfo)) continue;
        rows.push({
          title: name + ' ' + episodeInfo,
          is_series: true,
          series_id: series.id,
          season_number: seasonNum,
          episode_info: episodeInfo,
          language: form.language.trim() || null,
          account_id: accountFor(i),
        });
      }

      if (rows.length) {
        const { error: insertError } = await supabase.from('films').insert(rows);
        if (insertError) throw insertError;
      }

      setSuccessMsg('Series and ' + episodeCount + (episodeCount === 1 ? ' episode' : ' episodes') + ' saved.');
      setSavedSeries(null);
      setForm(initialState);
      setSingleAccount('');
      setPerEpisodeAccounts({});
      setMode('single');
      onAdded?.();
    } catch (failure) {
      const message = failure?.message || 'Please try again.';
      setError(series
        ? 'Series record saved. Episode saving could not be confirmed. Retry to save any missing episodes. ' + message
        : 'Series creation could not be confirmed. Your entries are still in this form. ' + message);
    } finally {
      setSaving(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-4">
      {error && <Banner type="error">{error}</Banner>}
      {successMsg && <Banner type="success">{successMsg}</Banner>}

      <div className="grid grid-cols-[minmax(0,1fr)_6rem] gap-2">
        <Field label="Series name" className="min-w-0">
          <input
            type="text"
            value={form.series_name}
            disabled={saving || Boolean(savedSeries)}
            onChange={(e) => update('series_name', e.target.value)}
            className={inputClass}
            placeholder="Every Year After"
            required
            autoFocus
          />
        </Field>
        <Field label="Year">
          <input
            type="number"
            value={form.year}
            disabled={saving || Boolean(savedSeries)}
            onChange={(e) => update('year', e.target.value)}
            className={`${inputClass} w-24`}
          />
        </Field>
      </div>

      <div className="grid grid-cols-2 gap-2">
        <Field label="Language" className="min-w-0">
          <LanguageInput value={form.language} onChange={(value) => update('language', value)} className={inputClass} disabled={saving || Boolean(savedSeries)} />
        </Field>
        <Field label="Genre" className="min-w-0">
          <input
            type="text"
            value={form.genre}
            disabled={saving || Boolean(savedSeries)}
            onChange={(e) => update('genre', e.target.value)}
            className={inputClass}
            placeholder="Drama, Romance"
          />
        </Field>
      </div>

      <SeriesPosterPicker
        key={JSON.stringify([form.series_name, form.year])}
        title={form.series_name}
        year={form.year}
        value={form.poster_path}
        onChange={(posterPath) => update('poster_path', posterPath)}
        canSave={!saving && !savedSeries}
        unavailableMessage=""
      />

      <Field label="Series URL">
        <input
          type="text"
          value={form.series_url}
          disabled={saving || Boolean(savedSeries)}
          onChange={(e) => update('series_url', e.target.value)}
          className={inputClass}
        />
      </Field>

      {!savedSeries && (
        <p className="text-xs text-muted-dim -mt-2">
          Use Edit → Series to add seasons or episodes to an existing series.
        </p>
      )}

      <div className="space-y-2 border-t border-border pt-4">
        <h3 className="text-sm font-medium">Season and episodes</h3>
        <div className="grid grid-cols-2 gap-2 sm:max-w-xs">
          <Field label="Season number">
            <input
              type="number"
              min="1"
              value={form.season_number}
              disabled={saving || Boolean(savedSeries)}
              onChange={(e) => update('season_number', e.target.value)}
              className={inputClass}
              placeholder="1"
            />
          </Field>
          <Field label="Episode count">
            <input
              type="number"
              min="1"
              value={form.episode_count}
              disabled={saving || Boolean(savedSeries)}
              onChange={(e) => update('episode_count', e.target.value)}
              className={inputClass}
              placeholder="8"
            />
          </Field>
        </div>
        {seasonPadded && episodeCount > 0 && (
          <div className="text-xs text-muted font-mono">
            → {seasonPadded}E01 … {seasonPadded}E{String(episodeCount).padStart(2, '0')}
          </div>
        )}
      </div>

      {episodeCount > 0 && (
        <div className="border border-border rounded-md p-3 bg-bg3/40">
          <h3 className="mb-2 text-sm font-medium">Storage assignments</h3>
          <div className="flex gap-1 mb-3">
            <button
              type="button"
              onClick={() => setMode('single')}
              className={`flex-1 text-xs py-1.5 rounded transition-colors ${
                mode === 'single' ? 'bg-accent text-bg font-medium' : 'bg-bg3 text-muted'
              }`}
            >
              All in one account
            </button>
            <button
              type="button"
              onClick={() => setMode('scattered')}
              className={`flex-1 text-xs py-1.5 rounded transition-colors ${
                mode === 'scattered' ? 'bg-accent text-bg font-medium' : 'bg-bg3 text-muted'
              }`}
            >
              Scattered across accounts
            </button>
          </div>

          {mode === 'single' ? (
            <div className="flex gap-2">
              <select
                value={singleAccount}
                onChange={(e) => setSingleAccount(e.target.value)}
                className={`${inputClass} cursor-pointer flex-1`}
              >
                <option value="">Choose account…</option>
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
              <button
                type="button"
                onClick={applySingleToAll}
                disabled={!singleAccount}
                className="px-3 text-xs rounded-md border border-border hover:border-accent transition-colors disabled:opacity-40"
              >
                Apply to all {episodeCount}
              </button>
            </div>
          ) : (
            <div className="flex flex-col gap-1.5 max-h-72 overflow-y-auto">
              {Array.from({ length: episodeCount }, (_, i) => i + 1).map((epNum) => (
                <div key={epNum} className="flex items-center gap-2">
                  <span className="font-mono text-xs text-muted w-20 shrink-0">
                    {seasonPadded}E{String(epNum).padStart(2, '0')}
                  </span>
                  <select
                    value={perEpisodeAccounts[epNum] || ''}
                    onChange={(e) => setEpisodeAccount(epNum, e.target.value)}
                    className={`${inputClass} cursor-pointer text-xs py-1.5`}
                  >
                    <option value="">Choose account…</option>
                    {profiles.map((profile) => (
                      <optgroup key={profile} label={`Profile ${profile}`}>
                        {accounts
                          .filter((a) => a.profile === profile)
                          .map((a) => (
                            <option key={a.id} value={a.id}>
                              {a.id}
                            </option>
                          ))}
                      </optgroup>
                    ))}
                  </select>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      <button
        type="submit"
        disabled={saving || episodeCount < 1}
        className="mt-1 bg-accent text-bg font-medium text-sm rounded-md py-2.5 hover:opacity-85 transition-colors disabled:opacity-50"
      >
        {saving ? 'Saving…' : savedSeries ? 'Retry episode save' : `Add ${episodeCount || ''} episode${episodeCount !== 1 ? 's' : ''}`}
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
  return <div role={type === 'error' ? 'alert' : 'status'} className={`text-sm rounded-md px-3 py-2 ${cls}`}>{children}</div>;
}
