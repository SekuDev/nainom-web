-- Restricted online preview. No medicine names, notes, or patient records.
begin;
create table if not exists public.nainom_demo_sync (
 user_id uuid primary key references auth.users(id) on delete cascade,
 theme text not null check(theme in ('day','night')),
 motion text not null check(motion in ('on','off')),
 morning boolean not null default false,
 midday boolean not null default false,
 evening boolean not null default false,
 revision uuid not null
);
alter table public.nainom_demo_sync enable row level security;
alter table public.nainom_demo_sync force row level security;
revoke all on public.nainom_demo_sync from public, anon, authenticated;
grant select,insert,update,delete on public.nainom_demo_sync to authenticated;
drop policy if exists demo_read on public.nainom_demo_sync;
drop policy if exists demo_insert on public.nainom_demo_sync;
drop policy if exists demo_update on public.nainom_demo_sync;
drop policy if exists demo_delete on public.nainom_demo_sync;
create policy demo_read on public.nainom_demo_sync for select to authenticated using ((select auth.uid())=user_id);
create policy demo_insert on public.nainom_demo_sync for insert to authenticated with check ((select auth.uid())=user_id);
create policy demo_update on public.nainom_demo_sync for update to authenticated using ((select auth.uid())=user_id) with check ((select auth.uid())=user_id);
create policy demo_delete on public.nainom_demo_sync for delete to authenticated using ((select auth.uid())=user_id);
commit;
select c.relrowsecurity as rls_enabled,
has_table_privilege('anon','public.nainom_demo_sync','SELECT') as anon_read,
has_table_privilege('anon','public.nainom_demo_sync','INSERT') as anon_insert,
has_table_privilege('anon','public.nainom_demo_sync','UPDATE') as anon_update,
has_table_privilege('anon','public.nainom_demo_sync','DELETE') as anon_delete,
(select count(*) from pg_policies where schemaname='public' and tablename='nainom_demo_sync') as policy_count
from pg_class c where c.oid='public.nainom_demo_sync'::regclass;
