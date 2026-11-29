'use client';
import {useMemo,useState} from 'react';
import FilmDetailPanel from './FilmDetailPanel';
export default function EditFilmPanel({films,accounts,onChanged}){
  const [query,setQuery]=useState(''),[selectedId,setSelectedId]=useState(null);
  const matches=useMemo(()=>{const q=query.trim().toLowerCase();return q?films.filter(f=>`${f.title} ${f.year||''} ${f.account_id||''}`.toLowerCase().includes(q)).slice(0,20):[]},[films,query]);
  const film=films.find(f=>f.id===selectedId);
  return <div className="space-y-3"><label className="block text-sm text-muted" htmlFor="manage-film-search">Find a film to edit or delete</label><input id="manage-film-search" value={query} onChange={e=>setQuery(e.target.value)} placeholder="Title, year or account…" className="w-full bg-bg2 border border-border rounded-lg px-3 py-3 text-sm"/>{matches.length>0&&<div className="bg-bg2 border border-border rounded-lg divide-y divide-border">{matches.map(f=><button type="button" key={f.id} onClick={()=>{setSelectedId(f.id);setQuery('')}} className="w-full text-left flex gap-3 justify-between px-3 py-3 text-sm hover:bg-bg3"><span>{f.title}</span><span className="shrink-0 text-xs text-muted">{f.year||'—'} · {f.account_id||'unassigned'}</span></button>)}</div>}{query.trim()&&!matches.length&&<p className="text-sm text-muted">No matching films.</p>}{film&&<FilmDetailPanel key={film.id} film={film} accounts={accounts} onChanged={onChanged} onClose={()=>setSelectedId(null)} initialEditing/>}</div>;
}
