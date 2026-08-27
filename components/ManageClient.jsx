'use client';

import { useCallback, useState } from 'react';
import { createClient } from '@/lib/supabase';
import AddFilmForm from './AddFilmForm';
import AddSeriesForm from './AddSeriesForm';
import AddAccountForm from './AddAccountForm';
import EditFilmPanel from './EditFilmPanel';
import EditSeriesPanel from './EditSeriesPanel';
import EditAccountPanel from './EditAccountPanel';
import CatalogManifests from './CatalogManifests';

const TABS = [
  { id: 'add-film', label: 'Add Film' },
  { id: 'add-series', label: 'Add Series' },
  { id: 'add-account', label: 'Add Account' },
  { id: 'edit-film', label: 'Edit / Delete Film' },
  { id: 'edit-series', label: 'Edit / Delete Series' },
  { id: 'edit-account', label: 'Edit / Delete Account' },
  { id: 'catalog', label: 'Catalog' },
];

export default function ManageClient({ initialAccounts, initialFilms, initialSeries }) {
  const [tab, setTab] = useState('add-film');
  const [accounts, setAccounts] = useState(initialAccounts);
  const [films, setFilms] = useState(initialFilms);
  const [series, setSeries] = useState(initialSeries);

  const refresh = useCallback(async () => {
    const supabase = createClient();
    const [accountsRes, filmsRes, seriesRes] = await Promise.all([
      supabase.from('accounts').select('*').order('id'),
      supabase.from('films').select('*, accounts(id, profile, email)').order('title'),
      supabase.from('series').select('*').order('name'),
    ]);
    if (accountsRes.data) setAccounts(accountsRes.data);
    if (filmsRes.data) setFilms(filmsRes.data);
    if (seriesRes.data && filmsRes.data) {
      const episodes = filmsRes.data.filter((f) => f.is_series);
      setSeries(
        seriesRes.data.map((s) => ({
          ...s,
          episodes: episodes.filter((ep) => ep.series_id === s.id),
        }))
      );
    }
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
        {tab === 'catalog' && <CatalogManifests />}
      </div>
    </div>
  );
}
