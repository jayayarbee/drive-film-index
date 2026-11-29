import { deepEqual } from 'node:assert/strict';
import { test } from 'node:test';
import { filterLibraryTitles } from '../lib/title-search.js';

test('library title search handles partial titles, mixed case, and release years', () => {
  const entries = [
    { title: 'Dune', year: 1984 },
    { title: 'Dune: Part Two', year: 2024 },
    { title: 'Dune: Prophecy', year: 2024 },
  ];

  deepEqual(filterLibraryTitles(entries, '  pArT  2024 '), [entries[1]]);
  deepEqual(filterLibraryTitles(entries, 'proph'), [entries[2]]);
  deepEqual(filterLibraryTitles(entries, 'dun'), entries);
  deepEqual(filterLibraryTitles(entries, ''), []);
  deepEqual(filterLibraryTitles(entries, '   '), []);
});
