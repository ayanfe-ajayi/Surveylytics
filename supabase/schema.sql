-- Account-owned analyses. Run this complete file for a new installation.
create table if not exists public.analyses (
 id uuid primary key default gen_random_uuid(),
 name text not null check (length(trim(name)) between 1 and 160),
 description text not null default '',
 original_filename text not null default '',
 file_type text,
 respondent_count integer not null default 0 check (respondent_count between 0 and 20000),
 column_count integer not null default 0 check (column_count between 0 and 150),
 dataset jsonb not null check (octet_length(dataset::text) <= 5000000),
 analysis_config jsonb not null default '{"excluded": []}',
 created_at timestamptz not null default now(),
 updated_at timestamptz not null default now()
);
create index if not exists analyses_updated_idx on public.analyses(updated_at desc);
create index if not exists analyses_created_idx on public.analyses(created_at desc);
create or replace function public.set_analysis_updated_at() returns trigger language plpgsql set search_path=public as $$
begin new.updated_at = now(); return new; end; $$;
drop trigger if exists analyses_updated_at on public.analyses;
create trigger analyses_updated_at before update on public.analyses for each row execute function public.set_analysis_updated_at();

-- Run in the Supabase SQL Editor AFTER schema.sql on existing installations.
-- Existing unowned analyses are preserved, but hidden from all app accounts.
begin;
alter table public.analyses add column if not exists user_id uuid references auth.users(id) on delete cascade;
alter table public.analyses alter column user_id set default auth.uid();
-- NOT VALID preserves old unowned rows while requiring ownership for new writes.
alter table public.analyses drop constraint if exists analyses_owner_required;
alter table public.analyses add constraint analyses_owner_required check (user_id is not null) not valid;
create index if not exists analyses_user_updated_idx on public.analyses(user_id, updated_at desc);
alter table public.analyses enable row level security;
drop policy if exists "Shared demo workspace" on public.analyses;
drop policy if exists "Read own analyses" on public.analyses;
drop policy if exists "Create own analyses" on public.analyses;
drop policy if exists "Update own analyses" on public.analyses;
drop policy if exists "Delete own analyses" on public.analyses;
revoke all on public.analyses from anon;
grant select, insert, update, delete on public.analyses to authenticated;
create policy "Read own analyses" on public.analyses for select to authenticated
 using ((select auth.uid()) = user_id);
create policy "Create own analyses" on public.analyses for insert to authenticated
 with check ((select auth.uid()) = user_id);
create policy "Update own analyses" on public.analyses for update to authenticated
 using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy "Delete own analyses" on public.analyses for delete to authenticated
 using ((select auth.uid()) = user_id);
commit;
