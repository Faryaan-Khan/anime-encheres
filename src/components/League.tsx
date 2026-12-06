import type { CSSProperties } from 'react';
import { useI18n } from '../i18n';
import { leagueOf } from '../ranking';

/** A shield in the colour of the league these trophies belong to. */
export function LeagueEmblem({ trophies, small }: { trophies: number; small?: boolean }) {
  const { t } = useI18n();
  const league = leagueOf(trophies);
  return (
    <span
      className={`emblem${small ? ' emblem--sm' : ''}${league.key === 'league.legend' ? ' emblem--legend' : ''}`}
      style={{ '--league': league.color } as CSSProperties}
      title={t(league.key)}
      aria-hidden="true"
    >
      {t(league.key).replace(/^(Ligue |League )?/, '').replace(/ League$/, '').charAt(0)}
    </span>
  );
}

/** A date as the player reads it, e.g. 19 Dec 2026. */
export function shortDate(iso: string, lang: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '';
  return new Intl.DateTimeFormat(lang, { day: 'numeric', month: 'short', year: 'numeric' }).format(date);
}
