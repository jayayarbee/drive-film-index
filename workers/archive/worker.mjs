// Archive 1.1 — Cloudflare Worker
const LIST_BASE = 'https://letterboxd.com/jayayarbee/list/archive/';
const ADDON_ID = 'com.jihan.letterboxd.gdrive';
const CAT_ID = 'gdrive-collection';
const MANIFEST = {
  id: ADDON_ID,
  version: '1.1.3',
  name: 'Archive',
  description: 'Personal Google Drive film archive from Letterboxd',
  logo: 'https://a.ltrbxd.com/logos/letterboxd-decal-dots-pos-rgb-500px.png',
  types: ['movie'],
  catalogs: [{ type: 'movie', id: CAT_ID, name: 'Archive', extra: [{ name: 'skip', isRequired: false }] }],
  resources: ['catalog', 'meta'],
  idPrefixes: ['tt', 'tmdb:'],
  behaviorHints: { adult: false, configurationRequired: false },
};

function buildMeta(tmdb, imdbId) {
  const candidate = imdbId || tmdb?.external_ids?.imdb_id;
  const id = /^tt\d+$/.test(candidate || '') ? candidate : (/^\d+$/.test(String(tmdb?.id || '')) ? `tmdb:${tmdb.id}` : null);
  if (!id || !tmdb) return null;

  const director = (tmdb.credits?.crew || [])
    .filter(c => c.job === 'Director')
    .map(c => c.name);

  const cast = (tmdb.credits?.cast || [])
    .slice(0, 8)
    .map(c => c.name);

  const logos = tmdb.images?.logos || [];
  const logo = (
    logos.find(l => l.iso_639_1 === 'en' && l.file_path?.endsWith('.png')) ||
    logos.find(l => l.iso_639_1 === 'en') ||
    logos[0]
  );

  return {
    id, type: 'movie',
    name: tmdb.title || tmdb.original_title || '',
    year: parseInt(tmdb.release_date?.slice(0, 4)) || undefined,
    releaseInfo: tmdb.release_date?.slice(0, 4) || undefined,
    poster: tmdb.poster_path ? `https://image.tmdb.org/t/p/w500${tmdb.poster_path}` : null,
    background: tmdb.backdrop_path ? `https://image.tmdb.org/t/p/w1280${tmdb.backdrop_path}` : null,
    logo: logo ? `https://image.tmdb.org/t/p/w500${logo.file_path}` : undefined,
    description: tmdb.overview || '',
    runtime: tmdb.runtime ? `${tmdb.runtime} min` : undefined,
    genres: tmdb.genres?.map(g => g.name) || [],
    imdbRating: tmdb.vote_average ? String(tmdb.vote_average.toFixed(1)) : undefined,
    cast,
    director,
  };
}


// One scheduled invocation does a bounded unit of work. No routine deletes.
const PREFIX = 'archive11:';
const SNAP = PREFIX+'snapshot', JOB = PREFIX+'job', STATUS = PREFIX+'status';
const DAY = 86400, PAGE = 20, MAX_NEW = 3, SYNC_WRITE_BUDGET = 750;
const MANUAL_CACHED_PAGES = 8;
const META_TTL = 90*DAY, PAGE_TTL = 90*DAY, REFRESH = 30*DAY*1000;
const CORS = {'Access-Control-Allow-Origin':'*','Access-Control-Allow-Methods':'GET, POST, OPTIONS','Access-Control-Allow-Headers':'Authorization, Content-Type','Content-Type':'application/json','Cache-Control':'no-store'};
const json = (data,status=200) => new Response(JSON.stringify(data),{status,headers:CORS});
const read = (env,key) => env.CACHE.get(key,'json');
const write = (env,key,value,ttl) => env.CACHE.put(key,JSON.stringify(value),ttl?{expirationTtl:ttl}:{});
const now = () => new Date().toISOString();
const utcDay = () => now().slice(0,10);
const headers = {'User-Agent':'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/124.0.0.0 Safari/537.36','Accept':'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8','Accept-Language':'en-US,en;q=0.9'};
async function fetchOK(url, options={}) {
  const res=await fetch(url,{...options,signal:AbortSignal.timeout(20000)});
  if(!res.ok) throw new Error(`Upstream HTTP ${res.status}: ${new URL(url).hostname}`);
  return res;
}
async function scrapePage(page) {
  const html=await (await fetchOK(page===1?LIST_BASE:`${LIST_BASE}page/${page}/`,{headers})).text();
  const slugs=[...new Set([...html.matchAll(/data-target-link="\/film\/([a-z0-9-]+)\/"/g)].map(m=>m[1]))];
  // Letterboxd list pages contain up to 100 films. A partial page is terminal.
  // Require an actual next-page anchor, not unrelated markup or script text.
  const nextPath=new URL(`${LIST_BASE}page/${page+1}/`).pathname;
  const nextLink=[...html.matchAll(/<a\b[^>]*\bhref\s*=\s*(["'])(.*?)\1[^>]*>/gi)].some(m=>{
    try {const u=new URL(m[2],page===1?LIST_BASE:`${LIST_BASE}page/${page}/`);return u.origin===new URL(LIST_BASE).origin && u.pathname.replace(/\/$/,'')===nextPath.replace(/\/$/,'');}catch{return false;}
  });
  // Never treat a block page or changed HTML as a legitimate empty list.
  if(!slugs.length) throw new Error(`No film slugs on list page ${page}; refusing to publish`);
  const hasNext=slugs.length>=100 && nextLink;
  return {slugs,hasNext,count:slugs.length};
}
async function resolveSlug(slug) {
  const html=await (await fetchOK(`https://letterboxd.com/film/${slug}/`,{headers})).text();
  const tmdb=html.match(/data-tmdb-id="(\d+)"/), imdb=html.match(/href="https?:\/\/www\.imdb\.com\/title\/(tt\d+)/);
  if(tmdb) return {tmdbId:tmdb[1]};
  if(imdb) return {imdbId:imdb[1]};
  throw new Error(`No TMDB or IMDb ID for ${slug}`);
}
async function tmdb(env,path,params={}) {
  if(!env.TMDB_KEY) throw new Error('Missing TMDB_KEY secret');
  const url=new URL(`https://api.themoviedb.org/3/${path}`);
  url.search=new URLSearchParams({api_key:env.TMDB_KEY,...params});
  return (await fetchOK(url)).json();
}
const details=(env,id)=>tmdb(env,`movie/${id}`,{append_to_response:'external_ids,credits,images',include_image_language:'en,null'});
async function byImdb(env,id) {
  const found=await tmdb(env,`find/${id}`,{external_source:'imdb_id'});
  if(!found.movie_results?.[0]) throw new Error(`No TMDB movie for ${id}`);
  return buildMeta(await details(env,found.movie_results[0].id),id);
}
const valid=m=>m&&typeof m.id==='string'&&/^(?:tt\d+|tmdb:\d+)$/.test(m.id)&&m.name;
async function freshMeta(env,slug) {
  const ids=await resolveSlug(slug);
  const meta=ids.tmdbId?buildMeta(await details(env,ids.tmdbId)):await byImdb(env,ids.imdbId);
  if(!valid(meta)) throw new Error(`Missing valid metadata for ${slug}`);
  return meta;
}
async function cachedMeta(env,slug) {
  const record=await read(env,PREFIX+'film:'+slug);
  if(valid(record?.meta)) return record;
  const legacy=await read(env,'meta_'+slug);
  return valid(legacy)?{meta:legacy,at:0,legacy:true}:null;
}
async function saveMeta(env,slug,meta) {
  const record={meta,at:Date.now()};
  await write(env,PREFIX+'film:'+slug,record,META_TTL);
  return record;
}
async function pageKey(slugs) {
  const hash=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(JSON.stringify(slugs)));
  return PREFIX+'page:'+Array.from(new Uint8Array(hash),n=>n.toString(16).padStart(2,'0')).join('');
}
const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
function startJob(force=false) {return {phase:'scan',page:1,slugs:[],pages:[],ids:{},offset:0,partial:[],started:now(),day:utcDay(),force,errors:0,missing:[],attempts:{}};}
function resetBudget(j,previous=j) {const day=utcDay(),count=previous?.budgetDay===day?previous.writes||0:0;j.budgetDay=day;j.writes=count;return j;}
async function saveJob(env,j) {j.writes=(j.writes||0)+1;await write(env,JOB,j); return summary(j);}
function summary(j) {return {phase:j.phase,started:j.started,scanned:j.slugs.length,processed:j.offset||0,total:j.phase==='scan'?null:j.slugs.length,syncWrites:j.writes||0,syncWriteBudget:SYNC_WRITE_BUDGET,missing:j.missing||[],errors:j.errors||0,lastError:j.lastError||null};}
async function begin(env) {
  const j=await read(env,JOB);
  if(j&&['scan','build'].includes(j.phase)) return summary(j);
  return saveJob(env,resetBudget(startJob(true),j));
}
async function step(env,{manual=false,force=false}={}) {
  let j=await read(env,JOB);
  if(!j||!['scan','build'].includes(j.phase)) {
    if(!force) {
      // Daily job begins after 00:00 UTC (05:30 IST); resume until complete.
      if(j?.day===utcDay()) return {phase:j.phase,day:j.day,idle:true};
    }
    j=resetBudget(startJob(force),j);
  }
  if(j.budgetDay!==utcDay())resetBudget(j);
  if(j.writes>=SYNC_WRITE_BUDGET-6)return {...summary(j),paused:true,reason:'Daily sync write budget reached; resumes after 00:00 UTC'};
  try {
    if(j.phase==='scan') {
      const p=await scrapePage(j.page);
      const before=j.slugs.length;
      j.slugs=[...new Set([...j.slugs,...p.slugs])];
      if(j.slugs.length===before) throw new Error('Pagination repeated a page');
      if(p.hasNext) j.page++;
      else {
        const old=await read(env,SNAP);
        // Large unexpected drops need explicit admin confirmation (see /sync?allowShrink=1).
        if(old?.slugs?.length&&j.slugs.length<old.slugs.length*0.8&&!j.allowShrink) {j.phase='failed';j.lastError='List shrank by more than 20%; old catalogue retained. Confirm via admin sync.';return saveJob(env,j);}
        j.phase='build';
      }
      j.errors=0; j.lastError=null;
      return saveJob(env,j);
    }
    if(j.offset>=j.slugs.length) {
      const old=await read(env,SNAP);
      const oldSet=new Set(old?.slugs||[]), newSet=new Set(j.slugs);
      const added=j.slugs.filter(s=>!oldSet.has(s)).length, removed=(old?.slugs||[]).filter(s=>!newSet.has(s)).length;
      const snapshot={slugs:j.slugs,pages:j.pages,ids:j.ids,updated:now()};
      if(!old||!same(old.slugs,j.slugs)||!same(old.pages,j.pages)||!same(old.ids,j.ids)) {await write(env,SNAP,snapshot);j.writes++;}
      const status={phase:'done',lastSuccess:now(),total:j.slugs.length,added:old?added:null,removed,initial:!old,changed:!old||!same(old.slugs,j.slugs),routineDeletes:0,missing:j.missing||[]};
      await write(env,STATUS,status);j.writes++;
      j.phase='done'; j.errors=0; j.lastError=null;
      await saveJob(env,j); return status;
    }
    const cachedPageLimit = manual ? MANUAL_CACHED_PAGES : 1;
    for(let page = 0; page < cachedPageLimit && j.offset < j.slugs.length; page++) {
      const slugs=j.slugs.slice(j.offset,j.offset+PAGE), key=await pageKey(slugs);
      const stored=await read(env,key);
      const fresh=stored?.metas?.length===slugs.length && stored.metas.every(valid) && Date.now()-stored.at<REFRESH;
      if(!fresh) {
        // Checkpoint cached pages before doing any potentially slow upstream work.
        if(page > 0) break;
        await buildUncachedPage(env,j,slugs,key,stored);
        break;
      }
      stored.metas.forEach((m,i)=>{if(valid(m))j.ids[m.id]=slugs[i];});
      j.pages.push(key); j.offset+=slugs.length; j.partial=[];
    }
    j.errors=0; j.lastError=null;
    return saveJob(env,j);
  } catch(e) {
    j.errors=(j.errors||0)+1; j.lastError=String(e.message||e).slice(0,300);
    if(j.errors>=8) j.phase='failed';
    // Preserve progress and published snapshot even when a film cannot resolve.
    await saveJob(env,j); return summary(j);
  }
}

async function buildUncachedPage(env,j,slugs,key,stored) {
  // One page at a time; only three network/cache-migration misses per tick.
  let budget=MAX_NEW;
  for(let i=j.partial.length;i<slugs.length;i++) {
    const slug=slugs[i]; let rec=await cachedMeta(env,slug); if(!rec&&valid(stored?.metas?.[i]))rec={meta:stored.metas[i],at:0};
    if(!rec||rec.legacy||Date.now()-rec.at>=REFRESH) {
      if(!budget) break;
      budget--;
      if(rec?.legacy) {rec=await saveMeta(env,slug,rec.meta);j.writes++;}
      else {
        try {rec=await saveMeta(env,slug,await freshMeta(env,slug));j.writes++;}
        catch(e) {if(!rec) { j.attempts[slug]=(j.attempts[slug]||0)+1; if(j.attempts[slug]<3) throw e; j.missing.push(slug); j.partial.push(null); continue; } /* keep last good metadata */}
      }
    }
    j.partial.push(rec.meta);
  }
  if(j.partial.length===slugs.length) {
    await write(env,key,{metas:j.partial,at:Date.now()},PAGE_TTL);j.writes++;
    j.partial.forEach((m,i)=>{if(valid(m))j.ids[m.id]=slugs[i];});
    j.pages.push(key); j.offset+=slugs.length; j.partial=[];
  }
}
async function legacySlugs(env) {
  const old=await read(env,'all_slugs'); if(Array.isArray(old)&&old.length) return old;
  // Migration fallback only: bounded scrape, never cache an incomplete list.
  const all=[];
  for(let i=1;i<=12;i++) {const p=await scrapePage(i);all.push(...p.slugs);if(!p.hasNext)return [...new Set(all)];}
  throw new Error('Initial sync pending; list exceeds migration fallback window');
}
async function catalog(env,skip) {
  const snap=await read(env,SNAP);
  if(snap) {
    if(skip>=snap.slugs.length)return [];
    if(skip%PAGE===0) {
      const page=await read(env,snap.pages[skip/PAGE]);
      if(page?.metas)return page.metas.filter(valid);
    }
    // Arbitrary skip or expired page: reuse canonical metadata, no cache deletion.
    const batch=snap.slugs.slice(skip,skip+PAGE);
    const records=await Promise.all(batch.map(s=>cachedMeta(env,s)));
    if(records.every(r=>valid(r?.meta)))return records.map(r=>r.meta);
    throw new Error('Published page unavailable; run sync');
  }
  const legacy=await read(env,'cat_'+skip);
  if(legacy?.metas?.length)return legacy.metas;
  const slugs=await legacySlugs(env), batch=slugs.slice(skip,skip+PAGE);
  const records=await Promise.all(batch.map(s=>cachedMeta(env,s)));
  // During initial migration, resolve at most 12 missing films per request.
  let remaining=12; const out=[];
  for(let i=0;i<batch.length;i++) {
    let r=records[i];
    if(!r&&remaining-->0)try{r=await saveMeta(env,batch[i],await freshMeta(env,batch[i]));}catch{}
    if(r?.meta)out.push(r.meta);
  }
  return out;
}
async function metaFor(env,id) {
  const snap=await read(env,SNAP), slug=snap?.ids?.[id];
  if(slug) {
    const r=await cachedMeta(env,slug); if(r?.meta?.id===id)return r.meta;
    const i=snap.slugs.indexOf(slug), page=await read(env,snap.pages[Math.floor(i/PAGE)]);
    const m=page?.metas?.find(m=>m?.id===id);if(m)return m;
  }
  const key='meta_imdb_'+id, cached=await read(env,key); if(valid(cached))return cached;
  let meta;
  if(id.startsWith('tmdb:')) {meta=buildMeta(await details(env,id.slice(5))); if(meta)meta.id=id;}
  else meta=await byImdb(env,id); if(valid(meta))await write(env,key,meta,META_TTL); return meta;
}
function authorized(req,env) {return Boolean(env.ADMIN_TOKEN&&req.headers.get('Authorization')===`Bearer ${env.ADMIN_TOKEN}`);}
async function status(env) {
  const [snap,j,last]=await Promise.all([read(env,SNAP),read(env,JOB),read(env,STATUS)]);
  return {total:snap?.slugs?.length??null,published:!!snap,lastSuccess:last?.lastSuccess??null,last,job:j?summary(j):null,cron:'*/15 * * * *',routineDeletes:0};
}
async function clearLegacy(env,cursor) {
  // Emergency-only, explicit batches; never remove published v1.1 data.
  const page=await env.CACHE.list({limit:50,...(cursor?{cursor}:{})});
  const keys=page.keys.filter(k=>!k.name.startsWith(PREFIX));
  for(const k of keys)await env.CACHE.delete(k.name);
  return {cleared:keys.length,complete:page.list_complete,cursor:page.list_complete?null:page.cursor};
}
const archiveWorker = {
  async scheduled(event,env,ctx) {ctx.waitUntil(step(env));},
  async fetch(req,env) {
    const url=new URL(req.url),path=url.pathname.replace(/%3A/gi, ':').replace(/\/$/,'')||'/';
    if(req.method==='OPTIONS')return new Response(null,{headers:CORS});
    if(path==='/'||path==='/manifest.json')return json(MANIFEST);
    try {
      const admin=/^\/(sync|prewarm|clear|status|debug)(?:\/|$|-)/.test(path);
      if(admin&&!authorized(req,env))return json({error:'Admin token required'},401);
      if(admin&&['/sync','/prewarm','/clear'].includes(path)&&req.method!=='POST')return json({error:'Use POST'},405);
      if(path==='/status')return json(await status(env));
      if(path==='/sync'||path==='/prewarm') {
        if(url.searchParams.get('restart')==='1') return json(await saveJob(env,resetBudget(startJob(true),await read(env,JOB))));
        if(url.searchParams.get('allowShrink')==='1') {const j=resetBudget(startJob(true),await read(env,JOB));j.allowShrink=true;return json(await saveJob(env,j));}
        return json(await begin(env));
      }
      if(path==='/sync/step'||/^\/prewarm\/\d+$/.test(path)) {
        if(req.method!=='POST')return json({error:'Use POST'},405);
        return json(await step(env,{manual:true}));
      }
      if(path==='/clear') {
        if(url.searchParams.get('confirm')!=='legacy')return json({error:'Use confirm=legacy; published data is protected'},400);
        return json(await clearLegacy(env,url.searchParams.get('cursor')));
      }
      if(path==='/debug') {const s=await read(env,SNAP);const slugs=s?.slugs||await legacySlugs(env);return json({total:slugs.length,sample:slugs.slice(0,20)});}
      const dp=path.match(/^\/debug-page\/(\d+)$/);if(dp)return json(await scrapePage(Number(dp[1])));
      const ds=path.match(/^\/debug\/([a-z0-9-]+)$/);if(ds)return json({slug:ds[1],meta:await freshMeta(env,ds[1])});
      const cat=path.match(/^\/catalog\/movie\/gdrive-collection(?:\/skip=(\d+))?\.json$/);
      if(cat) {const skip=Number(cat[1]||url.searchParams.get('skip')||0);if(!Number.isSafeInteger(skip)||skip<0)return json({metas:[]});return json({metas:await catalog(env,skip)});}
      const meta=path.match(/^\/meta\/movie\/((?:tt\d+|tmdb:\d+))\.json$/);if(meta)return json({meta:await metaFor(env,meta[1])});
      return json({error:'Not found'},404);
    } catch(e) {return json({error:String(e.message||e)},503);}
  }
};

export default archiveWorker;
