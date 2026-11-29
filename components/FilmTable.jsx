'use client';

import { useMemo, useRef, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { normalizeSearchText } from '@/lib/title-search';
import AccountBadge from './AccountBadge';
import FilmDetailPanel from './FilmDetailPanel';
import SeriesDetailPanel from './SeriesDetailPanel';

const PAGE_SIZE = 50;

export default function FilmTable({ films, accounts = [], profiles, onChanged, seriesMode = false }) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const handleChanged = onChanged ?? (() => router.refresh());
  const itemLabel = seriesMode ? 'series' : 'films';
  const [search, setSearch] = useState('');
  const [sort,setSort]=useState('title');
  const [genre,setGenre]=useState('');
  const genres=useMemo(()=>[...new Set(films.flatMap(f=>(f.genre||'').split(',').map(g=>g.trim()).filter(Boolean)))].sort(),[films]);
  const [profileFilter, setProfileFilter] = useState('');
  const [langFilter, setLangFilter] = useState('');
  const [yearFrom, setYearFrom] = useState('');
  const [yearTo, setYearTo] = useState('');
  const filtersDialog = useRef(null);
  const activeFilters = [profileFilter, langFilter, genre, yearFrom || yearTo].filter(Boolean).length;
  // Page and view live in the URL (?page=3&view=table) so a refresh, back
  // button, or shared link lands you back where you were, instead of
  // always resetting to page 1 / grid view.
  const page = Math.max(1, Math.floor(Number(searchParams.get('page')) || 1));
  const view = searchParams.get('view') === 'table' ? 'table' : 'grid';
  const [selected, setSelected] = useState(null);

  function updateUrl(nextPage, nextView) {
    const params = new URLSearchParams(window.location.search);
    if (nextPage > 1) params.set('page', String(nextPage));
    else params.delete('page');
    if (nextView === 'table') params.set('view', 'table');
    else params.delete('view');
    const qs = params.toString();
    const next = window.location.pathname + (qs ? `?${qs}` : '') + window.location.hash;
    if (next !== window.location.pathname + window.location.search + window.location.hash) {
      window.history.replaceState(null, '', next);
    }
  }
  function setPage(next) {
    const resolved = typeof next === 'function' ? next(currentPage) : next;
    updateUrl(Math.max(1, Math.min(totalPages, resolved)), view);
  }
  function setView(next) { updateUrl(1, next); }

  const languages = useMemo(
    () => [...new Set(films.flatMap((f) => f.languages ?? [f.language]).filter(Boolean))].sort(),
    [films]
  );

  const filtered = useMemo(() => {
    const q = normalizeSearchText(search);
    return films.filter((f) => {
      if(genre && !(f.genre||'').split(',').map(g=>g.trim()).includes(genre)) return false;
      if (q && !normalizeSearchText(f.title).includes(q)) return false;
      if (profileFilter && !(f.profiles ?? [f.accounts?.profile]).includes(profileFilter)) return false;
      if (langFilter && !(f.languages ?? [f.language]).includes(langFilter)) return false;
      if (yearFrom && (!f.year || f.year < Number(yearFrom))) return false;
      if (yearTo && (!f.year || f.year > Number(yearTo))) return false;
      return true;
    }).sort((a,b)=>sort==='recent'?String(b.created_at||'').localeCompare(String(a.created_at||'')):sort==='year'?(b.year||0)-(a.year||0):a.title.localeCompare(b.title));
  }, [films, search, profileFilter, langFilter, yearFrom, yearTo,sort,genre]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  // Clamp so a stale/bookmarked ?page= that's now out of range (e.g. after
  // filtering shrinks the result set) falls back to the last valid page
  // instead of showing nothing — computed directly, no effect needed.
  const currentPage = Math.max(1, Math.min(page, totalPages));
  const pageItems = filtered.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE);

  function resetPage() {
    setPage(1);
  }
  function clearFilters() {
    setProfileFilter('');
    setLangFilter('');
    setGenre('');
    setYearFrom('');
    setYearTo('');
    resetPage();
  }
  const selectedId = selected?.id ?? searchParams.get('item');
  const selectedItem = films.find((item) => String(item.id) === String(selectedId));

  function closeDetails() {
    setSelected(null);
    const url = new URL(window.location.href);
    if (!url.searchParams.has('item')) return;
    url.searchParams.delete('item');
    window.history.replaceState(null, '', url);
  }

  const count = `${filtered.length} ${seriesMode ? 'series' : filtered.length === 1 ? 'film' : 'films'}`;
  const searchField = (
        <input
          type="text"
          placeholder={`Search ${itemLabel}…`}
          value={search}
          onChange={(e) => {
            setSearch(e.target.value);
            resetPage();
          }}
          aria-label={`Search ${itemLabel}`}
          className="flex-1 min-w-[180px] bg-bg2 border border-border rounded-md px-3 py-2 text-sm outline-none focus:border-accent transition-colors"
        />
  );
  const filterFields = (
    <>
        <select
          aria-label="Profile"
          value={profileFilter}
          onChange={(e) => {
            setProfileFilter(e.target.value);
            resetPage();
          }}
          className="bg-bg2 border border-border rounded-md px-3 py-2 text-sm outline-none focus:border-accent cursor-pointer"
        >
          <option value="">All profiles</option>
          {profiles.map((p) => (
            <option key={p} value={p}>
              Profile {p}
            </option>
          ))}
        </select>
        <select
          aria-label="Language"
          value={langFilter}
          onChange={(e) => {
            setLangFilter(e.target.value);
            resetPage();
          }}
          className="bg-bg2 border border-border rounded-md px-3 py-2 text-sm outline-none focus:border-accent cursor-pointer"
        >
          <option value="">All languages</option>
          {languages.map((l) => (
            <option key={l} value={l}>
              {l}
            </option>
          ))}
        </select>
        <input
          type="number"
          aria-label="Year from"
          placeholder="Year from"
          value={yearFrom}
          onChange={(e) => {
            setYearFrom(e.target.value);
            resetPage();
          }}
          className="w-28 bg-bg2 border border-border rounded-md px-3 py-2 text-sm outline-none focus:border-accent"
        />
        <input
          type="number"
          aria-label="Year to"
          placeholder="Year to"
          value={yearTo}
          onChange={(e) => {
            setYearTo(e.target.value);
            resetPage();
          }}
          className="w-28 bg-bg2 border border-border rounded-md px-3 py-2 text-sm outline-none focus:border-accent"
        />
        <select aria-label="Genre" value={genre} onChange={e=>{setGenre(e.target.value);resetPage()}} className="bg-bg2 border border-border rounded-md px-3 py-2 text-sm"><option value="">All genres</option>{genres.map(g=><option key={g}>{g}</option>)}</select>
    </>
  );
  const sortField = <select aria-label={`Sort ${itemLabel}`} value={sort} onChange={e=>{setSort(e.target.value);resetPage()}} className="bg-bg2 border border-border rounded-md px-3 py-2 text-sm"><option value="title">Title A–Z</option><option value="year">Newest year</option><option value="recent">Recently added</option></select>;
  const viewToggle = (
        <div className="flex border border-border rounded-md overflow-hidden">
          <button
            type="button"
            aria-pressed={view === 'grid'}
            onClick={() => setView('grid')}
            className={`px-3 py-2 text-xs font-medium uppercase tracking-wider transition-colors ${
              view === 'grid' ? 'bg-accent text-bg' : 'text-muted hover:text-text'
            }`}
          >
            Grid
          </button>
          <button
            type="button"
            aria-pressed={view === 'table'}
            onClick={() => setView('table')}
            className={`px-3 py-2 text-xs font-medium uppercase tracking-wider transition-colors ${
              view === 'table' ? 'bg-accent text-bg' : 'text-muted hover:text-text'
            }`}
          >
            List
          </button>
        </div>
  );

  return (
    <div className="flex flex-col gap-3">
      {!seriesMode && (
        <div className="film-heading">
          <h1 className="font-display text-2xl font-bold">Films</h1>
          <span className="film-mobile-count text-sm text-muted">{count}</span>
        </div>
      )}
      <div className={`flex flex-wrap gap-2 items-center${seriesMode ? '' : ' film-desktop-toolbar'}`}>
        {searchField}
        {filterFields}
        {sortField}
        <span className="font-mono text-xs text-muted whitespace-nowrap">{count}</span>
        {viewToggle}
      </div>
      {!seriesMode && (
        <>
          <div className="film-mobile-toolbar">
            <div className="film-mobile-search">
              {searchField}
              <button type="button" aria-haspopup="dialog" className="rounded-md border border-border bg-bg2 px-3 text-sm" onClick={() => filtersDialog.current?.showModal()}>
                Filters{activeFilters > 0 && ` (${activeFilters})`}
              </button>
            </div>
            <div className="film-mobile-view">{sortField}{viewToggle}</div>
          </div>
          <dialog ref={filtersDialog} className="film-filter-sheet" aria-labelledby="film-filter-title">
            <div className="flex items-center justify-between gap-3">
              <h2 id="film-filter-title" className="font-display text-lg font-bold">Film filters</h2>
              <button type="button" disabled={!activeFilters} onClick={clearFilters} className="min-h-11 px-2 text-sm text-muted disabled:opacity-50">Clear all</button>
            </div>
            <div className="film-sheet-fields">{filterFields}</div>
            <form method="dialog">
              <button className="min-h-11 w-full rounded-md bg-accent px-3 text-sm font-medium text-bg">Done</button>
            </form>
          </dialog>
        </>
      )}

      {view === 'grid' ? (
        <>
          <div className="grid grid-cols-[repeat(auto-fill,minmax(120px,1fr))] gap-3">
            {pageItems.map((film) => (
              <PosterTile key={film.id} film={film} onClick={() => setSelected(film)} />
            ))}
            {pageItems.length === 0 && (
              <div className="col-span-full text-center py-10 text-muted">
                No {itemLabel} match your filters.
              </div>
            )}
          </div>
          <Pagination page={currentPage} totalPages={totalPages} setPage={setPage} />
        </>
      ) : (
        <div className="overflow-x-auto border border-border rounded-lg">
          <table className="film-table w-full text-sm border-collapse">
            <thead>
              <tr className="border-b border-border">
                {['Title', 'Year', 'Language', 'Genre', 'Account', 'Profile'].map((h) => (
                  <th
                    key={h}
                    className="text-left px-3 py-2 font-mono text-[0.7rem] uppercase tracking-wider text-muted whitespace-nowrap"
                  >
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {pageItems.map((film) => (
                <tr
                  key={film.id}
                  onClick={() => setSelected(film)}
                  tabIndex={0}
                  onKeyDown={e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();setSelected(film)}}}
                  className={`border-b border-bg3 cursor-pointer hover:bg-bg2 transition-colors ${
                    selectedItem?.id === film.id ? 'bg-bg2' : ''
                  }`}
                >
                  <td className="px-3 py-2">{film.title}</td>
                  <td className="px-3 py-2 text-muted font-mono">{film.year || '—'}</td>
                  <td className="px-3 py-2 text-muted">{(film.languages?.join(', ') ?? film.language) || '—'}</td>
                  <td className="px-3 py-2 text-muted">{film.genre || '—'}</td>
                  <td className="px-3 py-2">
                    {seriesMode ? (
                      <div className="flex flex-wrap gap-1">
                        {film.accountIds.length
                          ? film.accountIds.map((id) => <AccountBadge key={id} accountId={id} />)
                          : '—'}
                      </div>
                    ) : <AccountBadge accountId={film.account_id} />}
                  </td>
                  <td className="px-3 py-2 text-muted">{(film.profiles?.join(', ') ?? film.accounts?.profile) || '—'}</td>
                </tr>
              ))}
              {pageItems.length === 0 && (
                <tr>
                  <td colSpan={6} className="text-center py-10 text-muted">
                    No {itemLabel} match your filters.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
          <Pagination page={currentPage} totalPages={totalPages} setPage={setPage} />
        </div>
      )}

      {/* Detail / edit modal — used for both grid and list views */}
      {selectedItem && (
        <div
          className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4"
          onClick={closeDetails}
        >
          <div onClick={(e) => e.stopPropagation()} className={seriesMode ? 'w-full max-w-2xl' : 'w-full max-w-sm'}>
            {seriesMode ? <SeriesDetailPanel
              series={selectedItem}
              accounts={accounts}
              onClose={closeDetails}
              onChanged={handleChanged}
            /> : <FilmDetailPanel
              film={selectedItem}
              accounts={accounts}
              onClose={closeDetails}
              onChanged={handleChanged}
            />}
          </div>
        </div>
      )}
    </div>
  );
}

function Pagination({ page, totalPages, setPage }) {
  if (totalPages <= 1) return null;
  return (
    <div className="flex items-center justify-center gap-3 py-3 font-mono text-xs text-muted">
      <button
        onClick={() => setPage((p) => Math.max(1, p - 1))}
        disabled={page === 1}
        className="px-2 py-1 rounded hover:text-text disabled:opacity-30 disabled:cursor-not-allowed"
      >
        ← prev
      </button>
      <span>
        page {page} / {totalPages}
      </span>
      <button
        onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
        disabled={page === totalPages}
        className="px-2 py-1 rounded hover:text-text disabled:opacity-30 disabled:cursor-not-allowed"
      >
        next →
      </button>
    </div>
  );
}

function PosterTile({ film, onClick }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="group text-left flex flex-col gap-1.5"
    >
      <div className="aspect-[2/3] w-full rounded-md overflow-hidden border border-border bg-bg2 group-hover:border-border-hover transition-colors relative">
        {film.poster_path ? (
          // TMDB poster paths are relative (e.g. /abc123.jpg) — prefix with the image CDN.
          <img
            src={`https://image.tmdb.org/t/p/w342${film.poster_path}`}
            alt={film.title}
            className="w-full h-full object-cover"
            loading="lazy"
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center p-2 text-center">
            <span className="font-display text-sm font-bold leading-tight text-muted line-clamp-4">
              {film.title}
            </span>
          </div>
        )}
      </div>
      <div className="px-0.5">
        <p className="text-xs font-medium leading-tight truncate">{film.title}</p>
        <p className="text-[0.65rem] text-muted font-mono">{film.year || '—'}</p>
      </div>
    </button>
  );
}

