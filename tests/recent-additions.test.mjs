import assert from 'node:assert/strict';
import test from 'node:test';
import { readRecentAdditions } from '../lib/recent-additions.js';

const show = { name: 'Example Series', year: 2020, poster_path: '/show.jpg' };
const time = (day) => `2026-11-${String(day).padStart(2, '0')}T12:00:00Z`;
const episode = (id, day, info, account, overrides = {}) => ({
  id, created_at: time(day), episode_info: info, account_id: account,
  series_id: 21, series: show, ...overrides,
});
const film = (id, day) => ({ id, title: `Film ${id}`, created_at: time(day) });

function pageQuery(rows, calls = []) {
  return () => ({
    async range(start, end) {
      calls.push([start, end]);
      return { data: rows.slice(start, end + 1) };
    },
  });
}

test('the limit applies to mixed film and series groups, with recent episodes across query pages', async () => {
  const calls = [];
  const rows = [
    episode(12, 29, 'S02E10', 'B02'),
    episode(11, 29, 'S02E02', 'A01'),
    film(10, 28),
    episode(9, 27, 'S01E04', 'B02', { season_number: 1 }),
    episode(8, 27, 'S01E01', 'C03', { series_id: 22, series: { name: 'No poster' } }),
    film(7, 26),
    episode(6, 22, 'S02E03', 'B02'),
    episode(5, 21, 'S01E01', 'A01'),
    film(4, 20),
  ];
  const entries = await readRecentAdditions(pageQuery(rows, calls), 3, 2);
  assert.deepEqual(entries.map(({ kind, title }) => [kind, title]), [
    ['series', 'Example Series'], ['film', 'Film 10'], ['series', 'No poster'],
  ]);
  assert.equal(entries[0].year, 2020);
  assert.equal(entries[0].poster_path, '/show.jpg');
  assert.equal(entries[0].episodeCount, 4);
  assert.deepEqual(entries[0].accountIds, ['A01', 'B02']);
  assert.deepEqual(entries[0].seasons.map(({ number, episodes }) => [
    number, episodes.map(({ label, accountId }) => [label, accountId]),
  ]), [
    [1, [['S01E04', 'B02']]],
    [2, [['S02E02', 'A01'], ['S02E03', 'B02'], ['S02E10', 'B02']]],
  ]);
  assert.equal(entries[2].poster_path, undefined);
  assert.equal(entries[2].episodeCount, 1);
  assert.equal(entries[2].seasons.length, 1);
  assert.ok(calls.length > 3);
});

test('legacy ranges count their episodes and older rows stay out even when fewer groups exist', async () => {
  const [entry] = await readRecentAdditions(pageQuery([
    episode(3, 29, 'S01E10', 'A01'),
    episode(2, 29, 'E02-04', 'B02', { season_number: 1 }),
    episode(1, 12, 'S01E01', 'A01'),
  ]), 10, 2);
  assert.equal(entry.episodeCount, 4);
  assert.deepEqual(entry.seasons[0].episodes.map(({ id }) => id), [2, 3]);

  const [whole] = await readRecentAdditions(pageQuery([episode(4, 29, 'S01', null)]));
  assert.equal(whole.episodeCount, null);
  assert.equal(whole.seasons[0].episodes[0].label, 'Whole season 01');
});
