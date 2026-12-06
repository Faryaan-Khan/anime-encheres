import { AddFriend } from './AddFriend';
import type { AddFriendStatus } from '../online/profile';
import { getCharacter, powerOf, scaleFactor } from '../data/characters';
import type { GameView, Seat } from '../game/types';
import { describeGap, judgeAll } from '../game/verdict';
import { useI18n } from '../i18n';
import type { StringKey } from '../i18n/strings';
import { CharacterCard } from './CharacterCard';
import { useEffect, useState } from 'react';
import { MODES, trioQueue, trioVerse } from '../match/config';
import { modeName } from '../modes';
import { play } from '../sound';
import { Confetti, CountUp } from './Effects';
import { PlayerCard } from './PlayerCard';

interface Props {
  view: GameView;
  /** `undefined` hides the button (online guest: only the host can restart). */
  onRematch?: () => void;
  /**
   * Online games: a friend request to the player in a seat (and, in 2v2, a
   * member of that side). Every other player gets the button.
   */
  onAddFriend?: (seat: number, member: number) => Promise<{ status: AddFriendStatus }>;
  /** Online games: the room, so a tap on a player's name opens their profile. */
  roomCode?: string;
  /** Quick matches: look for a new opponent instead of a rematch. */
  /** Quick matches: search again, in this match's mode or another. */
  onFindAnother?: (mode?: string) => void;
  /** Quick matches: the mode this match was played in. */
  mode?: string;
  /** The seat that gave up or ran out of time, if the game ended that way. */
  forfeit?: Seat | null;
  /** Extra line under the explanation. */
  footnote?: string;
  /** Ranked games: this player's trophy change and new total. */
  trophies?: { delta: number; total: number } | null;
  busy?: boolean;
  onHome(): void;
}

const VERDICT: Record<'narrow' | 'clear' | 'crushing', StringKey> = {
  narrow: 'final.verdict.narrow',
  clear: 'final.verdict.clear',
  crushing: 'final.verdict.crushing',
};

/** Both teams side by side with the verdict computed from the power ratings. */
export function Final({
  view,
  onRematch,
  onAddFriend,
  roomCode,
  onFindAnother,
  mode,
  forfeit = null,
  footnote,
  trophies,
  busy,
  onHome,
}: Props) {
  const { t, money } = useI18n();
  // Online games: a tap on a player's name opens their profile.
  const [opened, setOpened] = useState<{ seat: number; member: number } | null>(null);
  const canOpen = Boolean(roomCode);
  const judged = judgeAll(view.players.map((p) => p.team.map((id) => getCharacter(id).power)));
  const three = view.players.length === 3;
  // In a ranked 1v1v1 the server's places count: a player who gave up is last.
  const verdict = (() => {
    const result = view.result;
    if (!three || !result?.places) return judged;
    const winner = (result.winner ?? null) as Seat | null;
    const left = result.left ?? [];
    // The margin is over the best of the others still in the game.
    const rest = judged.power.filter((_, seat) => seat !== winner && !left.includes(seat));
    const gap = winner === null || rest.length === 0 ? 0 : judged.power[winner] - Math.max(...rest);
    return { ...judged, ...(winner === null ? { margin: 'tie' as const, ratio: 1 } : describeGap(gap)), places: result.places, winner };
  })();
  // A forfeit decides a two-player game whatever the teams look like.
  const winner: Seat | null = forfeit !== null && !three ? (forfeit === 0 ? 1 : 0) : verdict.winner;
  // On a shared screen (you = null) any win is celebrated; sharing first place is a tie.
  const outcome =
    winner !== null
      ? view.you === null || view.you === winner
        ? 'win'
        : 'loss'
      : view.you !== null && verdict.places[view.you] > 1
        ? 'loss'
        : 'tie';

  useEffect(() => {
    const timer = window.setTimeout(() => play(outcome === 'win' ? 'victory' : outcome === 'loss' ? 'defeat' : 'tie'), 250);
    return () => window.clearTimeout(timer);
  }, [outcome]);

  return (
    <main className="final">
      {outcome === 'win' && <Confetti />}
      <header className="final__head">
        <h1 className="display">
          {forfeit !== null && winner !== null
            ? t('final.forfeit', { winner: view.players[winner].name, loser: view.players[forfeit].name })
            : verdict.winner === null || verdict.margin === 'tie'
              ? t('final.verdict.tie')
              : t(VERDICT[verdict.margin], { name: view.players[verdict.winner].name })}
        </h1>
        {forfeit === null && verdict.winner !== null && (
          <p>
            {verdict.ratio >= 1000
              ? t('final.ratio.huge')
              : t(three ? 'final.ratio.next' : 'final.ratio', {
                  n: verdict.ratio < 10 ? verdict.ratio.toFixed(1) : Math.round(verdict.ratio),
                })}
          </p>
        )}
        {trophies && (
          <p
            className={`trophies${trophies.delta > 0 ? ' trophies--up' : trophies.delta < 0 ? ' trophies--down' : ''}`}
          >
            {(() => {
              const key =
                trophies.delta > 0 ? 'final.trophies.up' : trophies.delta < 0 ? 'final.trophies.down' : 'final.trophies.same';
              // The total counts up inside the sentence.
              const [before, after = ''] = t(key, { n: trophies.delta, total: '\u0000' }).split('\u0000');
              return (
                <>
                  {before}
                  <CountUp
                    from={trophies.total - trophies.delta}
                    to={trophies.total}
                    ms={1100}
                    onDone={() => trophies.delta > 0 && play('trophy')}
                  />
                  {after}
                </>
              );
            })()}
          </p>
        )}
      </header>

      {opened && roomCode && <PlayerCard source={{ code: roomCode, ...opened }} onClose={() => setOpened(null)} />}
      {view.players.map((player) => {
        // The card that carries the team gets a marker.
        const best = Math.max(0, ...player.team.map((id) => getCharacter(id).power));
        return (
          <section
            key={player.seat}
            className={`team team--seat${player.seat}${winner === player.seat ? ' team--winner' : ''}`}
          >
            <header className="team__head">
              {/* The name, and in the top right corner the button to add these players. */}
              <div className="team__title">
                <h2>
                  {three && <span className="team__place">{t(`final.place.${verdict.places[player.seat]}` as StringKey)}</span>}
                  {canOpen ? (
                    <PlayerNames view={view} seat={player.seat} onOpen={(member) => setOpened({ seat: player.seat, member })} />
                  ) : (
                    player.name
                  )}
                </h2>
                {onAddFriend && <FriendButtons view={view} seat={player.seat} onAddFriend={onAddFriend} />}
              </div>
              <p className="team__power">
                {t('final.teamPower', { n: (verdict.power[player.seat] * scaleFactor(view.scale)).toFixed(1) })}
              </p>
              <p>
                {t('final.spent', { amount: money(view.settings.budget - player.budget) })},{' '}
                {t('final.left', { amount: money(player.budget) })}
              </p>
            </header>
            {player.team.length === 0 ? (
              <p className="team__empty">{t('final.empty')}</p>
            ) : (
              <ul className="team__cards">
                {player.team.map((id) => {
                  const price = view.history.find((h) => h.card === id)?.price ?? 0;
                  const power = powerOf(id, view.scale);
                  const isBest = getCharacter(id).power === best;
                  return (
                    <li key={id}>
                      <CharacterCard id={id} size="sm" />
                      <span className="tag">{money(price)}</span>
                      <span className={`team__rating${isBest ? ' team__rating--best' : ''}`}>
                        {t('board.power', { n: power })}
                      </span>
                    </li>
                  );
                })}
              </ul>
            )}
          </section>
        );
      })}

      {forfeit === null && <p className="note">{t('final.how')}</p>}
      {footnote && <p className="note">{footnote}</p>}

      <div className="final__actions">
        {onFindAnother ? (
          <PlayAgain mode={mode} busy={Boolean(busy)} onFind={onFindAnother} />
        ) : onRematch ? (
          <button type="button" className="btn btn--primary" onClick={onRematch} disabled={busy}>
            {t('final.rematch')}
          </button>
        ) : (
          <p className="note">{t('final.waitRematch')}</p>
        )}
        <button type="button" className="btn" onClick={onHome}>
          {t('final.home')}
        </button>
      </div>
    </main>
  );
}

/**
 * After a quick match: straight into another one in the same mode, or pick
 * another mode right here and search in it.
 */
function PlayAgain({ mode, busy, onFind }: { mode?: string; busy: boolean; onFind(mode?: string): void }) {
  const { t } = useI18n();
  const [choosing, setChoosing] = useState(false);
  return (
    <div className="again">
      <button type="button" className="btn btn--primary btn--wide" onClick={() => onFind()} disabled={busy}>
        {mode ? t('match.again.mode', { mode: modeName(mode, t) }) : t('match.again')}
      </button>
      {choosing ? (
        <div className="again__modes" role="group" aria-label={t('match.mode')}>
          {(mode && trioVerse(mode) !== null ? MODES.map(trioQueue) : MODES).filter((id) => id !== mode).map((id) => (
            <button key={id} type="button" className="chip" onClick={() => onFind(id)} disabled={busy}>
              {modeName(trioVerse(id) ?? id, t)}
            </button>
          ))}
        </div>
      ) : (
        <button type="button" className="btn btn--wide" onClick={() => setChoosing(true)} disabled={busy}>
          {t('match.again.other')}
        </button>
      )}
    </div>
  );
}

/**
 * "Add friend" for the players of one team on the results screen: the player
 * of that seat, or in 2v2 each member of the side other than this screen's
 * player (named, since a side has two).
 */
function FriendButtons({
  view,
  seat,
  onAddFriend,
}: {
  view: GameView;
  seat: number;
  onAddFriend: (seat: number, member: number) => Promise<{ status: AddFriendStatus }>;
}) {
  const { t } = useI18n();
  const members = view.format === 'teams' ? (view.members?.[seat] ?? []) : null;
  if (!members) {
    if (seat === view.you) return null;
    return (
      <span className="team__friends">
        <AddFriend look="button" send={() => onAddFriend(seat, 0)} />
      </span>
    );
  }
  const others = members.filter((m) => !(seat === view.you && m.member === (view.youMember ?? 0)));
  if (others.length === 0) return null;
  return (
    <span className="team__friends">
      {others.map((m) => (
        <AddFriend
          key={m.member}
          look="button"
          send={() => onAddFriend(seat, m.member)}
          label={t('room.addFriend.named', { name: m.name })}
        />
      ))}
    </span>
  );
}

/**
 * A side's name on the results screen, as buttons that open each player's
 * profile: one name, or in 2v2 each member's.
 */
function PlayerNames({ view, seat, onOpen }: { view: GameView; seat: number; onOpen(member: number): void }) {
  const { t } = useI18n();
  const members = view.format === 'teams' ? (view.members?.[seat] ?? []) : [];
  if (members.length === 0) {
    return (
      <button type="button" className="team__who" onClick={() => onOpen(0)} title={t('player.open')}>
        {view.players[seat].name}
      </button>
    );
  }
  return (
    <>
      {members.map((m, i) => (
        <span key={m.member}>
          {i > 0 && ' & '}
          <button type="button" className="team__who" onClick={() => onOpen(m.member)} title={t('player.open')}>
            {m.name}
          </button>
        </span>
      ))}
    </>
  );
}
