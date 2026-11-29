import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';
import { seriesLanguages } from '../lib/languages.js';

test('film language data excludes flagged and linked episodes at the database query', async () => {
  const source = await readFile(new URL('../lib/data.js', import.meta.url), 'utf8');
  const isolated = source
    .replace("import { readRecentAdditions } from './recent-additions';", '')
    .replace("import { readAll } from './paged-query';", 'const readAll = (query) => query().rows;')
    .replace("import { createServerSupabaseClient } from '@/lib/supabase-server';", 'const createServerSupabaseClient = globalThis.__filmLanguageTestClient;');
  const film = { id: 1, is_series: false, series_id: null, language: 'English' };
  const legacyFilm = { id: 2, is_series: null, series_id: null, language: 'Hindi' };
  const episodes = [
    { id: 3, is_series: true, series_id: 7, language: 'Korean' },
    { id: 4, is_series: false, series_id: 7, language: 'Korean' },
    { id: 5, is_series: true, series_id: null, language: 'Korean' },
  ];
  let rows = [film, legacyFilm, ...episodes];
  globalThis.__filmLanguageTestClient = async () => ({
    from(table) {
      assert.equal(table, 'films');
      return {
        rows: [...rows],
        select() { return this; },
        is(column, value) {
          assert.equal(column, 'series_id');
          this.rows = this.rows.filter((row) => row[column] === value);
          return this;
        },
        or(condition) {
          assert.equal(condition, 'is_series.eq.false,is_series.is.null');
          this.rows = this.rows.filter((row) => row.is_series !== true);
          this.count = this.rows.length;
          return this;
        },
        order() { return this; },
      };
    },
  });
  try {
    const { getFilmsOnly, getFilmCount } = await import(`data:text/javascript;base64,${Buffer.from(isolated).toString('base64')}`);
    assert.deepEqual(await getFilmsOnly(), [film, legacyFilm]);
    assert.equal(await getFilmCount(), 2);
    rows = [film, legacyFilm, ...episodes.map((episode) => ({ ...episode, language: 'French' }))];
    assert.deepEqual(await getFilmsOnly(), [film, legacyFilm]);
    rows = [film, legacyFilm];
    assert.deepEqual(await getFilmsOnly(), [film, legacyFilm]);
    assert.equal(await getFilmCount(), 2);
  } finally {
    delete globalThis.__filmLanguageTestClient;
  }
});

test('series language choices come from distinct episode languages', () => {
  assert.deepEqual(seriesLanguages([{ language: ' English ' }, { language: 'English' }, { language: null }]), ['English']);
  assert.deepEqual(seriesLanguages([{ language: 'Hindi' }, { language: 'English' }]), ['English', 'Hindi']);
  assert.deepEqual(seriesLanguages([]), []);
});
