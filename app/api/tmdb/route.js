const TMDB_BASE = 'https://api.themoviedb.org/3';

export async function GET(request) {
  const { searchParams } = new URL(request.url);
  const title = searchParams.get('title')?.trim();
  const year = searchParams.get('year');
  const type = searchParams.get('type') ?? 'movie';

  if (!title) {
    return Response.json({ error: 'title is required' }, { status: 400 });
  }
  if (title.length > 250 || (year !== null && !/^\d{4}$/.test(year)) || !['movie', 'tv'].includes(type)) {
    return Response.json({ error: 'Invalid title, year or media type' }, { status: 400 });
  }
  if (!process.env.TMDB_API_KEY) {
    return Response.json({ error: 'TMDB_API_KEY not configured' }, { status: 500 });
  }

  try {
    const url = new URL(`${TMDB_BASE}/search/${type}`);
    url.searchParams.set('query', title);
    // Deliberately NOT sending `year` to TMDB — its year param is a hard
    // filter, not a hint, so a film indexed under a different year there
    // (premiere date vs. wide release, regional quirks) gets silently
    // excluded entirely rather than just ranked lower. We show up to 8
    // candidates and let the user pick, so nothing is lost by not
    // pre-filtering — and titles that would've returned zero results
    // now actually show up.
    // include_adult: true — this is a private, single-user library, not a
    // public app, and TMDB flags some legitimate arthouse/erotic-thriller
    // titles (e.g. festival films with explicit content) as adult, which
    // would otherwise silently exclude them from every search.
    url.searchParams.set('include_adult', 'true');
    url.searchParams.set('api_key', process.env.TMDB_API_KEY);

    const res = await fetch(url, { cache: 'no-store', signal: AbortSignal.timeout(10000) });
    if (!res.ok) {
      return Response.json({ error: 'TMDB request failed' }, { status: 502 });
    }

    const data = await res.json();
    let results = data.results || [];
    const releaseYear = (item) => {
      const date = type === 'tv' ? item.first_air_date : item.release_date;
      return date ? Number(date.slice(0, 4)) : null;
    };

    // If a year was supplied, use it to sort the best guess first —
    // without dropping any candidates the way TMDB's own year filter would.
    if (year) {
      const targetYear = Number(year);
      results = [...results].sort((a, b) => {
        const yA = releaseYear(a);
        const yB = releaseYear(b);
        const scoreA = yA === targetYear ? 0 : 1;
        const scoreB = yB === targetYear ? 0 : 1;
        return scoreA - scoreB;
      });
    }

    results = results.slice(0, 8);

    if (results.length === 0) {
      return Response.json({ results: [] });
    }

    // Return several candidates with thumbnail-size posters so the user can
    // pick the right regional/remake match themselves, rather than the app
    // silently trusting TMDB's top guess (unreliable for regional titles).
    return Response.json({
      results: results.map((film) => ({
        tmdb_id: film.id,
        title: type === 'tv' ? film.name : film.title,
        year: releaseYear(film),
        original_language: film.original_language,
        poster_path: film.poster_path,
        poster_thumb: film.poster_path
          ? `https://image.tmdb.org/t/p/w92${film.poster_path}`
          : null,
      })),
    });
  } catch {
    return Response.json({ error: 'Unexpected error contacting TMDB' }, { status: 502 });
  }
}
