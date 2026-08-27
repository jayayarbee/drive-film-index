// One-time genre backfill for existing standalone films.
//
// Usage:
//   1. npm install @supabase/supabase-js (if not already installed)
//   2. set NEXT_PUBLIC_SUPABASE_URL=...
//      set SUPABASE_SERVICE_ROLE_KEY=...
//      set TMDB_API_KEY=...
//   3. node backfill-genre.js
//
// Only touches films where genre is currently null/empty. Matches by
// title + year against TMDB's search/movie endpoint. Safe to re-run —
// already-filled genres are skipped, so a partial run can be resumed.

import { createClient } from '@supabase/supabase-js';

const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL;
const SERVICE_ROLE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY;
const TMDB_API_KEY = process.env.TMDB_API_KEY;

if (!SUPABASE_URL || !SERVICE_ROLE_KEY || !TMDB_API_KEY) {
  console.error(
    'Missing env vars. Set NEXT_PUBLIC_SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, and TMDB_API_KEY before running.'
  );
  process.exit(1);
}

const supabase = createClient(SUPABASE_URL, SERVICE_ROLE_KEY);

let genreMap = null;
async function getGenreMap() {
  if (genreMap) return genreMap;
  try {
    const res = await fetchWithRetry(
      `https://api.themoviedb.org/3/genre/movie/list?api_key=${TMDB_API_KEY}`
    );
    const data = await res.json();
    genreMap = Object.fromEntries((data.genres || []).map((g) => [g.id, g.name]));
  } catch {
    console.error('Could not fetch genre list from TMDB after retries — aborting.');
    process.exit(1);
  }
  return genreMap;
}

// Small delay between requests to stay well under TMDB's rate limits.
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

async function fetchWithRetry(url, attempts = 3) {
  for (let i = 0; i < attempts; i++) {
    try {
      const res = await fetch(url);
      return res;
    } catch (err) {
      if (i === attempts - 1) throw err;
      await sleep(1000 * (i + 1)); // back off a bit longer each retry
    }
  }
}

async function searchTmdbSafe(title, year) {
  const url = new URL('https://api.themoviedb.org/3/search/movie');
  url.searchParams.set('query', title);
  if (year) url.searchParams.set('year', year);
  url.searchParams.set('api_key', TMDB_API_KEY);

  try {
    const res = await fetchWithRetry(url.toString());
    if (!res.ok) return null;
    const data = await res.json();
    return data.results?.[0] || null;
  } catch {
    return null; // network failure after retries — treat as no match, keep going
  }
}

async function main() {
  const { data: films, error } = await supabase
    .from('films')
    .select('id, title, year, genre')
    .eq('is_series', false)
    .or('genre.is.null,genre.eq.');

  if (error) {
    console.error('Could not fetch films:', error.message);
    process.exit(1);
  }

  console.log(`Found ${films.length} films missing genre.\n`);

  const genres = await getGenreMap();
  const unmatched = [];
  let filled = 0;

  for (const [i, film] of films.entries()) {
    if (i > 0 && i % 25 === 0) {
      console.log(`  … ${i}/${films.length} processed so far`);
    }

    const result = await searchTmdbSafe(film.title, film.year);

    if (!result) {
      unmatched.push({ title: film.title, year: film.year, reason: 'no TMDB match' });
      await sleep(250);
      continue;
    }

    const genreNames = (result.genre_ids || []).map((id) => genres[id]).filter(Boolean);
    if (genreNames.length === 0) {
      unmatched.push({ title: film.title, year: film.year, reason: 'matched but no genre data' });
      await sleep(250);
      continue;
    }

    const genreString = genreNames.join(', ');
    const { error: updateError } = await supabase
      .from('films')
      .update({ genre: genreString })
      .eq('id', film.id);

    if (updateError) {
      unmatched.push({ title: film.title, year: film.year, reason: updateError.message });
    } else {
      filled += 1;
      console.log(`  ✓ ${film.title} (${film.year || '—'}) → ${genreString}`);
    }

    await sleep(250); // TMDB rate limit courtesy
  }

  console.log(`\n${filled} films updated.`);

  if (unmatched.length > 0) {
    console.log(`\n${unmatched.length} films need manual genre entry (via Edit Film):\n`);
    for (const u of unmatched) {
      console.log(`  [${u.reason}] ${u.title} (${u.year || '—'})`);
    }
  }

  console.log('\nDone.');
}

main().catch((err) => {
  console.error('\nUnexpected error, but progress so far was already saved to the database:');
  console.error(err.message || err);
  console.error('\nJust re-run the script — it will pick up where it left off.');
  process.exit(1);
});
