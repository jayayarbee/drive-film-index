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

const TABS = [
  { id: 'add-film', label: 'Add Film' },
  { id: 'add-series', label: 'Add Series' },
  { id: 'add-account', label: 'Add Account' },
  { id: 'edit-film', label: 'Edit / Delete Film' },
  { id: 'edit-series', label: 'Edit / Delete Series' },
  { id: 'edit-account', label: 'Edit / Delete Account' },
];

export default function ManageClient({ initialAccounts, initialFilms, initialSeries }) {
  const [refreshError,setRefreshError]=useState('');
  const [tab, setTab] = useState('add-film');
  const [accounts, setAccounts] = useState(initialAccounts);
  const [films, setFilms] = useState(initialFilms);
  const [series, setSeries] = useState(initialSeries);

  const refresh = useCallback(async () => {
    const supabase = createClient();
    try {const [nextAccounts,nextFilms,nextSeries]=await Promise.all([readAll(()=>supabase.from('accounts').select('*').order('id')),readAll(()=>supabase.from('films').select('*, accounts(id, profile, email)').order('title').order('id')),readAll(()=>supabase.from('series').select('*').order('name').order('id'))]);setAccounts(nextAccounts);setFilms(nextFilms);setSeries(nextSeries.map(s=>({...s,episodes:nextFilms.filter(f=>f.is_series&&f.series_id===s.id)})));setRefreshError('');}catch(e){setRefreshError('Unable to refresh records: '+e.message);}

  }, []);

  return (
    <div>
      <h1 className="font-display text-2xl font-bold mb-4">Manage</h1>

      <div className="flex gap-1 mb-5 border-b border-border overflow-x-auto">
        {TABS.map((t) => (
          <button
            key={t.id}
            onClick={() => setTab(t.id)}
            className={`px-4 py-2.5 text-xs uppercase tracking-wider font-medium border-b-2 transition-colors whitespace-nowrap ${
              tab === t.id
                ? 'text-accent border-accent'
                : 'text-muted border-transparent hover:text-text'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {refreshError&&<p role="alert" className="text-danger text-sm mb-4">{refreshError}</p>}
      <div className="max-w-xl">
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
      </div>
    </div>
  );
}
