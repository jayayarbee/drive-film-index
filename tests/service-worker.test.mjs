import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';
import { runInNewContext } from 'node:vm';

test('the service worker serves the offline screen only for same-origin GET navigations', async () => {
  const source = await readFile(new URL('../public/sw.js', import.meta.url), 'utf8');
  const origin = 'https://index.example';
  const handlers = new Map();
  const fallback = new Response('Offline');

  runInNewContext(source, {
    self: {
      location: { origin },
      addEventListener: (name, handler) => handlers.set(name, handler),
    },
    URL,
    Response,
    fetch: async () => { throw new Error('network unavailable'); },
    caches: { open: async () => ({ match: async () => fallback }) },
  });

  function dispatch(request) {
    let result;
    handlers.get('fetch')({ request, respondWith: (response) => { result = response; } });
    return result;
  }

  assert.equal(await dispatch({ url: origin + '/films', mode: 'navigate', method: 'GET' }), fallback);
  assert.equal(dispatch({ url: origin + '/api/archive', mode: 'cors', method: 'GET' }), undefined);
  assert.equal(dispatch({ url: origin + '/films', mode: 'navigate', method: 'POST' }), undefined);
  assert.equal(dispatch({ url: 'https://other.example/', mode: 'navigate', method: 'GET' }), undefined);
});
