-- ============================================
-- Migration: introduce a proper `series` table
-- ============================================
-- Run this in Supabase SQL Editor. Safe to run once on a database that
-- already has the original schema + imported data.

-- 1. New series table — one row per show, holds the fields that apply to
--    the whole series rather than per-episode (year, genre, URL).
create table series (
  id bigint generated always as identity primary key,
  name text not null unique,
  year int,
  genre text,
  letterboxd_url text,
  created_at timestamptz default now()
);

alter table series enable row level security;
create policy "owner only" on series for all
  using (auth.role() = 'authenticated')
  with check (auth.role() = 'authenticated');

-- 2. Link films -> series via a proper foreign key.
alter table films add column series_id bigint references series(id) on delete cascade;

-- 3. Add a season_number column — episode_info stays as the free-text
--    "S01E02" style code for display, but season_number lets the Edit
--    Series panel group episodes into season blocks reliably.
alter table films add column season_number int;

-- 4. Migrate existing series data: for each distinct series_name among
--    current episode rows, create a series row (using the first non-null
--    year/genre/url found among its episodes), then point those episodes
--    at the new series_id and backfill season_number from episode_info.
insert into series (name, year, genre, letterboxd_url)
select distinct on (series_name)
  series_name,
  year,
  genre,
  letterboxd_url
from films
where is_series = true and series_name is not null
order by series_name, year nulls last;

update films f
set series_id = s.id
from series s
where f.is_series = true and f.series_name = s.name;

-- Backfill season_number: parse the leading "S01" where present, otherwise
-- default to season 1 — every episode_info shape in current use (E07,
-- E01-E02, "Series", etc.) represents a single-season show, so this is a
-- safe default rather than leaving rows ungrouped.
update films
set season_number = coalesce(
  substring(episode_info from 'S(\d{2})')::int,
  1
)
where is_series = true;

-- 5. Episode rows no longer need their own year/genre/url — that data now
--    lives once on the series row. Leaving the columns in place (nullable)
--    for standalone films, just clearing them on episode rows so the UI
--    has a single source of truth.
update films
set year = null, genre = null, letterboxd_url = null
where is_series = true;

-- 6. Index for the new relationship.
create index idx_films_series_id on films(series_id);
