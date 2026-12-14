-- 0021: wrong room codes are limited, and the deck is shuffled with a secure generator.
--
-- Private rooms are joined by a 5-character code. Without a limit, a script could
-- try codes until it landed in a stranger's lobby, and flood the project with calls.
-- Each internet address may now try 30 wrong codes in 10 minutes. Joining with a
-- right code is never counted, so many players on one address are not affected.
--
-- A raised error undoes the call's writes, counter included (docs/HANDOFF.md,
-- "An error undoes the rate-limit counter"). So join_room now *returns* its refusals
-- as {"error": "ROOM_NOT_FOUND"} (or GAME_ALREADY_STARTED, ROOM_FULL) instead of
-- raising them. The app understands both forms; ship it before running this file.
--
-- The deck order and the first drawer now come from gen_random_uuid() (a
-- cryptographic generator) instead of random().
--
-- Safe to run twice.

-- A uniform number in [0, 1) from 48 bits of gen_random_uuid().
create or replace function encheres.secure_random()
returns double precision
language sql
volatile
set search_path = ''
as $$
  select ('x' || lpad(substr(replace(gen_random_uuid()::text, '-', ''), 1, 12), 16, '0'))::bit(64)::bigint
         / 281474976710656::double precision;
$$;

-- True when the key already used up its allowance in the current window
-- (the same windows as encheres.hit). Reads only.
create or replace function encheres.over_limit(p_key text, p_max integer, p_window interval)
returns boolean
language sql
stable
set search_path = ''
as $$
  select p_key is not null and coalesce((
    select l.count from encheres.rate_limits l
     where l.key = p_key
       and l.bucket = to_timestamp(floor(extract(epoch from now()) / extract(epoch from p_window))
                                   * extract(epoch from p_window))
  ), 0) >= p_max;
$$;

create or replace function encheres.begin_game(p_code text)
returns void
language plpgsql
set search_path = ''
as $$
declare
  r encheres.rooms;
  v_deck text[];
  v_drawer smallint;
begin
  select * into r from encheres.rooms where code = p_code;

  -- Shuffle on the server so no client ever knows the order of the deck.
  -- Every card of the pool: the whole universe, or every universe when mixed.
  select array_agg(x order by encheres.secure_random()) into v_deck from unnest(r.pool) as x;
  v_drawer := floor(encheres.secure_random() * encheres.side_count(r.format))::smallint;

  update encheres.room_players
     set budget = r.budget, team = '{}', passes = 0, strikes = 0
   where room_code = p_code;

  update encheres.rooms
     set status = 'playing',
         phase = 'draw',
         round = 1,
         deck = v_deck,
         scale = encheres.scale_of(r.pool),
         drawer = v_drawer,
         turn = v_drawer,
         card = null,
         high_bid = 0,
         high_bidder = null,
         passed = array_fill(false, array[encheres.side_count(r.format)]),
         history = '[]'::jsonb,
         forfeit = null,
         version = version + 1,
         updated_at = now()
   where code = p_code;
end;
$$;

create or replace function public.join_room(p_code text, p_token text, p_name text)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  r encheres.rooms;
  v_code text := upper(btrim(coalesce(p_code, '')));
  v_seat smallint;
  v_slot record;
  v_name text;
  v_key text;
begin
  if p_token is null or char_length(p_token) < 16 or char_length(p_token) > 128 then
    raise exception 'INVALID_INPUT';
  end if;

  -- Wrong codes are counted per address (per device when the address is unknown).
  v_key := 'badcode:' || coalesce(encheres.client_key(), 'device:' || encheres.token_hash(p_token));
  if encheres.over_limit(v_key, 30, interval '10 minutes') then
    raise exception 'RATE_LIMITED';
  end if;

  select * into r from encheres.rooms where code = v_code for update;
  if not found then
    perform encheres.hit(v_key, 1000000, interval '10 minutes');
    return jsonb_build_object('error', 'ROOM_NOT_FOUND');
  end if;

  -- Coming back to a room you already sit in is always allowed.
  v_seat := encheres.seat_of(v_code, p_token);
  if v_seat is not null then
    return encheres.room_view(v_code, v_seat)
           || jsonb_build_object('youMember', encheres.member_of(v_code, p_token));
  end if;

  -- Matched rooms are filled by find_match only, never by code.
  if r.matched then
    perform encheres.hit(v_key, 1000000, interval '10 minutes');
    return jsonb_build_object('error', 'ROOM_NOT_FOUND');
  end if;
  if r.status <> 'lobby' then
    return jsonb_build_object('error', 'GAME_ALREADY_STARTED');
  end if;

  select s.seat, s.member into v_slot
    from encheres.free_slots(v_code) as s
   order by s.member, s.seat
   limit 1;
  if not found then
    return jsonb_build_object('error', 'ROOM_FULL');
  end if;

  v_name := encheres.clean_name(p_name);
  perform encheres.take_slot(v_code, v_slot.seat, v_slot.member, encheres.token_hash(p_token), v_name);

  update encheres.rooms
     set version = version + 1, updated_at = now()
   where code = v_code;

  return encheres.room_view(v_code, v_slot.seat::smallint)
         || jsonb_build_object('youMember', v_slot.member);
end;
$$;

revoke all on all functions in schema encheres from public;
revoke all on function public.join_room(text, text, text) from public;
grant execute on function public.join_room(text, text, text) to anon, authenticated;

notify pgrst, 'reload schema';
