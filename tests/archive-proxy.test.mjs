import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';

// Execute the actual route in isolation with a stub Supabase client.
// No real credentials or external network calls are used.
test('Archive proxy authenticates owner, rejects cross-origin writes and allowlists endpoints',async()=>{
 const raw=await readFile(new URL('../app/api/archive/route.js',import.meta.url),'utf8');
 const code=raw.replace(
   /import\s*\{\s*createServerSupabaseClient\s*\}\s*from\s*'@\/lib\/supabase-server';/,
   'const createServerSupabaseClient = globalThis.__dfiTestClient;',
 );
 assert.notEqual(code, raw);
 let user={id:'owner'}, forwarded=[], paused=false;const oldFetch=globalThis.fetch;const oldOwner=process.env.OWNER_USER_ID,oldToken=process.env.ARCHIVE_ADMIN_TOKEN;
 globalThis.__dfiTestClient=async()=>({auth:{getUser:async()=>({data:{user},error:null})}});
 globalThis.fetch=async(url,opts)=>{forwarded.push([url,opts]);return Response.json({phase:'build',job:{phase:'build',paused}})};
 process.env.OWNER_USER_ID='owner';process.env.ARCHIVE_ADMIN_TOKEN='example-test-token';
 try {
  const mod=await import('data:text/javascript;base64,'+Buffer.from(code).toString('base64'));
  const origin='https://example.invalid',base=origin+'/api/archive?action=';
  assert.equal((await mod.GET(new Request(base+'status'))).status,200);
  assert.equal(forwarded[0][1].headers.Authorization,'Bearer example-test-token');
  assert.equal(forwarded[0][0],'https://letterboxd-strem.adamschmidt134.workers.dev/status');
  assert.equal((await mod.POST(new Request(base+'clear',{method:'POST',headers:{Origin:origin}}))).status,400);
  assert.equal((await mod.POST(new Request(base+'sync',{method:'POST',headers:{Origin:'https://other.invalid'}}))).status,403);
  assert.equal((await mod.POST(new Request(base+'step',{method:'POST',headers:{Origin:origin}}))).status,200);
  assert.equal(forwarded.length,3);
  const activeConflict = await mod.POST(new Request(base+'sync',{method:'POST',headers:{Origin:origin}}));
  assert.equal(activeConflict.status,409);
  assert.equal((await activeConflict.json()).code,'sync_active');
  paused=true;
  const pausedConflict = await mod.POST(new Request(base+'step',{method:'POST',headers:{Origin:origin}}));
  assert.equal(pausedConflict.status,409);
  assert.equal((await pausedConflict.json()).code,'sync_paused');
  user={id:'not-owner'};assert.equal((await mod.GET(new Request(base+'status'))).status,403);
  user=null;assert.equal((await mod.GET(new Request(base+'status'))).status,401);
  user={id:'owner'};delete process.env.OWNER_USER_ID;assert.equal((await mod.GET(new Request(base+'status'))).status,503);
  assert.equal(forwarded.length,5);
  process.env.OWNER_USER_ID='owner';
  const oldNodeEnv = process.env.NODE_ENV;
  try {
   process.env.NODE_ENV = 'development';
   const localSync = (origin) => mod.POST(new Request('http://localhost:3013/api/archive?action=sync', {
    method: 'POST', headers: { Host: '127.0.0.1:3013', Origin: origin },
   }));
   assert.equal((await localSync('http://127.0.0.1:3014')).status,403);
   assert.equal((await localSync('http://127.0.0.1:3013')).status,409);
   process.env.NODE_ENV = 'production';
   assert.equal((await localSync('http://127.0.0.1:3013')).status,403);
  } finally {
   if (oldNodeEnv === undefined) delete process.env.NODE_ENV;
   else process.env.NODE_ENV = oldNodeEnv;
  }
  globalThis.fetch=async()=>Response.json({error:'Admin token required'},{status:401});
  const rejection=await mod.GET(new Request(base+'status'));
  assert.equal(rejection.status,502);
  assert.equal(rejection.headers.get('cache-control'),'private, no-store');
  assert.match((await rejection.json()).error,/Worker rejected the configured token/);
 } finally {
  globalThis.fetch=oldFetch;delete globalThis.__dfiTestClient;
  if(oldOwner===undefined)delete process.env.OWNER_USER_ID;else process.env.OWNER_USER_ID=oldOwner;
  if(oldToken===undefined)delete process.env.ARCHIVE_ADMIN_TOKEN;else process.env.ARCHIVE_ADMIN_TOKEN=oldToken;
 }
});
