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

test('the branding update refreshes shell assets and removes only the old app shell', async () => {
  const source = await readFile(new URL('../public/sw.js', import.meta.url), 'utf8');
  const handlers = new Map();
  const installed = [];
  const deleted = [];
  const opened = [];
  let activated = false;
  let claimed = false;
  runInNewContext(source, {
    self: {
      addEventListener: (name, handler) => handlers.set(name, handler),
      skipWaiting: async () => { activated = true; },
      clients: { claim: async () => { claimed = true; } },
    },
    Request: class {
      constructor(url, options) { Object.assign(this, { url, ...options }); }
    },
    caches: {
      open: async (name) => {
        opened.push(name);
        return { addAll: async (requests) => { installed.push(...requests); } };
      },
      keys: async () => ['dfi-shell-v3', 'dfi-shell-v4', 'other-app'],
      delete: async (name) => { deleted.push(name); },
    },
  });
  for (const name of ['install', 'activate']) {
    let pending;
    handlers.get(name)({ waitUntil: (promise) => { pending = promise; } });
    await pending;
  }
  assert.deepEqual(opened, ['dfi-shell-v4']);
  assert.deepEqual(deleted, ['dfi-shell-v3']);
  assert.equal(activated && claimed, true);
  assert.ok(installed.every(({ cache }) => cache === 'reload'));
  assert.ok(installed.some(({ url }) => url === '/icons/dmi-maskable-512.png'));
  assert.ok(installed.some(({ url }) => url === '/icons/apple-touch-icon.png'));
  assert.ok(installed.every(({ url }) => url === '/offline.html' || url.startsWith('/icons/')));
});
