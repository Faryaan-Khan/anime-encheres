import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { countryFlag, countryName } from '../data/countries';
import { useI18n } from '../i18n';
import type { StringKey } from '../i18n/strings';
import { toOnlineError } from '../online/api';
import {
  addFriend,
  addFriendInRoom,
  getPlayerProfile,
  type ProfileSource,
  type PublicProfile,
} from '../online/profile';
import { modeName } from '../modes';
import { leagueOf } from '../ranking';
import { navigate } from '../router';
import { AddFriend } from './AddFriend';
import { Avatar } from './Avatar';
import { LeagueEmblem, shortDate } from './League';

/**
 * Another player's profile, opened over the page from a leaderboard, the
 * friends list or a results screen: what a rival or a friend sees, never the
 * private part (recent games, history, sign-in).
 */
export function PlayerCard({ source, onClose }: { source: ProfileSource; onClose(): void }) {
  const { t, lang } = useI18n();
  const ref = useRef<HTMLDialogElement>(null);
  const [profile, setProfile] = useState<PublicProfile | null | undefined>(undefined);
  const [error, setError] = useState<StringKey | null>(null);

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    try {
      dialog.showModal();
    } catch {
      dialog.setAttribute('open', '');
    }
    return () => dialog.close?.();
  }, []);

  useEffect(() => {
    let live = true;
    getPlayerProfile(source)
      .then((p) => live && setProfile(p))
      .catch((e) => live && setError(`error.${toOnlineError(e).code}` as StringKey));
    return () => {
      live = false;
    };
    // The source is fixed for the life of the card.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const league = leagueOf(profile?.trophies ?? 0);
  const winRate = profile && profile.games > 0 ? Math.round((profile.wins / profile.games) * 100) : 0;

  return (
    <dialog
      ref={ref}
      className="player-card"
      aria-label={profile?.name ?? t('player.title')}
      onClose={onClose}
      onCancel={onClose}
      onClick={(e) => e.target === e.currentTarget && onClose()}
    >
      <div className="player-card__panel" style={{ '--league': league.color } as CSSProperties}>
        {profile === undefined && !error && <p className="waiting">{t('online.connecting')}</p>}
        {error && (
          <p className="alert" role="alert">
            {t(error)}
          </p>
        )}
        {profile === null && <p className="note">{t('player.missing')}</p>}
        {profile && (
          <>
            <div className="player-card__top">
              <Avatar value={profile.avatar} size="lg" />
              <div>
                <h2 className="player-card__name">{profile.name}</h2>
                <p className="hero-card__sub">
                  {profile.country && (
                    <span>
                      {countryName(profile.country, lang)} {countryFlag(profile.country)}
                    </span>
                  )}
                  {profile.tag && <span>#{profile.tag}</span>}
                </p>
                {profile.legendAt && (
                  <p className="legend-mark">{t('profile.legendSince', { date: shortDate(profile.legendAt, lang) })}</p>
                )}
              </div>
            </div>

            {profile.tag === null ? (
              <p className="note">{t('player.new')}</p>
            ) : (
              <>
                <div className="player-card__score">
                  <div>
                    <small>{t('profile.overall')}</small>
                    <strong>{profile.trophies}</strong>
                    <small>
                      {profile.rank === null
                        ? t(league.key)
                        : `${t(league.key)}, ${t('profile.rank', { rank: profile.rank, players: profile.players })}`}
                    </small>
                  </div>
                  <LeagueEmblem trophies={profile.trophies} />
                </div>

                {profile.modes.length > 0 && (
                  <ul className="player-card__modes">
                    {profile.modes.map((m) => (
                      <li key={m.mode} style={{ '--league': leagueOf(m.trophies).color } as CSSProperties}>
                        <LeagueEmblem trophies={m.trophies} small />
                        <span className="player-card__mode">{modeName(m.mode, t)}</span>
                        <strong>{m.trophies}</strong>
                      </li>
                    ))}
                  </ul>
                )}

                <dl className="stats player-card__stats">
                  <div>
                    <dt>{t('profile.stat.games')}</dt>
                    <dd>{profile.games}</dd>
                  </div>
                  <div>
                    <dt>{t('profile.stat.winRate')}</dt>
                    <dd>{winRate}%</dd>
                  </div>
                  <div>
                    <dt>{t('profile.stat.bestStreak')}</dt>
                    <dd>{profile.bestStreak}</dd>
                  </div>
                  <div>
                    <dt>{t('profile.record.peak')}</dt>
                    <dd>{profile.peak}</dd>
                  </div>
                  <div>
                    <dt>{t('profile.record.rank')}</dt>
                    <dd>{profile.bestRank ? `#${profile.bestRank}` : '–'}</dd>
                  </div>
                  {profile.since && (
                    <div>
                      <dt>{t('player.since')}</dt>
                      <dd>{shortDate(profile.since, lang)}</dd>
                    </div>
                  )}
                </dl>
              </>
            )}

            <div className="player-card__actions">
              <Relation profile={profile} source={source} onClose={onClose} />
            </div>
          </>
        )}
        <button type="button" className="card-zoom__close player-card__close" onClick={onClose}>
          {t('chars.close')}
        </button>
      </div>
    </dialog>
  );
}

/** The friend part of the card: a button to send a request, or where the two stand. */
function Relation({ profile, source, onClose }: { profile: PublicProfile; source: ProfileSource; onClose(): void }) {
  const { t } = useI18n();
  if (profile.relation === 'self') {
    return (
      <button
        type="button"
        className="btn"
        onClick={() => {
          onClose();
          navigate('/profile');
        }}
      >
        {t('player.yours')}
      </button>
    );
  }
  if (profile.relation === 'friends') return <span className="add-friend__badge">{t('friends.short.friends')}</span>;
  if (profile.relation === 'sent') return <span className="add-friend__badge">{t('friends.short.sent')}</span>;
  if (profile.relation === 'incoming') {
    return (
      <button
        type="button"
        className="btn btn--friend"
        onClick={() => {
          onClose();
          navigate('/friends');
        }}
      >
        {t('player.incoming')}
      </button>
    );
  }
  // From a results screen the request goes by seat (as a stand-in's must); elsewhere by tag.
  if ('code' in source) {
    return (
      <AddFriend look="button" send={() => addFriendInRoom(source.code, source.seat, source.member ?? 0)} />
    );
  }
  if (!profile.tag) return null;
  const tag = profile.tag;
  return <AddFriend look="button" send={() => addFriend(tag)} />;
}
