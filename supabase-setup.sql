-- Heights Arcade scoreboard. Paste all of this into Supabase > SQL Editor and press Run (once).
create extension if not exists pgcrypto;

create table public.players(
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(name) between 2 and 16),
  secret uuid not null default gen_random_uuid(),
  created_at timestamptz not null default now());
create unique index players_name_lower on public.players (lower(name));

create table public.scores(
  id bigint generated always as identity primary key,
  player_id uuid not null references public.players(id) on delete cascade,
  game text not null check (game ~ '^[a-z0-9-]{1,32}$'),
  score integer not null check (score between 0 and 10000000),
  created_at timestamptz not null default now());
create index scores_game_score on public.scores (game, score desc);

alter table public.players enable row level security;
alter table public.scores enable row level security;
create policy "anyone reads players" on public.players for select using (true);
create policy "anyone reads scores" on public.scores for select using (true);
revoke all on public.players from anon, authenticated;
revoke all on public.scores from anon, authenticated;
grant select (id, name, created_at) on public.players to anon, authenticated;
grant select on public.scores to anon, authenticated;

-- All writes go through these functions, so nobody can change someone else's name or scores.
create function public.register_player(p_name text) returns table(id uuid, secret uuid)
language plpgsql security definer set search_path = public as $$
begin
  return query insert into players(name) values (btrim(p_name)) returning players.id, players.secret;
end $$;

create function public.rename_player(p_id uuid, p_secret uuid, p_name text) returns void
language plpgsql security definer set search_path = public as $$
begin
  update players set name = btrim(p_name) where id = p_id and secret = p_secret;
  if not found then raise exception 'not allowed'; end if;
end $$;

create function public.submit_score(p_id uuid, p_secret uuid, p_game text, p_score integer) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not exists (select 1 from players where id = p_id and secret = p_secret) then raise exception 'not allowed'; end if;
  if p_game = 'bowling' and p_score > 300 then raise exception 'impossible score'; end if;
  insert into scores(player_id, game, score) values (p_id, p_game, p_score);
end $$;

revoke all on function public.register_player(text), public.rename_player(uuid, uuid, text), public.submit_score(uuid, uuid, text, integer) from public;
grant execute on function public.register_player(text), public.rename_player(uuid, uuid, text), public.submit_score(uuid, uuid, text, integer) to anon, authenticated;

-- Each player's best score per game: all time, and this month.
create view public.leaderboard as
  select distinct on (s.game, s.player_id) s.game, s.player_id, p.name, s.score, s.created_at
  from scores s join players p on p.id = s.player_id
  order by s.game, s.player_id, s.score desc, s.created_at;
create view public.leaderboard_month as
  select distinct on (s.game, s.player_id) s.game, s.player_id, p.name, s.score, s.created_at
  from scores s join players p on p.id = s.player_id
  where s.created_at >= date_trunc('month', now() at time zone 'America/Chicago') at time zone 'America/Chicago'
  order by s.game, s.player_id, s.score desc, s.created_at;
grant select on public.leaderboard, public.leaderboard_month to anon, authenticated;
