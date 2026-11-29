-- OPTIONAL: run only after testing the new UI, taking a DB backup and
-- verifying the UUID in Supabase Authentication > Users.
-- This adds a restrictive policy without dropping the existing policies.
-- Replace the UUID below with your actual authenticated owner UUID.
-- If unchanged or not a real auth user, the transaction aborts.
-- Review existing policies first. No record contents are modified.
begin;
do $$
declare owner_id uuid := '00000000-0000-0000-0000-000000000000';
        table_name text;
begin
  if owner_id = '00000000-0000-0000-0000-000000000000'::uuid or not exists(select 1 from auth.users where id=owner_id) then
    raise exception 'Replace the placeholder with the correct Supabase owner UUID';
  end if;
  foreach table_name in array array['accounts','films','series'] loop
    execute format('alter table public.%I enable row level security', table_name);
    execute format('drop policy if exists dfi_owner_restriction on public.%I', table_name);
    execute format('create policy dfi_owner_restriction on public.%I as restrictive for all to authenticated using (auth.uid() = %L::uuid) with check (auth.uid() = %L::uuid)',table_name,owner_id,owner_id);
  end loop;
end $$;
commit;
-- Rollback if necessary (as postgres):
-- drop policy if exists dfi_owner_restriction on public.accounts;
-- drop policy if exists dfi_owner_restriction on public.films;
-- drop policy if exists dfi_owner_restriction on public.series;
