// scripts/backfill-posters.js
//
// One-time backfill: finds a TMDB poster for every film missing poster_path,
// and saves it ONLY when TMDB's top result's release year matches the film's
// year exactly. Everything else is left alone and logged, so you can pick a
// poster manually later via the "Find poster" picker on Add/Edit Film —
// same reasoning as why TMDB autofill was dropped for regional titles.
//
// This does NOT touch title, year, language, genre, or account — only
// poster_path, and only when it's currently empty.
//
// Usage:
//   1. In the project root, create a temporary .env for this script (do NOT
//      commit it) or just set the vars inline when running:
//
//        set SUPABASE_URL=https://xxxx.supabase.co
//        set SUPABASE_SERVICE_ROLE_KEY=your_service_role_key
//        set TMDB_API_KEY=your_tmdb_key
//        node scripts/backfill-posters.js
//
//      (On Windows Command Prompt, `set` only persists for that terminal
//      session — matches your existing workflow notes.)
//
//   2. Requires @supabase/supabase-js, already a project dependency.
//
//   3. Uses the SERVICE ROLE key (not anon) because RLS only allows the
//      `authenticated` role, and this script runs outside a logged-in
//      browser session. Get it from Supabase → Project Settings → API Keys
//      → service_role (keep it secret, never put it in .env.local /
//      never commit it — it bypasses RLS entirely).

const { createClient } = require('@supabase/supabase-js');

const SUPABASE_URL = process.env.SUPABASE_URL;
const SUPABASE_SERVICE_ROLE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY;
const TMDB_API_KEY = process.env.TMDB_API_KEY;

if (!SUPABASE_URL || !SUPABASE_SERVICE_ROLE_KEY || !TMDB_API_KEY) {
  console.error(
    'Missing env vars. Required: SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, TMDB_API_KEY'
  );
  process.exit(1);
}

const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY);

const TMDB_BASE = 'https://api.themoviedb.org/3';
const RATE_LIMIT_DELAY_MS = 260; // stay comfortably under TMDB's ~40 req/10s limit

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function searchTmdb(title) {
  // Not sending `year` to TMDB — it's a hard filter there, not a hint, so a
  // film indexed under a slightly different year (premiere vs. wide release)
  // gets silently excluded entirely. We fetch all title matches and compare
  // years ourselves in the caller.
  const url = new URL(`${TMDB_BASE}/search/movie`);
  url.searchParams.set('query', title);
  url.searchParams.set('include_adult', 'false');
  url.searchParams.set('api_key', TMDB_API_KEY);

  const res = await fetch(url.toString());
  if (!res.ok) throw new Error(`TMDB ${res.status}`);
  const data = await res.json();
  return data.results || [];
}

async function main() {
  console.log('Fetching films missing a poster...');

  const { data: films, error } = await supabase
    .from('films')
    .select('id, title, year, is_series')
    .is('poster_path', null)
    .eq('is_series', false); // series episodes don't carry their own poster

  if (error) {
    console.error('Failed to fetch films:', error.message);
    process.exit(1);
  }

  console.log(`${films.length} films need a poster.\n`);

  const matched = [];
  const skippedNoYear = [];
  const skippedNoMatch = [];
  const skippedYearMismatch = [];
  const failed = [];

  for (let i = 0; i < films.length; i++) {
    const film = films[i];
    process.stdout.write(`[${i + 1}/${films.length}] ${film.title}... `);

    if (!film.year) {
      console.log('skipped (no year on file)');
      skippedNoYear.push(film);
      await sleep(RATE_LIMIT_DELAY_MS);
      continue;
    }

    try {
      const results = await searchTmdb(film.title);

      if (results.length === 0) {
        console.log('no TMDB match');
        skippedNoMatch.push(film);
      } else {
        // Check ALL candidates for a year match, not just TMDB's #1 result —
        // niche/regional titles often aren't ranked first even when present.
        const yearMatch = results.find((r) => {
          const y = r.release_date ? new Date(r.release_date).getFullYear() : null;
          return y === film.year && r.poster_path;
        });

        if (!yearMatch) {
          const top = results[0];
          const topYear = top.release_date ? new Date(top.release_date).getFullYear() : null;
          console.log(
            `no year match among ${results.length} candidate(s) (top: "${top.title}", ${topYear ?? '—'})`
          );
          skippedYearMismatch.push({
            ...film,
            candidates: results.map((r) => ({
              title: r.title,
              year: r.release_date ? new Date(r.release_date).getFullYear() : null,
            })),
          });
        } else {
          const { error: updateError } = await supabase
            .from('films')
            .update({ poster_path: yearMatch.poster_path })
            .eq('id', film.id);

          if (updateError) {
            console.log(`FAILED to save (${updateError.message})`);
            failed.push({ ...film, reason: updateError.message });
          } else {
            console.log(`matched ✓ (${yearMatch.title}, ${film.year})`);
            matched.push(film);
          }
        }
      }
    } catch (err) {
      console.log(`FAILED (${err.message})`);
      failed.push({ ...film, reason: err.message });
    }

    await sleep(RATE_LIMIT_DELAY_MS);
  }

  console.log('\n--- Summary ---');
  console.log(`Matched & saved:        ${matched.length}`);
  console.log(`Skipped, no year:       ${skippedNoYear.length}`);
  console.log(`Skipped, no TMDB match: ${skippedNoMatch.length}`);
  console.log(`Skipped, year mismatch: ${skippedYearMismatch.length}`);
  console.log(`Failed:                 ${failed.length}`);

  if (skippedYearMismatch.length > 0) {
    console.log('\nNo year match among candidates (likely regional titles/remakes — review manually via the poster picker):');
    skippedYearMismatch.forEach((f) => {
      const candidateList = (f.candidates || [])
        .slice(0, 3)
        .map((c) => `"${c.title}" (${c.year ?? '—'})`)
        .join(', ');
      console.log(`  - "${f.title}" (${f.year}) — closest TMDB candidates: ${candidateList}`);
    });
  }

  if (skippedNoMatch.length > 0) {
    console.log('\nNo TMDB match at all (try the manual picker, title may need adjusting):');
    skippedNoMatch.forEach((f) => console.log(`  - "${f.title}" (${f.year})`));
  }

  if (skippedNoYear.length > 0) {
    console.log('\nNo year on file (add a year first, or use the manual picker):');
    skippedNoYear.forEach((f) => console.log(`  - "${f.title}"`));
  }

  if (failed.length > 0) {
    console.log('\nErrors while saving (check connection/permissions and re-run):');
    failed.forEach((f) => console.log(`  - "${f.title}": ${f.reason}`));
  }
}

main();
