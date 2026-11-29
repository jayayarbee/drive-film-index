import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';

test('TMDB TV searches use the series name and first air year while films remain the default', async (t) => {
  const source = await readFile(new URL('../app/api/tmdb/route.js', import.meta.url), 'utf8');
  const { GET } = await import(`data:text/javascript;base64,${Buffer.from(source).toString('base64')}`);
  const originalKey = process.env.TMDB_API_KEY;
  process.env.TMDB_API_KEY = 'test-key';
  t.after(() => {
    if (originalKey === undefined) delete process.env.TMDB_API_KEY;
    else process.env.TMDB_API_KEY = originalKey;
  });
  const fetch = t.mock.method(globalThis, 'fetch', async (url) => Response.json({
    results: url.pathname.endsWith('/tv')
      ? [
          { id: 1, name: 'Example', first_air_date: '2020-01-01', poster_path: '/one.jpg' },
          { id: 2, name: 'Example', first_air_date: '2024-01-01', poster_path: '/two.jpg' },
        ]
      : [{ id: 3, title: 'Example film', release_date: '2023-01-01' }],
  }));
  const base = 'https://example.test/api/tmdb?title=Example';
  const tv = await GET(new Request(base + '&type=tv&year=2024'));
  const movie = await GET(new Request(base));
  const invalid = await GET(new Request(base + '&type=person'));
  assert.equal(tv.status, 200);
  assert.deepEqual((await tv.json()).results.map(({ title, year }) => [title, year]), [
    ['Example', 2024],
    ['Example', 2020],
  ]);
  assert.equal((await movie.json()).results[0].title, 'Example film');
  assert.equal(invalid.status, 400);
  assert.deepEqual(fetch.mock.calls.map(({ arguments: [url] }) => url.pathname), ['/3/search/tv', '/3/search/movie']);
});
