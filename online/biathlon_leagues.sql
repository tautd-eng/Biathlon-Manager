-- Biathlon Manager: leagues for two or more managers.
-- Run once in Supabase (the same project as biathlon_saves) → SQL Editor. It can be run again without losing anything.
-- One league = one state with a version number. A new state is taken only from somebody who had the newest one,
-- so a race can be run only once and everybody gets the same result. The tables are closed; players reach them only through the functions below.
create table if not exists public.biathlon_leagues (
  id uuid primary key default gen_random_uuid(),
  code text not null unique,
  owner uuid references auth.users (id) on delete set null,
  meta jsonb not null default '{}'::jsonb,
  v integer not null default 1,
  data text not null,
  patch text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create table if not exists public.biathlon_members (
  league_id uuid not null references public.biathlon_leagues (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  tid text not null,
  name text not null,
  ready jsonb,
  doing text not null default '',
  seen_at timestamptz not null default now(),
  joined_at timestamptz not null default now(),
  primary key (league_id, user_id),
  unique (league_id, tid)
);
create index if not exists biathlon_members_user on public.biathlon_members (user_id);
alter table public.biathlon_leagues enable row level security;
alter table public.biathlon_members enable row level security;
revoke all on public.biathlon_leagues, public.biathlon_members from public, anon, authenticated;

-- who is in the league; "me" marks the one who asks, "ago" is how many seconds ago he was here
create or replace function public.bl_people(p_id uuid) returns jsonb language sql stable security definer set search_path = '' as $$
  select coalesce(jsonb_agg(jsonb_build_object('me', m.user_id = auth.uid(), 'tid', m.tid, 'name', m.name, 'ready', m.ready, 'doing', m.doing,
    'ago', extract(epoch from now() - m.seen_at)::int) order by m.joined_at, m.tid), '[]'::jsonb) from public.biathlon_members m where m.league_id = p_id
$$;
create or replace function public.bl_in(p_id uuid) returns void language plpgsql stable security definer set search_path = '' as $$
begin if auth.uid() is null or not exists (select 1 from public.biathlon_members where league_id = p_id and user_id = auth.uid()) then raise exception 'You are not in this league.'; end if; end $$;

create or replace function public.bl_create(p_data text, p_meta jsonb, p_tid text, p_name text) returns jsonb language plpgsql security definer set search_path = '' as $$
declare l public.biathlon_leagues;
begin
  if auth.uid() is null then raise exception 'Sign in first.'; end if;
  if length(p_data) > 12000000 or length(p_meta::text) > 100000 then raise exception 'This game is too big to play online.'; end if;
  if (select count(*) from public.biathlon_leagues where owner = auth.uid()) >= 12 then raise exception 'You have too many leagues. Leave an old one first.'; end if;
  insert into public.biathlon_leagues (code, owner, meta, data) values (upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 8)), auth.uid(), p_meta, p_data) returning * into l;
  insert into public.biathlon_members (league_id, user_id, tid, name) values (l.id, auth.uid(), left(p_tid, 8), left(p_name, 24));
  return jsonb_build_object('id', l.id, 'code', l.code, 'v', l.v);
end $$;

create or replace function public.bl_list() returns jsonb language sql stable security definer set search_path = '' as $$
  select coalesce(jsonb_agg(jsonb_build_object('id', l.id, 'code', l.code, 'meta', l.meta, 'at', l.updated_at, 'people', public.bl_people(l.id)) order by l.updated_at desc), '[]'::jsonb)
  from public.biathlon_leagues l join public.biathlon_members m on m.league_id = l.id where m.user_id = auth.uid()
$$;

-- what somebody with the code sees before he joins
create or replace function public.bl_find(p_code text) returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare l public.biathlon_leagues;
begin
  if auth.uid() is null then raise exception 'Sign in first.'; end if;
  select * into l from public.biathlon_leagues where code = upper(trim(p_code)); if not found then raise exception 'There is no league with this code.'; end if;
  return jsonb_build_object('id', l.id, 'code', l.code, 'meta', l.meta, 'people', public.bl_people(l.id));
end $$;

create or replace function public.bl_join(p_code text, p_tid text, p_name text) returns uuid language plpgsql security definer set search_path = '' as $$
declare k uuid;
begin
  if auth.uid() is null then raise exception 'Sign in first.'; end if;
  select id into k from public.biathlon_leagues where code = upper(trim(p_code)) for update; if not found then raise exception 'There is no league with this code.'; end if;
  if exists (select 1 from public.biathlon_members where league_id = k and user_id = auth.uid()) then return k; end if;
  if exists (select 1 from public.biathlon_members where league_id = k and tid = p_tid) then raise exception 'Somebody has just taken this team.'; end if;
  insert into public.biathlon_members (league_id, user_id, tid, name) values (k, auth.uid(), left(p_tid, 8), left(p_name, 24)); return k;
end $$;

-- asked every few seconds: who is here, and what is new since version p_v. One step behind gets only the changes
create or replace function public.bl_sync(p_id uuid, p_v integer, p_doing text) returns jsonb language plpgsql security definer set search_path = '' as $$
declare l public.biathlon_leagues;
begin
  perform public.bl_in(p_id);
  update public.biathlon_members set seen_at = now(), doing = left(coalesce(p_doing, ''), 20) where league_id = p_id and user_id = auth.uid();
  select id, code, owner, meta, v, case when v <> p_v and (v <> p_v + 1 or patch is null) then data else '' end, case when v = p_v + 1 then patch end, created_at, updated_at into l from public.biathlon_leagues where id = p_id;
  return jsonb_build_object('v', l.v, 'code', l.code, 'people', public.bl_people(p_id), 'patch', l.patch, 'data', nullif(l.data, ''));
end $$;

-- a new state; null when somebody else was first
create or replace function public.bl_push(p_id uuid, p_v integer, p_data text, p_patch text, p_meta jsonb) returns integer language plpgsql security definer set search_path = '' as $$
declare n integer;
begin
  perform public.bl_in(p_id); if length(p_data) > 12000000 or length(p_meta::text) > 100000 then raise exception 'This league is too big.'; end if;
  update public.biathlon_leagues set v = v + 1, data = p_data, patch = p_patch, meta = p_meta, updated_at = now() where id = p_id and v = p_v returning v into n; return n;
end $$;

create or replace function public.bl_ready(p_id uuid, p_ready jsonb) returns jsonb language plpgsql security definer set search_path = '' as $$
begin
  perform public.bl_in(p_id); if length(p_ready::text) > 300 then raise exception 'Too long.'; end if;
  update public.biathlon_members set ready = p_ready, seen_at = now() where league_id = p_id and user_id = auth.uid(); return public.bl_people(p_id);
end $$;

-- the last one to leave takes the league with him
create or replace function public.bl_leave(p_id uuid) returns void language plpgsql security definer set search_path = '' as $$
begin
  perform public.bl_in(p_id); delete from public.biathlon_members where league_id = p_id and user_id = auth.uid();
  delete from public.biathlon_leagues l where l.id = p_id and not exists (select 1 from public.biathlon_members m where m.league_id = l.id);
end $$;

do $$ declare f regprocedure; begin
  for f in select p.oid::regprocedure from pg_proc p join pg_namespace n on n.oid = p.pronamespace where n.nspname = 'public' and p.proname like 'bl\_%' loop
    execute format('revoke all on function %s from public, anon', f);
    if f::text not like '%bl_people(%' and f::text not like '%bl_in(%' then execute format('grant execute on function %s to authenticated', f); else execute format('revoke all on function %s from authenticated', f); end if;
  end loop;
end $$;
notify pgrst, 'reload schema';
