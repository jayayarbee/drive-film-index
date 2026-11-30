import assert from 'node:assert/strict';
import test from 'node:test';
import { createHash } from 'node:crypto';
import worker from '../workers/archive/worker.mjs';

function fixture({ warmPages = 9, writes = 0 } = {}) {
  const slugs = Array.from({ length: 180 }, (_, index) => `film-${index}`);
  const day = new Date().toISOString().slice(0, 10);
  const records = new Map([['archive11:job', {
    phase: 'build', slugs, day, budgetDay: day, writes, ids: {}, pages: [], partial: [], offset: 0,
  }]]);
  const written = [];
  for (let page = 0; page < warmPages; page++) {
    const batch = slugs.slice(page * 20, (page + 1) * 20);
    const key = 'archive11:page:' + createHash('sha256').update(JSON.stringify(batch)).digest('hex');
    records.set(key, { at: Date.now(), metas: batch.map((slug) => ({ id: `tmdb:${slug.slice(5)}`, name: slug })) });
  }
  return {
    written, records,
    CACHE: {
      get: async (key) => structuredClone(records.get(key)),
      put: async (key, value) => { written.push(key); records.set(key, JSON.parse(value)); },
    },
    ADMIN_TOKEN: 'test-token',
  };
}

async function manualStep(env) {
  const request = new Request('https://archive.example/sync/step', {
    method: 'POST', headers: { Authorization: 'Bearer test-token' },
  });
  const response = await worker.fetch(request, env);
  assert.equal(response.status, 200);
  return response.json();
}

test('manual warm builds checkpoint eight pages then publish the complete ordered catalogue', async () => {
  const env = fixture();
  assert.equal((await manualStep(env)).processed, 160);
  assert.deepEqual(env.written, ['archive11:job']);
  assert.equal((await manualStep(env)).processed, 180);
  assert.equal((await manualStep(env)).phase, 'done');
  const snapshot = env.records.get('archive11:snapshot');
  assert.deepEqual(Object.values(snapshot.ids), snapshot.slugs);
  assert.equal(snapshot.pages.length, 9);
});

test('manual sync checkpoints before a cold page and respects the write budget', async () => {
  const env = fixture({ warmPages: 3 });
  assert.equal((await manualStep(env)).processed, 60);
  assert.deepEqual(env.written, ['archive11:job']);
  const paused = fixture({ writes: 744 });
  assert.equal((await manualStep(paused)).paused, true);
  assert.deepEqual(paused.written, []);
});

test('scheduled sync still builds one cached page per invocation', async () => {
  const env = fixture();
  let work;
  await worker.scheduled({}, env, { waitUntil(promise) { work = promise; } });
  assert.equal((await work).processed, 20);
});
