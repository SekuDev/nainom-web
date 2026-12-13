-- Nainom fictional-data infrastructure. No medication or health data.
begin;
create table if not exists public.nainom_preview_preferences (
  user_id uuid primary key references auth.users(id) on delete cascade,
  theme text not null default 'day' check (theme in ('day','night')),
  motion text not null default 'on' check (motion in ('on','off'))
);
alter table public.nainom_preview_preferences enable row level security;
alter table public.nainom_preview_preferences force row level security;
revoke all on table public.nainom_preview_preferences from public, anon, authenticated;
grant select, insert, update, delete on table public.nainom_preview_preferences to authenticated;
drop policy if exists nainom_own_select on public.nainom_preview_preferences;
drop policy if exists nainom_own_insert on public.nainom_preview_preferences;
drop policy if exists nainom_own_update on public.nainom_preview_preferences;
drop policy if exists nainom_own_delete on public.nainom_preview_preferences;
create policy nainom_own_select on public.nainom_preview_preferences for select to authenticated using ((select auth.uid()) = user_id);
create policy nainom_own_insert on public.nainom_preview_preferences for insert to authenticated with check ((select auth.uid()) = user_id);
create policy nainom_own_update on public.nainom_preview_preferences for update to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy nainom_own_delete on public.nainom_preview_preferences for delete to authenticated using ((select auth.uid()) = user_id);
-- Public diagnostic deliberately returns a constant; no reads or writes to private tables.
create or replace function public.nainom_preview_status()
returns jsonb language sql stable security invoker set search_path = ''
as $$ select '{"ready":true,"scope":"fictional-preview"}'::jsonb $$;
revoke all on function public.nainom_preview_status() from public, anon, authenticated;
grant execute on function public.nainom_preview_status() to anon, authenticated;
commit;
-- Expected result: true for RLS, false for all anonymous table privileges, 4 policies.
select c.relrowsecurity as rls_enabled,
  has_table_privilege('anon','public.nainom_preview_preferences','SELECT') as anon_read,
  has_table_privilege('anon','public.nainom_preview_preferences','INSERT') as anon_insert,
  has_table_privilege('anon','public.nainom_preview_preferences','UPDATE') as anon_update,
  has_table_privilege('anon','public.nainom_preview_preferences','DELETE') as anon_delete,
  (select count(*) from pg_policies where schemaname='public' and tablename='nainom_preview_preferences') as policy_count
from pg_class c where c.oid='public.nainom_preview_preferences'::regclass;
