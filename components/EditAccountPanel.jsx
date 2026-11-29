'use client';
import {useMemo,useState} from 'react';
import AccountDetailModal from './AccountDetailModal';
export default function EditAccountPanel({accounts,onChanged}){
 const [query,setQuery]=useState(''),[selectedId,setSelectedId]=useState(null);
 const matches=useMemo(()=>{const q=query.trim().toLowerCase();return q?accounts.filter(a=>`${a.id} ${a.email||''}`.toLowerCase().includes(q)).slice(0,20):[]},[accounts,query]);
 const account=accounts.find(a=>a.id===selectedId);
 return <div className="space-y-3"><label htmlFor="manage-account-search" className="block text-sm text-muted">Find an account to edit or delete</label><input id="manage-account-search" value={query} onChange={e=>setQuery(e.target.value)} placeholder="Account ID or email…" className="w-full bg-bg2 border border-border rounded-lg px-3 py-3 text-sm"/>{matches.length>0&&<div className="bg-bg2 border border-border rounded-lg divide-y divide-border">{matches.map(a=><button key={a.id} type="button" onClick={()=>{setSelectedId(a.id);setQuery('')}} className="w-full text-left flex gap-3 px-3 py-3 hover:bg-bg3 text-sm"><span className="font-mono shrink-0">{a.id}</span><span className="text-muted truncate">{a.email||'No email'}</span></button>)}</div>}{query.trim()&&!matches.length&&<p className="text-sm text-muted">No matching accounts.</p>}{account&&<AccountDetailModal key={account.id} account={account} onChanged={onChanged} onClose={()=>setSelectedId(null)} initialEditing/>}</div>;
}
