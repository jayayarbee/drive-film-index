import { deepEqual, equal } from 'node:assert/strict';
import { test } from 'node:test';
import { libraryCsv, libraryExports } from '../lib/library-export.js';

test('CSV preserves Unicode and quoted fields while neutralizing formulas', () => {
  equal(
    libraryCsv(['title', 'account', 'used'], [{ title: 'Amélie, "Paris"', account: '=1+1', used: 12.43 }]),
    '\uFEFFtitle,account,used\r\n"Amélie, ""Paris""","\'=1+1",12.43\r\n',
  );
});

test('export preserves legacy episodes and record relationships', () => {
  const film = { id: 1 };
  const episode = { id: 2, series_id: 8, account_id: 'A00' };
  const legacy = { id: 3, is_series: true };
  const [films, series, episodes, accounts] = libraryExports({
    films: [film, episode, legacy], series: [{ id: 8 }], accounts: [{ id: 'A00', used_gb: 12.43 }],
  });
  deepEqual(films.rows, [film]);
  deepEqual(episodes.rows, [episode, legacy]);
  equal(series.rows[0].id, episode.series_id);
  equal(accounts.rows[0].id, episode.account_id);
  equal(accounts.rows[0].calculated_free_gb, 2.57);
});
