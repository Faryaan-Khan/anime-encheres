-- Enchères Animés — other players' profiles.
--
-- Any player can open another player's profile: from a leaderboard, the
-- friends list or the results screen of an online game. It shows what a rival
-- or a friend would see (name, country, picture, trophies per mode, league,
-- statistics, Legend date, best season rank) and how the two are linked
-- (friends, request sent or received). It never shows the private part of a
-- profile: recent games, season history, sign-in, recovery code, name rules.
--
-- From a results screen the profile is asked for by seat (seat_profile), as
-- friend requests are (add_friend_seat, 0019). A seat played by a stand-in
-- gets a profile that looks like any player's, built from the same seed as
-- its friend-request tag, so players are not told they played the computer.
-- The same profile opens from the requests sent (by its tag), and the score
-- shown there is now an overall score like everyone else's.
--
-- Leaderboard rows now carry each player's tag, which opens their profile.
--
-- Safe to run twice.

-- How p_them is linked to p_me: self, friends, sent (p_me asked), incoming
-- (p_them asked) or none.
create or replace function encheres.relation(p_me uuid, p_them uuid)
returns text
language sql
stable
set search_path = ''
as $$
  select case
           when p_me is null or p_them is null then 'none'
           when p_me = p_them then 'self'
           else coalesce((
             select case when f.accepted then 'friends'
                         when f.requester = p_me then 'sent'
                         else 'incoming' end
               from encheres.friends f
              where (f.requester = p_me and f.addressee = p_them)
                 or (f.requester = p_them and f.addressee = p_me)
              limit 1), 'none')
         end;
$$;

-- The part of a profile other players see.
create or replace function encheres.public_profile_json(p encheres.profiles, p_viewer uuid)
returns jsonb
language plpgsql
stable
set search_path = ''
as $$
declare
  v_rank integer;
  v_players integer;
  v_modes jsonb;
  v_peak integer;
  v_best_rank integer;
begin
  select count(*) into v_players from encheres.profiles where season_games > 0;
  if p.season_games > 0 then
    select count(*) + 1 into v_rank
      from encheres.profiles o
     where o.season_games > 0
       and (o.trophies > p.trophies or (o.trophies = p.trophies and o.updated_at < p.updated_at));
  end if;
  select coalesce(jsonb_agg(jsonb_build_object(
           'mode', r.mode, 'trophies', r.trophies, 'best', r.best, 'games', r.games, 'wins', r.wins)
           order by r.trophies desc, r.mode), '[]'::jsonb),
         coalesce(max(r.best), 0)
    into v_modes, v_peak
    from encheres.ratings r
   where r.profile = p.id and encheres.is_mode(r.mode);
  select min(h.rank) into v_best_rank from encheres.season_results h where h.profile = p.id;

  return jsonb_build_object(
    'tag', p.tag,
    'name', p.name,
    'country', p.country,
    'avatar', p.avatar,
    'trophies', p.trophies,
    'best', p.best_trophies,
    'rank', v_rank,
    'players', v_players,
    'modes', v_modes,
    'peak', v_peak,
    'legendAt', p.legend_at,
    'games', p.games,
    'wins', p.wins,
    'losses', p.losses,
    'ties', p.ties,
    'bestStreak', p.best_streak,
    'bestRank', v_best_rank,
    'since', p.created_at,
    'relation', encheres.relation(p_viewer, p.id)
  );
end;
$$;

-- A player's profile by tag. Anyone may look, with or without a profile of
-- their own; null if no player has that tag.
create or replace function public.player_profile(p_token text, p_tag text)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_tag text := upper(btrim(coalesce(p_tag, '')));
  v_hash text;
  v_viewer uuid;
  them encheres.profiles;
begin
  if v_tag !~ '^[A-Z0-9]{4,12}$' then
    raise exception 'INVALID_INPUT';
  end if;
  if p_token is not null and char_length(p_token) between 16 and 128 then
    v_hash := encheres.token_hash(p_token);
    v_viewer := encheres.profile_id_of(v_hash);
  end if;
  perform encheres.hit('profile:' || coalesce(v_hash, 'anon'), 600, interval '1 hour');
  select * into them from encheres.profiles where tag = v_tag;
  if not found then
    -- A stand-in the viewer sent a request to (it is in their requests sent).
    return (select encheres.ghost_profile_json(g.room_code || ':' || g.seat, g.name, coalesce(g.mode, 'mix'),
                                                g.trophies, g.created_at, 'sent')
              from encheres.ghost_requests g
             where g.requester = v_viewer and g.tag = v_tag
             order by g.created_at desc
             limit 1);
  end if;
  return encheres.public_profile_json(them, v_viewer);
end;
$$;

-- Requests to stand-ins remember the mode of the game they came from.
alter table encheres.ghost_requests add column if not exists mode text;
create or replace function encheres.ghost_request_mode()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if new.mode is null then
    select coalesce(r.mode, 'mix') into new.mode from encheres.rooms r where r.code = new.room_code;
  end if;
  return new;
end;
$$;
drop trigger if exists ghost_requests_mode on encheres.ghost_requests;
create trigger ghost_requests_mode before insert on encheres.ghost_requests
  for each row execute function encheres.ghost_request_mode();
update encheres.ghost_requests g
   set mode = coalesce((select r.mode from encheres.rooms r where r.code = g.room_code), 'mix')
 where g.mode is null;

-- A stand-in's overall score, from its trophies in the mode it played, as a
-- player who has played only that mode would have.
create or replace function encheres.ghost_overall(p_trophies integer, p_mode text)
returns integer
language sql
stable
set search_path = ''
as $$
  select round(coalesce(p_trophies, 0) * encheres.mode_weight(coalesce(p_mode, 'mix'))::numeric
               / encheres.total_weight())::integer;
$$;

-- A stand-in's profile, shaped like public_profile_json. Everything follows
-- from the seed of its friend-request tag (room code and seat), so it is the
-- same each time it is opened. It has no world rank: it is on no leaderboard.
create or replace function encheres.ghost_profile_json(
  p_seed text, p_name text, p_mode text, p_trophies integer, p_base timestamptz, p_relation text)
returns jsonb
language plpgsql
stable
set search_path = ''
as $$
declare
  v_bytes bytea := decode(md5(p_seed), 'hex');
  v_overall integer := encheres.ghost_overall(p_trophies, p_mode);
  v_games integer := 12 + (get_byte(v_bytes, 8) * 3 + get_byte(v_bytes, 9)) % 240;
  v_ties integer := get_byte(v_bytes, 10) % 4;
  v_wins integer;
  v_best integer := p_trophies + get_byte(v_bytes, 13) % 60;
begin
  v_wins := round((v_games - v_ties) * (0.40 + (get_byte(v_bytes, 11) % 21) / 100.0))::integer;
  return jsonb_build_object(
    'tag', encheres.ghost_tag(p_seed),
    'name', p_name,
    'country', null,
    'avatar', '',
    'trophies', v_overall,
    'best', v_overall + get_byte(v_bytes, 12) % 25,
    'rank', null,
    'players', (select count(*) from encheres.profiles where season_games > 0),
    'modes', jsonb_build_array(jsonb_build_object(
               'mode', p_mode, 'trophies', p_trophies, 'best', v_best, 'games', v_games, 'wins', v_wins)),
    'peak', v_best,
    'legendAt', null,
    'games', v_games,
    'wins', v_wins,
    'losses', v_games - v_wins - v_ties,
    'ties', v_ties,
    'bestStreak', 2 + get_byte(v_bytes, 14) % 6,
    'bestRank', null,
    'since', date_trunc('day', coalesce(p_base, now())) - make_interval(days => 20 + get_byte(v_bytes, 15) % 200),
    'relation', p_relation
  );
end;
$$;

-- The profile of the player in a seat of a room the caller played in (and, in
-- 2v2, a member of that side). A stand-in gets a profile like a player's.
create or replace function public.seat_profile(p_code text, p_token text, p_seat smallint, p_member smallint default 0)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  r encheres.rooms;
  v_code text := upper(btrim(coalesce(p_code, '')));
  v_hash text;
  v_viewer uuid;
  v_target text;
  v_name text;
  v_mode text;
  v_trophies integer;
  them encheres.profiles;
begin
  if p_token is null or char_length(p_token) < 16 or char_length(p_token) > 128
     or p_seat is null or p_seat not in (0, 1, 2) or coalesce(p_member, 0) not between 0 and 3 then
    raise exception 'INVALID_INPUT';
  end if;
  select * into r from encheres.rooms where code = v_code;
  if not found then
    raise exception 'ROOM_NOT_FOUND';
  end if;
  if encheres.seat_of(v_code, p_token) is null then
    raise exception 'NOT_IN_ROOM';
  end if;
  v_hash := encheres.token_hash(p_token);
  v_viewer := encheres.profile_id_of(v_hash);
  perform encheres.hit('profile:' || v_hash, 600, interval '1 hour');

  if coalesce(p_member, 0) = 0 then
    select token_hash, name into v_target, v_name from encheres.room_players where room_code = v_code and seat = p_seat;
  else
    select token_hash, name into v_target, v_name from encheres.room_members
     where room_code = v_code and seat = p_seat and member = p_member;
  end if;
  if v_target is null then
    raise exception 'INVALID_INPUT';
  end if;

  if (p_seat = r.bot_seat)
     or (p_seat = any(coalesce(r.bot_seats, '{}')) and not (p_seat = any(coalesce(r.left_seats, '{}')))) then
    v_mode := coalesce(r.mode, 'mix');
    select g.trophies into v_trophies from encheres.ghost_requests g
     where g.requester = v_viewer and g.room_code = v_code and g.seat = p_seat;
    return encheres.ghost_profile_json(
      v_code || ':' || p_seat, v_name, v_mode,
      coalesce(v_trophies, greatest(0, encheres.mode_trophies(v_viewer, v_mode)
                                       + (get_byte(decode(md5(v_code || ':' || p_seat), 'hex'), 7) % 80) - 40)),
      r.created_at, case when v_trophies is null then 'none' else 'sent' end);
  end if;

  select * into them from encheres.profiles p where p.id = encheres.profile_id_of(v_target);
  if not found then
    -- A player who has never played ranked has no profile yet: just the name.
    return jsonb_build_object(
      'tag', null, 'name', v_name, 'country', null, 'avatar', '', 'trophies', 0, 'best', 0,
      'rank', null, 'players', (select count(*) from encheres.profiles where season_games > 0),
      'modes', '[]'::jsonb, 'peak', 0, 'legendAt', null, 'games', 0, 'wins', 0, 'losses', 0,
      'ties', 0, 'bestStreak', 0, 'bestRank', null, 'since', null,
      'relation', case when v_target = v_hash then 'self' else 'none' end);
  end if;
  return encheres.public_profile_json(them, v_viewer);
end;
$$;

-- As in 0019, with a stand-in's score in the requests sent given as an overall
-- score, like everyone else's (it was its trophies in one mode).
create or replace function encheres.friends_json(p_me uuid)
returns jsonb language sql stable set search_path = '' as $$
  select jsonb_build_object(
    'tag', (select tag from encheres.profiles where id = p_me),
    'friends', coalesce((
      select jsonb_agg(encheres.person_json(p) order by p.trophies desc, p.name)
        from encheres.friends f
        join encheres.profiles p
          on p.id = case when f.requester = p_me then f.addressee else f.requester end
       where f.accepted and (f.requester = p_me or f.addressee = p_me)), '[]'::jsonb),
    'incoming', coalesce((
      select jsonb_agg(encheres.person_json(p) order by f.created_at)
        from encheres.friends f
        join encheres.profiles p on p.id = f.requester
       where not f.accepted and f.addressee = p_me), '[]'::jsonb),
    'outgoing', coalesce((
      select jsonb_agg(x.person order by x.at)
        from (
          select encheres.person_json(p) as person, f.created_at as at
            from encheres.friends f
            join encheres.profiles p on p.id = f.addressee
           where not f.accepted and f.requester = p_me
          union all
          -- Requests to players who were stand-ins: they wait like any other.
          select jsonb_build_object('id', g.id, 'name', g.name, 'avatar', '', 'country', null,
                                    'trophies', encheres.ghost_overall(g.trophies, g.mode), 'tag', g.tag), g.created_at
            from encheres.ghost_requests g
           where g.requester = p_me
        ) as x), '[]'::jsonb),
    'invites', coalesce((
      select jsonb_agg(jsonb_build_object('code', i.room_code, 'from', p.name, 'avatar', p.avatar)
                       order by i.created_at desc)
        from encheres.invites i
        join encheres.rooms r on r.code = i.room_code
        join encheres.profiles p on p.id = i.from_profile
       where i.to_profile = p_me
         and r.status = 'lobby' and not r.matched
         and i.created_at > now() - interval '30 minutes'
         and (select count(*) from encheres.room_players q where q.room_code = r.code) < 2), '[]'::jsonb)
  );
$$;

-- As in 0011, with each row's tag (it opens the player's profile).
create or replace function public.leaderboard(
  p_token text,
  p_scope text default 'overall',
  p_country text default null,
  p_friends boolean default false
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_scope text := lower(btrim(coalesce(p_scope, 'overall')));
  v_country text := nullif(upper(btrim(coalesce(p_country, ''))), '');
  v_me uuid;
  v_rows jsonb;
  v_total integer;
  v_mine jsonb;
  v_around jsonb;
begin
  if v_scope = 'all' then
    v_scope := 'overall';
  end if;
  if (v_scope not in ('overall', 'week') and not encheres.is_mode(v_scope))
     or (v_country is not null and v_country !~ '^[A-Z]{2}$')
  then
    raise exception 'INVALID_INPUT';
  end if;
  if p_token is not null and char_length(p_token) between 16 and 128 then
    v_me := encheres.profile_id_of(encheres.token_hash(p_token));
  end if;
  -- The weekly table was replaced by the friends table; old clients get an empty one.
  if v_scope = 'week' then
    return jsonb_build_object('rows', '[]'::jsonb, 'total', 0, 'me', null);
  end if;
  perform encheres.roll_season();

  with entries as (
    select p.id, p.tag, p.name, p.country, p.avatar, p.updated_at,
           case when v_scope = 'overall' then p.trophies else r.trophies end as value
      from encheres.profiles p
      left join encheres.ratings r on r.profile = p.id and r.mode = v_scope
     where case when v_scope = 'overall' then p.season_games > 0 else coalesce(r.season_games, 0) > 0 end
       and (v_country is null or p.country = v_country)
       and (not coalesce(p_friends, false) or p.id = v_me or encheres.are_friends(v_me, p.id))
  ),
  ranked as (
    select e.*, row_number() over (order by e.value desc, e.updated_at) as rank from entries e
  )
  select coalesce(jsonb_agg(jsonb_build_object(
           'rank', rank, 'tag', tag, 'name', name, 'country', country, 'avatar', avatar, 'value', value,
           'you', id = v_me) order by rank) filter (where rank <= encheres.leaderboard_size()), '[]'::jsonb),
         count(*),
         (jsonb_agg(jsonb_build_object('rank', rank, 'value', value)) filter (where id = v_me)) -> 0
    into v_rows, v_total, v_mine
    from ranked;

  -- Further down than the table goes: the player, with the one above and the
  -- one below.
  if (v_mine ->> 'rank')::integer > encheres.leaderboard_size() then
    with entries as (
      select p.id, p.tag, p.name, p.country, p.avatar, p.updated_at,
             case when v_scope = 'overall' then p.trophies else r.trophies end as value
        from encheres.profiles p
        left join encheres.ratings r on r.profile = p.id and r.mode = v_scope
       where case when v_scope = 'overall' then p.season_games > 0 else coalesce(r.season_games, 0) > 0 end
         and (v_country is null or p.country = v_country)
         and (not coalesce(p_friends, false) or p.id = v_me or encheres.are_friends(v_me, p.id))
    ),
    ranked as (
      select e.*, row_number() over (order by e.value desc, e.updated_at) as rank from entries e
    )
    select coalesce(jsonb_agg(jsonb_build_object(
             'rank', rank, 'tag', tag, 'name', name, 'country', country, 'avatar', avatar, 'value', value,
             'you', id = v_me) order by rank), '[]'::jsonb)
      into v_around
      from ranked
     where rank between (v_mine ->> 'rank')::integer - 1 and (v_mine ->> 'rank')::integer + 1;
  end if;

  return jsonb_build_object('rows', v_rows, 'total', v_total, 'me', v_mine,
                            'around', coalesce(v_around, '[]'::jsonb));
end;
$$;

revoke all on function encheres.relation(uuid, uuid) from public;
revoke all on function encheres.public_profile_json(encheres.profiles, uuid) from public;
revoke all on function encheres.ghost_overall(integer, text) from public;
revoke all on function encheres.ghost_profile_json(text, text, text, integer, timestamptz, text) from public;
revoke all on function public.player_profile(text, text) from public;
revoke all on function public.seat_profile(text, text, smallint, smallint) from public;
grant execute on function public.player_profile(text, text) to anon, authenticated;
grant execute on function public.seat_profile(text, text, smallint, smallint) to anon, authenticated;
