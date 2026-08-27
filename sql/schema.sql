-- ============================================
-- Drive Film Index — Supabase Schema
-- ============================================

-- Accounts table
create table accounts (
  id text primary key,                    -- 'A00', 'B03', etc. (uppercase)
  profile text not null,                  -- 'A', 'B', 'C', etc. (uppercase) — derived from id, but stored for fast filtering
  email text,
  two_fa boolean default false,
  used_gb numeric(6,2) default 0,
  free_gb numeric(6,2) default 15,
  created_at timestamptz default now()
);

-- Films table (also stores series episodes as individual rows)
create table films (
  id bigint generated always as identity primary key,
  title text not null,
  year int,
  language text,                          -- full name, e.g. 'Malayalam' (mapped from TMDB code)
  genre text,                             -- comma-separated, e.g. 'Drama, Thriller'
  letterboxd_url text,
  is_series boolean default false,
  series_name text,                       -- e.g. 'Mindhunter', 'Pluribus' (null for standalone films)
  episode_info text,                      -- e.g. 'S01E02', 'E01-E06' (null for standalone films)
  account_id text references accounts(id) on delete set null,
  poster_path text,                       -- TMDB poster path, useful for /films and /manage UI
  created_at timestamptz default now()    -- drives "Recent additions" on dashboard
);

-- Indexes for the filters/search the brief specifies
create index idx_films_series_name on films(series_name) where is_series = true;
create index idx_films_language on films(language);
create index idx_films_year on films(year);
create index idx_films_account on films(account_id);
create index idx_accounts_profile on accounts(profile);

-- Keep profile in sync with id automatically (so the UI never has to compute it)
create or replace function set_profile_from_id()
returns trigger as $$
begin
  new.profile := upper(left(new.id, 1));
  return new;
end;
$$ language plpgsql;

create trigger trg_set_profile
before insert or update of id on accounts
for each row execute function set_profile_from_id();

-- Enable RLS
alter table accounts enable row level security;
alter table films enable row level security;

-- RLS policies (only authenticated user can access — single-user app)
create policy "owner only" on accounts for all
  using (auth.role() = 'authenticated')
  with check (auth.role() = 'authenticated');

create policy "owner only" on films for all
  using (auth.role() = 'authenticated')
  with check (auth.role() = 'authenticated');
