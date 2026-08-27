import { createServerSupabaseClient } from '@/lib/supabase-server';

export async function getAccounts() {
  const supabase = await createServerSupabaseClient();
  const { data, error } = await supabase
    .from('accounts')
    .select('*')
    .order('id', { ascending: true });
  if (error) throw new Error(error.message);
  return data ?? [];
}

export async function getFilms() {
  const supabase = await createServerSupabaseClient();
  const { data, error } = await supabase
    .from('films')
    .select('*, accounts(id, profile, email)')
    .order('title', { ascending: true });
  if (error) throw new Error(error.message);
  return data ?? [];
}

export async function getFilmsOnly() {
  const films = await getFilms();
  return films.filter((f) => !f.is_series);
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
  const { data: seriesRows, error: seriesError } = await supabase
    .from('series')
    .select('*')
    .order('name', { ascending: true });
  if (seriesError) throw new Error(seriesError.message);

  const { data: episodes, error: episodesError } = await supabase
    .from('films')
    .select('*, accounts(id, profile, email)')
    .eq('is_series', true)
    .order('episode_info', { ascending: true });
  if (episodesError) throw new Error(episodesError.message);

  return (seriesRows ?? []).map((series) => ({
    ...series,
    episodes: (episodes ?? []).filter((ep) => ep.series_id === series.id),
  }));
}

export async function getRecentFilms(limit = 10) {
  const supabase = await createServerSupabaseClient();
  const { data, error } = await supabase
    .from('films')
    .select('*, accounts(id, profile, email), series(name)')
    .order('created_at', { ascending: false })
    .limit(limit);
  if (error) throw new Error(error.message);
  return data ?? [];
}

export async function getSeriesCount() {
  const supabase = await createServerSupabaseClient();
  const { count, error } = await supabase
    .from('series')
    .select('*', { count: 'exact', head: true });
  if (error) throw new Error(error.message);
  return count ?? 0;
}

export function getDistinctProfiles(accounts) {
  return [...new Set(accounts.map((a) => a.profile))].sort();
}
