import { readAll } from './paged-query';
import { readRecentAdditions } from './recent-additions';
import { createServerSupabaseClient } from '@/lib/supabase-server';

export async function getAccounts() {
  const supabase = await createServerSupabaseClient();
  return readAll(() => supabase.from('accounts').select('*').order('id'));
}

export async function getFilms() {
  const supabase = await createServerSupabaseClient();
  return readAll(() =>
    supabase
      .from('films')
      .select('*, accounts(id, profile, email)')
      .order('title')
      .order('id'),
  );
}

function standaloneFilms(query) {
  return query.is('series_id', null).or('is_series.eq.false,is_series.is.null');
}

export async function getFilmsOnly() {
  const supabase = await createServerSupabaseClient();
  return readAll(() =>
    standaloneFilms(supabase.from('films').select('*, accounts(id, profile, email)'))
      .order('title')
      .order('id'),
  );
}

export async function getFilmTitles() {
  const supabase = await createServerSupabaseClient();
  return readAll(() => standaloneFilms(supabase.from('films').select('id, title, year')).order('id'));
}

export async function getSeriesEpisodes() {
  const films = await getFilms();
  return films.filter((f) => f.is_series);
}

// Series-level data: each series row, with its episode rows (films) nested,
// grouped by season_number. This is the source for /series display and the
// Edit Series panel — episodes no longer carry their own year/genre/url,
// that lives once on the series row.
export async function getSeriesWithEpisodes() {
  const supabase = await createServerSupabaseClient();
  const [seriesRows, episodes] = await Promise.all([
    readAll(() =>
      supabase.from('series').select('*').order('name').order('id'),
    ),
    readAll(() =>
      supabase
        .from('films')
        .select('*, accounts(id, profile, email)')
        .eq('is_series', true)
        .order('episode_info')
        .order('id'),
    ),
  ]);
  return (seriesRows ?? []).map((series) => ({
    ...series,
    episodes: (episodes ?? []).filter((ep) => ep.series_id === series.id),
  }));
}

export async function getRecentAdditions() {
  const supabase = await createServerSupabaseClient();
  return readRecentAdditions(() =>
    supabase
      .from('films')
      .select('id, title, year, language, poster_path, account_id, series_id, series_name, season_number, episode_info, created_at, series(name, year, poster_path)')
      .order('created_at', { ascending: false, nullsFirst: false })
      .order('id', { ascending: false }),
  );
}

export async function getFilmCount() {
  const supabase = await createServerSupabaseClient();
  const { count, error } = await standaloneFilms(
    supabase.from('films').select('id', { count: 'exact', head: true }),
  );
  if (error) throw new Error(error.message);
  return count ?? 0;
}

export async function getSeriesCount() {
  const supabase = await createServerSupabaseClient();
  const { count, error } = await supabase
    .from('series')
    .select('*', { count: 'exact', head: true });
  if (error) throw new Error(error.message);
  return count ?? 0;
}

export async function getSeriesTitles() {
  const supabase = await createServerSupabaseClient();
  return readAll(() => supabase.from('series').select('id, name, year').order('id'));
}

export function getDistinctProfiles(accounts) {
  return [...new Set(accounts.map((a) => a.profile))].sort();
}
