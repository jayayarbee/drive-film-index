-- Enables a shared poster per series. Existing series and storage assignments
-- are preserved. Run this once after reviewing it against the existing schema.
alter table public.series add column if not exists poster_path text;
