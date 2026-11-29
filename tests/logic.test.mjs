import test from 'node:test';
import assert from 'node:assert/strict';
import {validUsed,freeSpace,storageTotals} from '../lib/storage.js';
import {readAll} from '../lib/paged-query.js';
import {parseEpisodeInfo,lastEpisodeNumber} from '../lib/episodes.js';
import {titleKey,reconcile} from '../lib/reconcile.js';

test('fixed 15 GB quota and decimal arithmetic',()=>{
 assert.equal(freeSpace(14.99),.01);assert.equal(freeSpace(15),0);assert.equal(validUsed(-1),false);assert.equal(validUsed(15.01),false);assert.equal(validUsed('no'),false);assert.equal(validUsed('0'),true);
 assert.deepEqual(storageTotals([{used_gb:10,free_gb:999},{used_gb:'14.5',free_gb:0}]),{used:24.5,capacity:30,free:5.5,pct:24.5/30*100});
 assert.deepEqual(storageTotals([]),{used:0,capacity:0,free:0,pct:0});
});
test('read beyond Supabase default row cap',async()=>{
 const rows=Array.from({length:1251},(_,i)=>({id:i+1}));let requests=0;
 const data=await readAll(()=>({range:async(a,b)=>{requests++;return {data:rows.slice(a,b+1),error:null}}}));
 assert.equal(data.length,1251);assert.equal(data[1250].id,1251);assert.equal(requests,3);
});
test('paged queries do not silently return incomplete results on errors',async()=>{
 await assert.rejects(()=>readAll(()=>({range:async()=>({data:[],error:{message:'offline'}})})),/offline/);
});
test('episode notation and continuation',()=>{
 assert.equal(parseEpisodeInfo('S01E01-S01E05').kind,'range');assert.equal(lastEpisodeNumber('E12-24'),24);assert.equal(lastEpisodeNumber('S01E07'),7);assert.equal(lastEpisodeNumber('S01E01-S01E05'),5);assert.equal(parseEpisodeInfo('S02').kind,'whole');assert.equal(lastEpisodeNumber('Series'),0);
});
test('reconciliation keeps parts separate, warns on ambiguity, ignores unknown years',()=>{
 const catalog=[{name:'Gangs of Wasseypur - Part 1',year:2012},{name:'Gangs of Wasseypur - Part 2',year:2012},{name:'Unknown'},{name:'Other',year:2000}];
 const films=[{title:'Gangs of Wasseypur Part 1',year:2012},{title:'Other',year:2000},{title:'Other',year:2000},{title:'Unlisted',year:2020},{title:'No year'}];
 const result=reconcile(catalog,films);assert.equal(result.matched,1);assert.deepEqual(result.catalogOnly.map(x=>x.name),['Gangs of Wasseypur - Part 2']);assert.equal(result.databaseOnly.length,1);assert.equal(result.uncertain.length,2);assert.equal(result.unknownDatabase.length,1);assert.equal(titleKey('X',null),null);
});

test('reconciliation flags conflicting release years and duplicates on either side', () => {
  const catalogue = [
    { name: 'Example', year: 2020 },
    { name: 'Example', year: 2020 },
    { name: 'Later release', year: 2022 },
  ];
  const inventory = [
    { title: 'Example', year: 2020 },
    { title: 'Example', year: 2020 },
    { title: 'Later release', year: 2021 },
  ];
  const result = reconcile(catalogue, inventory);
  assert.equal(result.duplicateInventory.length, 2);
  assert.equal(result.duplicateCatalogue.length, 2);
  assert.equal(result.uncertain.length, 3);
  assert.deepEqual(result.catalogOnly, []);
  assert.deepEqual(result.databaseOnly, []);
});
