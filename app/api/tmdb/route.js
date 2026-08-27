const TMDB_BASE = 'https://api.themoviedb.org/3';

export async function GET(request) {
  const { searchParams } = new URL(request.url);
  const title = searchParams.get('title');
  const year = searchParams.get('year');

  if (!title) {
    return Response.json({ error: 'title is required' }, { status: 400 });
  }
  if (!process.env.TMDB_API_KEY) {
    return Response.json({ error: 'TMDB_API_KEY not configured' }, { status: 500 });
  }

  try {
    const url = new URL(`${TMDB_BASE}/search/movie`);
    url.searchParams.set('query', title);
    if (year) url.searchParams.set('year', year);
    url.searchParams.set('api_key', process.env.TMDB_API_KEY);

    const res = await fetch(url.toString());
    if (!res.ok) {
      return Response.json({ error: 'TMDB request failed' }, { status: 502 });
    }

    const data = await res.json();
    const results = (data.results || []).slice(0, 6);

    if (results.length === 0) {
      return Response.json({ results: [] });
    }

    // Return several candidates with thumbnail-size posters so the user can
    // pick the right regional/remake match themselves, rather than the app
    // silently trusting TMDB's top guess (unreliable for regional titles).
    return Response.json({
      results: results.map((film) => ({
        tmdb_id: film.id,
        title: film.title,
        year: film.release_date ? new Date(film.release_date).getFullYear() : null,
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
