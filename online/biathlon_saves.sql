-- Biathlon Manager: saved games in each player's own account.
-- Run once in Supabase (the same project as the basketball game) → SQL Editor. Everybody sees and changes only his own rows;
-- the basketball game's table cloud_saves is not touched.
create table if not exists public.biathlon_saves (
  user_id    uuid        not null default auth.uid() references auth.users (id) on delete cascade,
  id         text        not null,
  meta       jsonb       not null default '{}'::jsonb,
  data       text        not null,
  updated_at timestamptz not null default now(),
  primary key (user_id, id)
);
alter table public.biathlon_saves enable row level security;
drop policy if exists "own games" on public.biathlon_saves;
create policy "own games" on public.biathlon_saves for all to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());
grant select, insert, update, delete on public.biathlon_saves to authenticated;
notify pgrst, 'reload schema';
