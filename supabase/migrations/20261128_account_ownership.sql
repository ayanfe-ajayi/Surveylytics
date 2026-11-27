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
