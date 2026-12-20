-- MINDX production foundation. Run once in Supabase SQL Editor.
create extension if not exists pgcrypto;

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  username text unique not null,
  avatar_url text,
  preferred_language text not null default 'en',
  created_at timestamptz not null default now()
);
create table if not exists public.game_sessions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  game_id text not null check (game_id in ('detective','escape','quiz','survival')),
  status text not null default 'completed' check (status in ('active','completed','abandoned')),
  score integer not null default 0 check (score >= 0),
  created_at timestamptz not null default now(),
  completed_at timestamptz
);
create table if not exists public.user_stats (
  user_id uuid primary key references auth.users(id) on delete cascade,
  xp integer not null default 0 check (xp >= 0),
  games_played integer not null default 0 check (games_played >= 0),
  updated_at timestamptz not null default now()
);
create table if not exists public.subscriptions (
  user_id uuid primary key references auth.users(id) on delete cascade,
  plan text not null default 'free' check (plan in ('free','premium')),
  status text not null default 'inactive',
  provider text,
  provider_reference text,
  current_period_end timestamptz,
  updated_at timestamptz not null default now()
);

alter table public.profiles enable row level security;
alter table public.game_sessions enable row level security;
alter table public.user_stats enable row level security;
alter table public.subscriptions enable row level security;
drop policy if exists "profiles read own" on public.profiles;
drop policy if exists "profiles update own" on public.profiles;
drop policy if exists "profiles insert own" on public.profiles;
drop policy if exists "sessions read own" on public.game_sessions;
drop policy if exists "sessions insert own" on public.game_sessions;
drop policy if exists "sessions update own" on public.game_sessions;
drop policy if exists "stats read own" on public.user_stats;
drop policy if exists "subscriptions read own" on public.subscriptions;
create policy "profiles read own" on public.profiles for select using (auth.uid() = id);
create policy "profiles update own" on public.profiles for update using (auth.uid() = id) with check (auth.uid() = id);
create policy "profiles insert own" on public.profiles for insert with check (auth.uid() = id);
create policy "sessions read own" on public.game_sessions for select using (auth.uid() = user_id);
create policy "sessions insert own" on public.game_sessions for insert with check (auth.uid() = user_id and status = 'active' and score = 0);
create policy "stats read own" on public.user_stats for select using (auth.uid() = user_id);
create policy "subscriptions read own" on public.subscriptions for select using (auth.uid() = user_id);

-- Create a safe default display name for new accounts.
create or replace function public.handle_new_mindx_user()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  insert into public.profiles(id, username)
  values (new.id, coalesce(nullif(new.raw_user_meta_data->>'username',''), split_part(coalesce(new.email,'player'), '@', 1) || '_' || substr(new.id::text, 1, 5)))
  on conflict (id) do nothing;
  insert into public.user_stats(user_id) values (new.id) on conflict (user_id) do nothing;
  return new;
end;
$$;
drop trigger if exists on_auth_user_created_mindx on auth.users;
create trigger on_auth_user_created_mindx after insert on auth.users
for each row execute procedure public.handle_new_mindx_user();

-- XP is awarded once per server-created session; clients cannot choose the reward.
create or replace function public.complete_game_session(p_session_id uuid)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare uid uuid := auth.uid(); session_row public.game_sessions%rowtype; expected integer;
begin
  if uid is null then raise exception 'Authentication required'; end if;
  select * into session_row from public.game_sessions where id = p_session_id and user_id = uid for update;
  if not found then raise exception 'Session not found'; end if;
  if session_row.status <> 'active' then raise exception 'Session already completed'; end if;
  if session_row.created_at > now() - interval '30 seconds' then raise exception 'Session duration too short'; end if;
  expected := case session_row.game_id when 'detective' then 250 when 'escape' then 180 when 'quiz' then 150 when 'survival' then 220 else null end;
  if expected is null then raise exception 'Invalid game'; end if;
  update public.game_sessions set status = 'completed', score = expected, completed_at = now() where id = p_session_id;
  insert into public.user_stats(user_id, xp, games_played, updated_at)
  values (uid, expected, 1, now())
  on conflict (user_id) do update set xp = public.user_stats.xp + expected, games_played = public.user_stats.games_played + 1, updated_at = now();
  return (select jsonb_build_object('xp', xp, 'games_played', games_played) from public.user_stats where user_id = uid);
end;
$$;
revoke all on function public.complete_game_session(uuid) from public;
grant execute on function public.complete_game_session(uuid) to authenticated;

-- Only public, non-sensitive leaderboard fields are exposed through this function.
create or replace function public.get_public_leaderboard()
returns table(username text, xp integer, games_played integer)
language sql stable security definer set search_path = '' as $$
  select p.username, s.xp, s.games_played
  from public.user_stats s join public.profiles p on p.id = s.user_id
  order by s.xp desc, s.games_played desc, p.username asc
  limit 100;
$$;
revoke all on function public.get_public_leaderboard() from public;
grant execute on function public.get_public_leaderboard() to anon, authenticated;

-- Service role only: Stripe webhook updates this table. Never expose service role keys to browsers.
