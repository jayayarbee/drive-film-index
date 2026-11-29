'use client';

import { useMemo, useState } from 'react';
import { createClient } from '@/lib/supabase';
import { parseEpisodeInfo, lastEpisodeNumber } from '@/lib/episodes';
import SeriesPosterPicker from './SeriesPosterPicker';
import LanguageInput from './LanguageInput';
import { seriesLanguages } from '@/lib/languages';

function seriesForm(series) {
  const languages = series ? seriesLanguages(series.episodes) : [];
  return series ? {
    name: series.name,
    year: series.year ?? '',
    genre: series.genre || '',
    letterboxd_url: series.letterboxd_url || '',
    poster_path: series.poster_path || '',
    language: languages.length === 1 ? languages[0] : '',
    languageEdited: false,
  } : null;
}

function assignedAccounts(series) {
  return Object.fromEntries((series?.episodes ?? []).map((episode) => [episode.id, episode.account_id || '']));
}

export default function EditSeriesPanel({ seriesList = [], initialSeries = null, accounts, onChanged }) {
  const [query, setQuery] = useState('');
  const [selected, setSelected] = useState(initialSeries);
  const [form, setForm] = useState(() => seriesForm(initialSeries));
  const [episodeAccounts, setEpisodeAccounts] = useState(() => assignedAccounts(initialSeries));
  const [bulkAccountBySeason, setBulkAccountBySeason] = useState({}); // { seasonNum: accountId }
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');
  const [confirmingDeleteSeason, setConfirmingDeleteSeason] = useState(null);
  const [confirmingDeleteSeries, setConfirmingDeleteSeries] = useState(false);

  // "Add to this series" — either a fresh season, or more episodes appended
  // to an existing season. Kept separate from the main save form so it can
  // insert immediately without bundling into the series-field save.
  const [addMode, setAddMode] = useState(null); // null | 'new-season' | 'add-episodes'
  const [addTargetSeason, setAddTargetSeason] = useState(''); // for 'add-episodes'
  const [newSeasonNumber, setNewSeasonNumber] = useState('');
  const [addCount, setAddCount] = useState('');
  const [addAccountMode, setAddAccountMode] = useState('single');
  const [addSingleAccount, setAddSingleAccount] = useState('');
  const [addPerEpisodeAccounts, setAddPerEpisodeAccounts] = useState({});
  const [addSaving, setAddSaving] = useState(false);
  const [addError, setAddError] = useState('');

  const results = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return [];
    return seriesList.filter((s) => s.name.toLowerCase().includes(q)).slice(0, 8);
  }, [seriesList, query]);

  function selectSeries(series) {
    setSelected(series);
    setForm(seriesForm(series));
    setEpisodeAccounts(assignedAccounts(series));
    setBulkAccountBySeason({});
    setQuery('');
    setError('');
    setSuccessMsg('');
    setConfirmingDeleteSeason(null);
    setConfirmingDeleteSeries(false);
    setAddMode(null);
    setAddTargetSeason('');
    setNewSeasonNumber('');
    setAddCount('');
    setAddAccountMode('single');
    setAddSingleAccount('');
    setAddPerEpisodeAccounts({});
    setAddError('');
  }

  function update(field, value) {
    setForm((f) => ({ ...f, [field]: value, ...(field === 'language' ? { languageEdited: true } : {}) }));
  }

  const seasons = useMemo(() => {
    if (!selected) return [];
    const nums = [...new Set(selected.episodes.map((e) => e.season_number).filter(Boolean))];
    return nums.sort((a, b) => a - b);
  }, [selected]);

  function episodesForSeason(seasonNum) {
    return selected.episodes
      .filter((e) => e.season_number === seasonNum)
      .sort((a, b) => (a.episode_info || '').localeCompare(b.episode_info || ''));
  }

  function applyBulkToSeason(seasonNum) {
    const accountId = bulkAccountBySeason[seasonNum];
    if (!accountId) return;
    const next = { ...episodeAccounts };
    episodesForSeason(seasonNum).forEach((ep) => {
      next[ep.id] = accountId;
    });
    setEpisodeAccounts(next);
  }

  // Highest existing episode number within a season, parsed from
  // episode_info like "S01E07" -> 7. Used to continue numbering when
  // appending more episodes rather than restarting at 1.
  function highestEpisodeNumber(seasonNum) {
    const nums = episodesForSeason(seasonNum)
      .map((ep) => lastEpisodeNumber(ep.episode_info))
      .filter((n) => n > 0);
    return nums.length ? Math.max(...nums) : 0;
  }

  const addEpisodeCount = Math.min(1000, Math.max(0, parseInt(addCount, 10) || 0));
  const addStartNum =
    addMode === 'add-episodes' && addTargetSeason ? highestEpisodeNumber(Number(addTargetSeason)) + 1 : 1;
  const addSeasonNum =
    addMode === 'new-season' ? parseInt(newSeasonNumber, 10) || 0 : Number(addTargetSeason) || 0;
  const addSeasonPadded = addSeasonNum ? `S${String(addSeasonNum).padStart(2, '0')}` : '';

  function setAddEpisodeAccount(epNum, accountId) {
    setAddPerEpisodeAccounts((prev) => ({ ...prev, [epNum]: accountId }));
  }

  function applyAddSingleToAll() {
    if (!addSingleAccount) return;
    const next = {};
    for (let i = addStartNum; i < addStartNum + addEpisodeCount; i++) next[i] = addSingleAccount;
    setAddPerEpisodeAccounts(next);
  }

  async function handleAddToSeries() {
    setAddError('');

    if (addMode === 'new-season') {
      if (!Number.isInteger(Number(newSeasonNumber)) || addSeasonNum < 1 || addSeasonNum>99) {
        setAddError('Enter a valid season number.');
        return;
      }
      if (seasons.includes(addSeasonNum)) {
        setAddError(`Season ${addSeasonNum} already exists — use "Add episodes" instead.`);
        return;
      }
    }
    if (addMode === 'add-episodes' && !addTargetSeason) {
      setAddError('Pick which season to add episodes to.');
      return;
    }
    if (!Number.isInteger(Number(addCount)) || Number(addCount)>1000 || addEpisodeCount < 1 || addStartNum+addEpisodeCount-1>9999) {
      setAddError('Episode count must be an integer from 1 to 1000 and numbering must stay within 9999.');
      return;
    }

    if(addMode==='add-episodes' && episodesForSeason(addSeasonNum).some(ep=>parseEpisodeInfo(ep.episode_info).kind==='whole')){setAddError('This season has a whole-season entry. Review it before appending numbered episodes.');return;}

    const accountFor = (epNum) =>
      addAccountMode === 'single' ? addSingleAccount : addPerEpisodeAccounts[epNum];

    const missing = [];
    for (let i = addStartNum; i < addStartNum + addEpisodeCount; i++) {
      if (!accountFor(i)) missing.push(i);
    }
    if (missing.length > 0) {
      setAddError(
        addAccountMode === 'single'
          ? 'Pick an account to apply to all episodes.'
          : `Missing account for episode${missing.length > 1 ? 's' : ''}: ${missing.join(', ')}`
      );
      return;
    }

    setAddSaving(true);
    const supabase = createClient();
    const languages = seriesLanguages(selected.episodes);
    const episodeLanguage = selected.episodes.length === 0
      ? form.language.trim() || null
      : languages.length === 1 ? languages[0] : null;

    const rows = [];
    for (let i = addStartNum; i < addStartNum + addEpisodeCount; i++) {
      const epCode = `${addSeasonPadded}E${String(i).padStart(2, '0')}`;
      rows.push({
        title: `${selected.name} ${epCode}`,
        is_series: true,
        series_id: selected.id,
        season_number: addSeasonNum,
        episode_info: epCode,
        language: episodeLanguage,
        account_id: accountFor(i),
      });
    }

    const { error: insertError } = await supabase.from('films').insert(rows);
    setAddSaving(false);

    if (insertError) {
      setAddError(insertError.message);
      return;
    }

    setAddMode(null);
    setAddTargetSeason('');
    setNewSeasonNumber('');
    setAddCount('');
    setAddSingleAccount('');
    setAddPerEpisodeAccounts({});
    setSuccessMsg(
      `${addEpisodeCount} episode${addEpisodeCount > 1 ? 's' : ''} added to ${addSeasonPadded}.`
    );
    onChanged?.({ resetEditor: true });
    // Re-select to refresh `selected` with the newly added episodes once
    // the parent's data refresh completes and passes updated seriesList in.
    setSelected(null);
    setForm(null);
  }

  async function handleSave(e) {
    e.preventDefault();
    setError('');
    setSuccessMsg('');
    if(!form.name.trim()){setError('Series name is required.');return;}
    const language = form.language.trim() || null;
    if (form.languageEdited && language && selected.episodes.length === 0) {
      setError('Add the first season to save the series language.');
      return;
    }
    setSaving(true);

    const supabase = createClient();

    const { error: seriesUpdateError } = await supabase
      .from('series')
      .update({
        name: form.name.trim(),
        year: form.year ? Number(form.year) : null,
        genre: form.genre || null,
        letterboxd_url: form.letterboxd_url || null,
        ...(Object.hasOwn(selected, 'poster_path') && form.poster_path !== (selected.poster_path || '')
          ? { poster_path: form.poster_path || null }
          : {}),
      })
      .eq('id', selected.id);

    if (seriesUpdateError) {
      setSaving(false);
      setError(seriesUpdateError.message);
      return;
    }

    if (form.languageEdited && selected.episodes.length > 0) {
      const { error: languageError } = await supabase
        .from('films')
        .update({ language })
        .eq('is_series', true)
        .eq('series_id', selected.id);
      if (languageError) {
        setSaving(false);
        setError(`Series details were saved, but the episode language update failed: ${languageError.message}`);
        onChanged?.();
        return;
      }
    }

    // Push any per-episode account reassignments.
    const changedEpisodes = selected.episodes.filter(
      (ep) => episodeAccounts[ep.id] !== (ep.account_id || '')
    );
    for (const ep of changedEpisodes) {
      const { error: epError } = await supabase
        .from('films')
        .update({ account_id: episodeAccounts[ep.id] || null })
        .eq('id', ep.id);
      if (epError) {
        setSaving(false);
        setError(`Series details were saved, but some episode changes may not have been saved: ${epError.message}. Reopen this series to review the current records.`);
        onChanged?.();
        return;
      }
    }

    setSaving(false);
    setSuccessMsg('Saved.');
    setSelected({
      ...selected,
      ...(Object.hasOwn(selected, 'poster_path') ? { poster_path: form.poster_path || null } : {}),
      episodes: selected.episodes.map((episode) => ({
        ...episode,
        ...(form.languageEdited ? { language } : {}),
        account_id: episodeAccounts[episode.id] || null,
      })),
    });
    setForm((current) => ({ ...current, language: language || '', languageEdited: false }));
    onChanged?.();
  }

  async function handleDeleteSeason(seasonNum) {
    setSaving(true);
    const supabase = createClient();
    const ids = episodesForSeason(seasonNum).map((ep) => ep.id);
    const { error: deleteError } = await supabase.from('films').delete().in('id', ids);
    setSaving(false);

    if (deleteError) {
      setError(deleteError.message);
      return;
    }

    setConfirmingDeleteSeason(null);
    setSelected(null);
    setForm(null);
    onChanged?.({ resetEditor: true });
  }

  async function handleDeleteSeries() {
    setSaving(true);
    const supabase = createClient();
    // Episode rows reference series via series_id with `on delete cascade`,
    // so deleting the series row removes every season/episode in one go.
    const { error: deleteError } = await supabase
      .from('series')
      .delete()
      .eq('id', selected.id);
    setSaving(false);

    if (deleteError) {
      setError(deleteError.message);
      return;
    }

    setConfirmingDeleteSeries(false);
    setSelected(null);
    setForm(null);
    onChanged?.({ resetEditor: true });
  }

  const profiles = [...new Set(accounts.map((a) => a.profile))].sort();

  return (
    <div>
      {!initialSeries && <div className="relative">
        <input
          type="text"
          placeholder="Search a series to edit…"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          className={inputClass}
        />
        {results.length > 0 && (
          <div className="absolute z-10 top-full mt-1 left-0 right-0 bg-bg3 border border-border rounded-md overflow-hidden shadow-lg">
            {results.map((s) => (
              <button
                key={s.id}
                type="button"
                onClick={() => selectSeries(s)}
                className="w-full text-left px-3 py-2 text-sm hover:bg-bg2 transition-colors flex items-center justify-between"
              >
                <span>{s.name}</span>
                <span className="text-xs text-muted font-mono">
                  {s.episodes.length} episode{s.episodes.length !== 1 ? 's' : ''}
                </span>
              </button>
            ))}
          </div>
        )}
      </div>}

      {form && selected && (
        <form onSubmit={handleSave} className="flex flex-col gap-4 mt-4">
          {error && <Banner type="error">{error}</Banner>}
          {successMsg && <Banner type="success">{successMsg}</Banner>}

          <SeriesPosterPicker
            key={selected.id}
            title={form.name}
            year={form.year}
            value={form.poster_path}
            onChange={(posterPath) => update('poster_path', posterPath)}
            canSave={Object.hasOwn(selected, 'poster_path')}
          />

          <div className="flex gap-2">
            <Field label="Series name" className="flex-1">
              <input
                type="text"
                value={form.name}
                onChange={(e) => update('name', e.target.value)}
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
              />
            </Field>
          </div>

          <Field label="Series URL">
            <input
              type="text"
              value={form.letterboxd_url}
              onChange={(e) => update('letterboxd_url', e.target.value)}
              className={inputClass}
            />
          </Field>

          <div className="flex items-center justify-between border border-danger/30 rounded-md px-3 py-2.5 bg-danger/5">
            <span className="text-xs text-muted-dim">
              Permanently delete this series and all its seasons/episodes.
            </span>
            {!confirmingDeleteSeries ? (
              <button
                type="button"
                onClick={() => setConfirmingDeleteSeries(true)}
                className="text-xs px-3 py-1.5 rounded border border-danger/40 text-danger hover:bg-danger/10 transition-colors whitespace-nowrap shrink-0"
              >
                Delete series
              </button>
            ) : (
              <button
                type="button"
                onClick={handleDeleteSeries}
                disabled={saving}
                className="text-xs px-3 py-1.5 rounded bg-danger text-bg font-medium whitespace-nowrap shrink-0"
              >
                Confirm delete?
              </button>
            )}
          </div>

          <div className="border border-border rounded-md p-3 bg-bg3/40">
            <div className="flex gap-1 mb-3">
              <button
                type="button"
                onClick={() => {
                  setAddMode(addMode === 'new-season' ? null : 'new-season');
                  setAddError('');
                }}
                className={`flex-1 text-xs py-1.5 rounded transition-colors ${
                  addMode === 'new-season' ? 'bg-accent text-bg font-medium' : 'bg-bg3 text-muted'
                }`}
              >
                Add new season
              </button>
              <button
                type="button"
                onClick={() => {
                  setAddMode(addMode === 'add-episodes' ? null : 'add-episodes');
                  setAddError('');
                }}
                disabled={seasons.length === 0}
                className={`flex-1 text-xs py-1.5 rounded transition-colors disabled:opacity-40 ${
                  addMode === 'add-episodes' ? 'bg-accent text-bg font-medium' : 'bg-bg3 text-muted'
                }`}
              >
                Add episodes to a season
              </button>
            </div>

            {addMode && (
              <div className="flex flex-col gap-3">
                {addError && <Banner type="error">{addError}</Banner>}

                <div className="flex gap-2 items-end">
                  {addMode === 'new-season' ? (
                    <Field label="New season number" className="w-36">
                      <input
                        type="number"
                        min="1"
                        value={newSeasonNumber}
                        onChange={(e) => setNewSeasonNumber(e.target.value)}
                        className={inputClass}
                        placeholder="2"
                      />
                    </Field>
                  ) : (
                    <Field label="Season" className="w-36">
                      <select
                        value={addTargetSeason}
                        onChange={(e) => setAddTargetSeason(e.target.value)}
                        className={`${inputClass} cursor-pointer`}
                      >
                        <option value="">Choose…</option>
                        {seasons.map((s) => (
                          <option key={s} value={s}>
                            Season {String(s).padStart(2, '0')} (next: E
                            {String(highestEpisodeNumber(s) + 1).padStart(2, '0')})
                          </option>
                        ))}
                      </select>
                    </Field>
                  )}
                  <Field label="How many episodes" className="w-40">
                    <input
                      type="number"
                      min="1"
                      value={addCount}
                      onChange={(e) => setAddCount(e.target.value)}
                      className={inputClass}
                      placeholder="3"
                    />
                  </Field>
                  {addSeasonPadded && addEpisodeCount > 0 && (
                    <div className="text-xs text-muted font-mono pb-2.5">
                      → {addSeasonPadded}E{String(addStartNum).padStart(2, '0')} …{' '}
                      {addSeasonPadded}E{String(addStartNum + addEpisodeCount - 1).padStart(2, '0')}
                    </div>
                  )}
                </div>

                {addEpisodeCount > 0 && (
                  <div>
                    <div className="flex gap-1 mb-2">
                      <button
                        type="button"
                        onClick={() => setAddAccountMode('single')}
                        className={`flex-1 text-xs py-1.5 rounded transition-colors ${
                          addAccountMode === 'single'
                            ? 'bg-accent text-bg font-medium'
                            : 'bg-bg3 text-muted'
                        }`}
                      >
                        All in one account
                      </button>
                      <button
                        type="button"
                        onClick={() => setAddAccountMode('scattered')}
                        className={`flex-1 text-xs py-1.5 rounded transition-colors ${
                          addAccountMode === 'scattered'
                            ? 'bg-accent text-bg font-medium'
                            : 'bg-bg3 text-muted'
                        }`}
                      >
                        Scattered
                      </button>
                    </div>

                    {addAccountMode === 'single' ? (
                      <div className="flex gap-2">
                        <select
                          value={addSingleAccount}
                          onChange={(e) => setAddSingleAccount(e.target.value)}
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
                          onClick={applyAddSingleToAll}
                          disabled={!addSingleAccount}
                          className="px-3 text-xs rounded-md border border-border hover:border-accent transition-colors disabled:opacity-40"
                        >
                          Apply to all
                        </button>
                      </div>
                    ) : (
                      <div className="flex flex-col gap-1.5 max-h-56 overflow-y-auto">
                        {Array.from(
                          { length: addEpisodeCount },
                          (_, i) => addStartNum + i
                        ).map((epNum) => (
                          <div key={epNum} className="flex items-center gap-2">
                            <span className="font-mono text-xs text-muted w-20 shrink-0">
                              {addSeasonPadded}E{String(epNum).padStart(2, '0')}
                            </span>
                            <select
                              value={addPerEpisodeAccounts[epNum] || ''}
                              onChange={(e) => setAddEpisodeAccount(epNum, e.target.value)}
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
                  type="button"
                  onClick={handleAddToSeries}
                  disabled={addSaving || addEpisodeCount < 1}
                  className="bg-accent text-bg font-medium text-sm rounded-md py-2 hover:opacity-85 transition-colors disabled:opacity-50"
                >
                  {addSaving
                    ? 'Adding…'
                    : `Add ${addEpisodeCount || ''} episode${addEpisodeCount !== 1 ? 's' : ''}`}
                </button>
              </div>
            )}
          </div>

          <div className="flex flex-col gap-3">
            {seasons.length === 0 && (
              <p className="text-xs text-muted-dim">No season number recorded for these episodes.</p>
            )}
            {seasons.map((seasonNum) => {
              const eps = episodesForSeason(seasonNum);
              return (
                <div key={seasonNum} className="border border-border rounded-md overflow-hidden">
                  <div className="flex items-center gap-2 px-3 py-2 bg-bg3/50">
                    <span className="text-xs font-mono uppercase tracking-wider text-muted flex-1">
                      Season {String(seasonNum).padStart(2, '0')} · {eps.length} episode
                      {eps.length !== 1 ? 's' : ''}
                    </span>
                    <select
                      value={bulkAccountBySeason[seasonNum] || ''}
                      onChange={(e) =>
                        setBulkAccountBySeason((prev) => ({
                          ...prev,
                          [seasonNum]: e.target.value,
                        }))
                      }
                      className="bg-bg3 border border-border rounded px-2 py-1 text-xs cursor-pointer"
                    >
                      <option value="">Reassign all to…</option>
                      {accounts.map((a) => (
                        <option key={a.id} value={a.id}>
                          {a.id}
                        </option>
                      ))}
                    </select>
                    <button
                      type="button"
                      onClick={() => applyBulkToSeason(seasonNum)}
                      disabled={!bulkAccountBySeason[seasonNum]}
                      className="text-xs px-2 py-1 rounded border border-border hover:border-accent transition-colors disabled:opacity-40"
                    >
                      Apply
                    </button>
                    {confirmingDeleteSeason === seasonNum ? (
                      <button
                        type="button"
                        onClick={() => handleDeleteSeason(seasonNum)}
                        disabled={saving}
                        className="text-xs px-2 py-1 rounded bg-danger text-bg font-medium"
                      >
                        Confirm?
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setConfirmingDeleteSeason(seasonNum)}
                        className="text-xs px-2 py-1 rounded border border-danger/40 text-danger hover:bg-danger/10 transition-colors"
                      >
                        Delete season
                      </button>
                    )}
                  </div>

                  <div className="divide-y divide-bg3">
                    {eps.map((ep) => {
                      const parsed = parseEpisodeInfo(ep.episode_info);
                      return (
                        <div
                          key={ep.id}
                          className="flex items-center gap-2 px-3 py-2 text-sm"
                        >
                          <span className="font-mono text-xs text-muted w-24 shrink-0">
                            {parsed.label}
                          </span>
                          <select
                            value={episodeAccounts[ep.id] || ''}
                            onChange={(e) =>
                              setEpisodeAccounts((prev) => ({
                                ...prev,
                                [ep.id]: e.target.value,
                              }))
                            }
                            className={`${inputClass} cursor-pointer text-xs py-1.5 flex-1`}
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
                        </div>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>

          <button
            type="submit"
            disabled={saving}
            className="bg-accent text-bg font-medium text-sm rounded-md py-2.5 hover:opacity-85 transition-colors disabled:opacity-50"
          >
            {saving ? 'Saving…' : 'Save changes'}
          </button>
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
