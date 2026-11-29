'use client';

import { useCallback, useState } from 'react';
import { createClient } from '@/lib/supabase';
import {readAll} from '@/lib/paged-query';
import AddFilmForm from './AddFilmForm';
import AddSeriesForm from './AddSeriesForm';
import AddAccountForm from './AddAccountForm';
import EditFilmPanel from './EditFilmPanel';
import EditSeriesPanel from './EditSeriesPanel';
import EditAccountPanel from './EditAccountPanel';

const ACTIONS = [['add', 'Add'], ['edit', 'Edit']];
const TYPES = [['film', 'Film'], ['series', 'Series'], ['account', 'Account']];

function Options({ label, items, value, onChange }) {
  return (
    <div role="group" aria-label={label} className="inline-flex rounded-lg border border-border bg-bg2 p-1">
      {items.map(([id, text]) => (
        <button
          key={id}
          type="button"
          aria-pressed={value === id}
          onClick={() => onChange(id)}
          className="min-h-10 rounded-md px-3 text-sm text-muted hover:text-text aria-pressed:bg-bg3 aria-pressed:font-medium aria-pressed:text-text"
        >
          {text}
        </button>
      ))}
    </div>
  );
}

export default function ManageClient({ initialAccounts, initialFilms, initialSeries }) {
  const [refreshError,setRefreshError]=useState('');
  const [action, setAction] = useState('add');
  const [type, setType] = useState('film');
  const tab = `${action}-${type}`;
  const [accounts, setAccounts] = useState(initialAccounts);
  const [films, setFilms] = useState(initialFilms);
  const [series, setSeries] = useState(initialSeries);

  const refresh = useCallback(async () => {
    const supabase = createClient();
    try {const [nextAccounts,nextFilms,nextSeries]=await Promise.all([readAll(()=>supabase.from('accounts').select('*').order('id')),readAll(()=>supabase.from('films').select('*, accounts(id, profile, email)').order('title').order('id')),readAll(()=>supabase.from('series').select('*').order('name').order('id'))]);setAccounts(nextAccounts);setFilms(nextFilms);setSeries(nextSeries.map(s=>({...s,episodes:nextFilms.filter(f=>f.is_series&&f.series_id===s.id)})));setRefreshError('');}catch(e){setRefreshError('Unable to refresh records: '+e.message);}

  }, []);

  return (
    <div className="max-w-2xl space-y-4">
      <h1 className="font-display text-2xl font-bold">Manage</h1>
      <div className="flex flex-wrap items-center gap-2">
        <Options label="Action" items={ACTIONS} value={action} onChange={setAction} />
        <Options label="Record type" items={TYPES} value={type} onChange={setType} />
      </div>

      <section aria-labelledby="manage-form-title" className="rounded-xl border border-border bg-bg2 p-3 sm:p-5">
        <h2 id="manage-form-title" className="mb-4 text-base font-semibold">
          {`${action === 'add' ? 'Add' : 'Edit'} ${type}`}
        </h2>
        {refreshError && <p role="alert" className="mb-3 text-sm text-danger">{refreshError}</p>}
        {tab === 'add-film' && (
          <AddFilmForm accounts={accounts} onAdded={refresh} />
        )}
        {tab === 'add-series' && (
          <AddSeriesForm accounts={accounts} onAdded={refresh} />
        )}
        {tab === 'add-account' && <AddAccountForm onAdded={refresh} />}
        {tab === 'edit-film' && (
          <EditFilmPanel
            films={films.filter((f) => !f.is_series)}
            accounts={accounts}
            onChanged={refresh}
          />
        )}
        {tab === 'edit-series' && (
          <EditSeriesPanel seriesList={series} accounts={accounts} onChanged={refresh} />
        )}
        {tab === 'edit-account' && (
          <EditAccountPanel accounts={accounts} onChanged={refresh} />
        )}
      </section>
    </div>
  );
}
