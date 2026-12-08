-- ============================================================
-- Migration: one row per player PER CONTROL, and a hand-wheels board
-- Run this once in the Supabase SQL editor. Safe to re-run.
--
-- Until now the board showed each player once, their best score whatever they
-- played it on, so a hand-wheel time and a mouse time fought over the same
-- slot -- and since a mouse is quicker, the wheel time simply vanished. They
-- are not comparable runs. From here each player gets a row on every control
-- they have played with, and the control filter can ask for 'wheels' to mean
-- both hand-wheel controls at once, which is what the Rexy Racer League board
-- opens on.
--
-- This file SUPERSEDES migration-keyboard.sql: it contains that migration's
-- work too (the keyboard control), so running this one is enough whether or
-- not the keyboard one has already gone in. No existing row is touched -- the
-- same scores are read a different way.
-- ============================================================

-- ---------- 1. the table's check constraint (from migration-keyboard.sql) ----------
-- The constraint is named scores_control_check when the table came from
-- schema.sql and scores_control_chk when it came from migration-control.sql,
-- so drop either and settle on the one name from here on.
alter table public.scores drop constraint if exists scores_control_check;
alter table public.scores drop constraint if exists scores_control_chk;
alter table public.scores add constraint scores_control_chk
  check (control in ('rexy_wheels','hammerhead_wheels','mouse','touchpad',
                     'gamepad','touchscreen','keyboard'));

-- A player's board identity is their account plus the name the run was posted
-- under, so one account at a stand can put several people on the board. This
-- is the index the new per-control grouping reads.
create index if not exists scores_board_group_idx
  on public.scores (game_id, control, user_id, player_name, score desc);


-- ---------- 2. get_leaderboard(): best score per player per control ----------
-- p_control is now 'all', 'wheels' (either hand-wheel control), or one control
-- key. NOTE: 'wheels' here groups two CONTROLS. It is not the same thing as
-- the scores.board column's 'wheels', which is about a run having been
-- verified as genuinely hand-wheel driven -- that is still unused.
--
-- The returned columns are unchanged, so nothing that reads this breaks. What
-- changes is how many rows come back: a player who has played on three
-- controls now has three rows in the 'all' view, one per control, each tagged.
-- Ask for a single control and it is one row per player again.
drop function if exists public.get_leaderboard(text,text,text,int);
create function public.get_leaderboard(
  p_game_id text,
  p_control text default 'all',   -- 'all' | 'wheels' | a control key
  p_period  text default 'all',   -- 'all' | 'week' | 'day'
  p_limit   int  default 50
) returns table(
  rank        bigint,
  display_name text,
  score       integer,
  control     text,
  user_id     uuid,
  created_at  timestamptz
)
language sql
stable
security definer
set search_path = public
as $$
  with filtered as (
    select s.user_id,
           coalesce(nullif(btrim(s.player_name), ''), p.display_name) as display_name,
           s.score, s.control, s.created_at
    from scores s
    join profiles p on p.id = s.user_id
    where s.game_id = p_game_id
      and (p_control = 'all'
        or (p_control = 'wheels'
            and s.control in ('rexy_wheels','hammerhead_wheels'))
        or s.control = p_control)
      and (p_period = 'all'
        or (p_period = 'week' and s.created_at > now() - interval '7 days')
        or (p_period = 'day'  and s.created_at > now() - interval '1 day'))
  ),
  best as (
    -- one row per player per control: the control is part of the key now
    select distinct on (user_id, display_name, control)
           user_id, display_name, score, control, created_at
    from filtered
    order by user_id, display_name, control, score desc, created_at asc
  )
  select row_number() over (order by score desc, created_at asc) as rank,
         display_name, score, control, user_id, created_at
  from best
  order by score desc, created_at asc
  limit greatest(1, least(p_limit, 200));
$$;

grant execute on function public.get_leaderboard(text,text,text,int)
  to anon, authenticated;


-- ---------- 3. submit_score(): the rank the player will actually see ----------
-- The old version counted every raw run in the game with a higher score. That
-- counted other people's also-rans, the player's own earlier attempts, and
-- runs set on a completely different control, so the number it handed back
-- matched no board anybody could look at. A player who had just gone top could
-- be told they were ninth.
--
-- Now it answers "where do you stand on the board you are looking at". The new
-- p_board argument names that board -- 'all', 'wheels', or a control key --
-- and defaults to the control the run was set on. A game whose board opens on
-- the hand-wheels filter passes 'wheels' and gets the rank that board shows.
-- The ranking mirrors get_leaderboard row for row, ties included.
--
-- Two more fields come back: 'best', the score of the row the player now
-- holds, and 'improved', whether this run was the one that set it. A run
-- slower than (or equal to) their own best leaves the rank where it was.
--
-- The old 7-argument version is dropped rather than left alongside, or calls
-- passing the original seven would be ambiguous. Existing callers are
-- unaffected: PostgREST matches on the argument names they send, and p_board
-- simply defaults.
drop function if exists public.submit_score(text,text,integer,text,jsonb,jsonb,text);
create function public.submit_score(
  p_game_id text,
  p_control text,
  p_score   integer,
  p_seed    text  default null,
  p_trace   jsonb default null,
  p_meta    jsonb default null,
  p_player_name text default null,
  p_board   text  default null      -- which board to rank against; null = p_control
) returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid    uuid := auth.uid();
  v_own    text;
  v_name   text;
  v_shown  text;
  v_board  text;
  v_recent int;
  v_prev   int;
  v_best   int;
  v_rank   int;
  v_id     bigint;
begin
  if v_uid is null then
    raise exception 'not authenticated';
  end if;
  if p_control not in ('rexy_wheels','hammerhead_wheels','mouse','touchpad',
                       'gamepad','touchscreen','keyboard') then
    raise exception 'invalid control %', p_control;
  end if;
  if p_score is null or p_score < 0 or p_score >= 100000000 then
    raise exception 'score out of range';
  end if;
  select display_name into v_own from profiles where id = v_uid;
  if v_own is null then
    raise exception 'no profile: set a display name first';
  end if;

  -- which board to rank against. Anything unrecognised falls back to the
  -- control itself rather than erroring: a bad filter should not cost a player
  -- their run.
  v_board := coalesce(p_board, p_control);
  if v_board not in ('all','wheels','rexy_wheels','hammerhead_wheels','mouse',
                     'touchpad','gamepad','touchscreen','keyboard') then
    v_board := p_control;
  end if;

  -- whoever was at the controls; the account holder's own runs stay null
  v_name := nullif(btrim(regexp_replace(coalesce(p_player_name, ''), '[[:cntrl:]]', '', 'g')), '');
  if v_name is not null then
    if char_length(v_name) < 2 or char_length(v_name) > 24 then
      raise exception 'player name must be 2 to 24 characters';
    end if;
    if lower(v_name) = lower(v_own) then
      v_name := null;
    end if;
  end if;
  v_shown := coalesce(v_name, v_own);   -- the name this run sits under on the board

  -- basic anti-abuse: cap submissions per user per minute
  select count(*) into v_recent
    from scores
    where user_id = v_uid and created_at > now() - interval '1 minute';
  if v_recent >= 30 then
    raise exception 'rate limited: too many submissions';
  end if;

  -- what they already held on this control, read BEFORE the insert so that
  -- posting a time identical to their own best counts as no improvement
  select max(s.score) into v_prev
    from scores s
    where s.game_id = p_game_id
      and s.control = p_control
      and s.user_id = v_uid
      and coalesce(nullif(btrim(s.player_name), ''), v_own) = v_shown;

  insert into scores(game_id, board, control, user_id, score, seed, input_trace, meta,
                     verified, device_class, player_name)
    values (p_game_id, 'open', p_control, v_uid, p_score, p_seed, p_trace, p_meta,
            false, 'self-reported', v_name)
    returning id into v_id;

  -- The row this player now holds, and how many rows sit above it. held is
  -- get_leaderboard's own shape -- one row per player per control, best run
  -- first, ties broken by who got there first -- so the number returned here
  -- is the number the player will read off the board, including when two
  -- people are dead level on the same time.
  with filtered as (
    select s.user_id,
           coalesce(nullif(btrim(s.player_name), ''), pr.display_name) as nm,
           s.score, s.control, s.created_at
    from scores s
    join profiles pr on pr.id = s.user_id
    where s.game_id = p_game_id
      and (v_board = 'all'
        or (v_board = 'wheels'
            and s.control in ('rexy_wheels','hammerhead_wheels'))
        or s.control = v_board)
  ),
  held as (
    select distinct on (user_id, nm, control)
           user_id, nm, control, score, created_at
    from filtered
    order by user_id, nm, control, score desc, created_at asc
  ),
  mine as (
    select score, created_at from held
    where user_id = v_uid and nm = v_shown and control = p_control
  )
  select m.score,
         (select count(*) + 1 from held h
            where h.score > m.score
               or (h.score = m.score and h.created_at < m.created_at))
    into v_best, v_rank
    from mine m;

  return jsonb_build_object('id', v_id, 'rank', v_rank, 'control', p_control,
                            'name', v_shown, 'board', v_board, 'best', v_best,
                            'improved', v_prev is null or p_score > v_prev);
end;
$$;

grant execute on function public.submit_score(text,text,integer,text,jsonb,jsonb,text,text)
  to authenticated;

-- ============================================================
-- Done. Each player now holds a row per control, 'wheels' asks for both
-- hand-wheel controls at once, and a posted run comes back with the rank,
-- best and improved flag for the board it will be read off.
--
-- In the client: lib/rexy-leaderboard.js gains the keyboard control, the
-- 'wheels' group and the CONTROL_FILTERS list; games.json gives a game its
-- board.control; and the arcade's filter opens on it.
-- ============================================================
