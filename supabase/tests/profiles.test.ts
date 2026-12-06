/** Other players' profiles: by tag (leaderboards, friends) and by seat (results screen). */
import type { PGlite } from '@electric-sql/pglite';
import { beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { poolFor } from '../../src/data/characters';
import type { GameView } from '../../src/game/types';
import { createTestDb, type TestDb } from './helpers';

const ANA = 'ana-token-0123456789abcdef';
const BEN = 'ben-token-0123456789abcdef';
const CAM = 'cam-token-0123456789abcdef';
const pool = poolFor('one-piece');

let db: PGlite;
let rpc: TestDb['rpc'];
let rpcError: TestDb['rpcError'];

interface PublicProfile {
  tag: string | null;
  name: string;
  trophies: number;
  games: number;
  wins: number;
  losses: number;
  ties: number;
  modes: Array<{ mode: string; trophies: number }>;
  relation: string;
  [key: string]: unknown;
}

const finished = (code: string) =>
  db.query(`update encheres.rooms set status = 'finished', phase = 'finished', settled = true where code = $1`, [code]);
const profile = (who: string) => rpc<{ tag: string; name: string }>('get_profile', [who]);

beforeAll(async () => {
  ({ db, rpc, rpcError } = await createTestDb());
});

beforeEach(async () => {
  await db.exec(`
    delete from encheres.rooms; delete from encheres.friends; delete from encheres.ghost_requests;
    delete from encheres.devices; delete from encheres.profiles; delete from encheres.rate_limits;
    update encheres.config set value = 'true' where key = 'opponent_enabled';
    update encheres.config set value = '[12, 18]' where key = 'opponent_after_seconds';`);
});

describe('player profiles', () => {
  it('by tag show the public part only, and how the viewer is linked', async () => {
    const ben = await profile(BEN);
    await profile(ANA);
    const seen = await rpc<PublicProfile>('player_profile', [ANA, ben.tag.toLowerCase()]);
    expect(seen.name).toBe(ben.name);
    expect(seen.tag).toBe(ben.tag);
    expect(seen.relation).toBe('none');
    // Nothing private.
    for (const key of ['id', 'recent', 'history', 'saved', 'hasCode', 'nameRule', 'nameFreeAt', 'streak'])
      expect(seen).not.toHaveProperty(key);

    await rpc('add_friend', [ANA, ben.tag]);
    expect((await rpc<PublicProfile>('player_profile', [ANA, ben.tag])).relation).toBe('sent');
    const ana = await profile(ANA);
    expect((await rpc<PublicProfile>('player_profile', [BEN, ana.tag])).relation).toBe('incoming');
    expect((await rpc<PublicProfile>('player_profile', [BEN, ben.tag])).relation).toBe('self');
    // Anyone may look; an unknown tag is null; a malformed one is refused.
    expect((await rpc<PublicProfile>('player_profile', [null, ben.tag])).relation).toBe('none');
    expect(await rpc('player_profile', [ANA, 'ZZZZZZZ'])).toBeNull();
    expect(await rpcError('player_profile', [ANA, 'x; drop'])).toContain('INVALID_INPUT');
  });

  it('by seat show the other player of a room the viewer played in', async () => {
    const room = await rpc<GameView>('create_room', [ANA, 'Ana', 500, 5, 10, 10, pool]);
    await rpc('join_room', [room.code, BEN, 'Ben']);
    await rpc('start_game', [room.code, ANA]);
    await finished(room.code!);
    // Ben never played ranked: no profile yet, only the name.
    const bare = await rpc<PublicProfile>('seat_profile', [room.code, ANA, 1, 0]);
    expect(bare).toMatchObject({ name: 'Ben', tag: null, relation: 'none' });
    const ben = await profile(BEN);
    const seen = await rpc<PublicProfile>('seat_profile', [room.code, ANA, 1, 0]);
    expect(seen.tag).toBe(ben.tag);
    expect(await rpcError('seat_profile', [room.code, CAM, 0, 0])).toContain('NOT_IN_ROOM');
  });

  it('of a stand-in look like a player and stay the same', async () => {
    const waiting = await rpc<GameView>('find_match', [ANA, 'Ana', 500, 5, 10, 10, pool, null]);
    await db.query(`update encheres.rooms set created_at = now() - interval '30 seconds'`);
    const game = await rpc<GameView>('find_match', [ANA, 'Ana', 500, 5, 10, 10, pool, waiting.code]);
    const botSeat = 1 - (game.you as number);
    await finished(game.code!);
    const first = await rpc<PublicProfile>('seat_profile', [game.code, ANA, botSeat, 0]);
    const again = await rpc<PublicProfile>('seat_profile', [game.code, ANA, botSeat, 0]);
    expect(again).toEqual(first);
    expect(first.name).toBe(game.players[botSeat].name);
    expect(first.tag).toMatch(/^[A-Z2-9]{7}$/);
    expect(first.games).toBe(first.wins + first.losses + first.ties);
    expect(first.games).toBeGreaterThan(0);
    expect(first.relation).toBe('none');
    // Same keys as a real player's profile.
    const ana = await profile(ANA);
    const real = await rpc<PublicProfile>('player_profile', [BEN, ana.tag]);
    expect(Object.keys(first).sort()).toEqual(Object.keys(real).sort());
    // The same tag as its friend request, and the request shows as sent.
    const sent = await rpc<{ outgoing: Array<{ tag: string }> }>('add_friend_seat', [game.code, ANA, botSeat, 0]);
    expect(sent.outgoing[0].tag).toBe(first.tag);
    const after = await rpc<PublicProfile>('seat_profile', [game.code, ANA, botSeat, 0]);
    expect(after.relation).toBe('sent');
    // From the requests sent, by tag: the same profile, and the same score as the list shows.
    const byTag = await rpc<PublicProfile>('player_profile', [ANA, first.tag]);
    expect(byTag).toEqual(after);
    const list = await rpc<{ outgoing: Array<{ tag: string; trophies: number }> }>('get_friends', [ANA]);
    expect(list.outgoing[0].trophies).toBe(after.trophies);
    // Nobody else finds it.
    expect(await rpc('player_profile', [BEN, first.tag])).toBeNull();
  });

  it('leaderboard rows carry the tag', async () => {
    const ana = await profile(ANA);
    await db.query(`update encheres.profiles set season_games = 1, trophies = 40 where tag = $1`, [ana.tag]);
    const board = await rpc<{ rows: Array<{ tag: string }> }>('leaderboard', [BEN, 'overall', null, false]);
    expect(board.rows[0].tag).toBe(ana.tag);
  });
});
