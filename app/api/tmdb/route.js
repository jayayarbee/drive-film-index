import { languageName } from '@/lib/tmdb-languages';

const TMDB_BASE = 'https://api.themoviedb.org/3';

let genreCache = null; // simple in-memory cache for the life of the server instance

async function getGenreMap() {
  if (genreCache) return genreCache;

  const res = await fetch(
    `${TMDB_BASE}/genre/movie/list?api_key=${process.env.TMDB_API_KEY}`
  );
  if (!res.ok) return {};

  const data = await res.json();
  genreCache = Object.fromEntries((data.genres || []).map((g) => [g.id, g.name]));
  return genreCache;
}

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
    const film = data.results?.[0];

    if (!film) {
      return Response.json({ error: 'Not found' }, { status: 404 });
    }

    const genreMap = await getGenreMap();
    const genreNames = (film.genre_ids || []).map((id) => genreMap[id]).filter(Boolean);

    return Response.json({
      title: film.title,
      year: film.release_date ? new Date(film.release_date).getFullYear() : null,
      language: languageName(film.original_language),
      genre: genreNames.join(', '),
      overview: film.overview,
      poster_path: film.poster_path
        ? `https://image.tmdb.org/t/p/w185${film.poster_path}`
        : null,
      tmdb_id: film.id,
    });
  } catch {
    return Response.json({ error: 'Unexpected error contacting TMDB' }, { status: 502 });
  }
}
