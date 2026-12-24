<p align="center">
  <img src="public/logo-192.png" alt="AniDraft logo" width="96" height="96">
</p>

<h1 align="center">Anime Auction Draft (Enchères Animés)</h1>

<p align="center">
  <strong>A hidden-card bluffing game for anime fans, in the browser.</strong><br>
  <a href="https://anime-encheres.pages.dev"><strong>▶ Play now at anime-encheres.pages.dev</strong></a>
</p>

<p align="center">
  <a href="https://github.com/Faryaan-Khan/anime-encheres/actions/workflows/ci.yml"><img alt="CI" src="https://github.com/Faryaan-Khan/anime-encheres/actions/workflows/ci.yml/badge.svg?branch=main"></a>
  <a href="https://github.com/Faryaan-Khan/anime-encheres/actions/workflows/codeql.yml"><img alt="CodeQL" src="https://github.com/Faryaan-Khan/anime-encheres/actions/workflows/codeql.yml/badge.svg?branch=main"></a>
  <a href="https://github.com/Faryaan-Khan/anime-encheres/releases"><img alt="Latest release" src="https://img.shields.io/github/v/release/Faryaan-Khan/anime-encheres?sort=semver"></a>
  <a href="https://anime-encheres.pages.dev"><img alt="Live site" src="https://img.shields.io/website?url=https%3A%2F%2Fanime-encheres.pages.dev&label=live%20site"></a>
  <a href="LICENSE"><img alt="Licence: all rights reserved" src="https://img.shields.io/badge/licence-all%20rights%20reserved-lightgrey"></a>
  <br>
  <img alt="React 18" src="https://img.shields.io/badge/React-18-61DAFB?logo=react&logoColor=white">
  <img alt="TypeScript strict" src="https://img.shields.io/badge/TypeScript-strict-3178C6?logo=typescript&logoColor=white">
  <img alt="Supabase" src="https://img.shields.io/badge/Supabase-Postgres-3FCF8E?logo=supabase&logoColor=white">
  <img alt="Cloudflare Pages" src="https://img.shields.io/badge/hosted%20on-Cloudflare%20Pages-F38020?logo=cloudflarepages&logoColor=white">
  <img alt="French and English" src="https://img.shields.io/badge/languages-FR%20%7C%20EN-blue">
</p>

A two-player bluffing game for anime fans, playable in the browser. One player draws a
character card and is the only one who sees it; both players then bid for it with a
fictional budget. Bluff the price up on a weak card, or stay quiet and take a strong one
for almost nothing. When the teams are complete, argue about who built the better one.

The format comes from the "enchères animés" videos popular on French TikTok. This project
turns it into a web app with three ways to play:

- **One device** — two players pass a single phone. The card stays face down until the
  drawer presses and holds it.
- **Against the computer** — two difficulty levels. The computer only knows what a player
  in its seat would know.
- **Online** — a quick match against whoever else is looking for a game, or a private room
  that a friend joins with a five-character code. The hidden card never leaves the server
  unless a player is allowed to see it.

The interface is available in **French and English**.

<!-- Screenshots of the latest release (v0.9.0). Replace them with each new release; older
     versions keep theirs on their release page. -->
| Home | Bidding | Characters | Results |
| :---: | :---: | :---: | :---: |
| <img src="docs/screenshots/home-phone.png" alt="Home screen" width="200"> | <img src="docs/screenshots/bidding-phone.png" alt="Bidding on a hidden card against the computer" width="200"> | <img src="docs/screenshots/characters-phone.png" alt="Character list with power ratings" width="200"> | <img src="docs/screenshots/results-phone.png" alt="Final teams and the verdict" width="200"> |

<sub>Version 0.9.0. Screenshots of earlier versions are on each
[release page](https://github.com/Faryaan-Khan/anime-encheres/releases).</sub>

## Features

- Hidden-card auction with turn-based bidding, final passes and automatic resolution
- Seven universes and 326 characters, or everything mixed together; rosters are sized to
  each cast and mix top tiers, fan favourites, mid-tier and weak cards
- A power rating and a one-line reason for every character
  ([docs/POWER_RATINGS.md](docs/POWER_RATINGS.md))
- A verdict at the end of every game: team power is computed from the ratings with a
  top-heavy formula, so one great character outweighs several average ones
- A computer opponent in two levels: a rule-based player, and one that counts cards and
  plays out the rest of the game before every bid
- Adjustable budget (300M, 500M, 1 Md) and team size (3 to 7)
- Same-device games are saved after every move and can be resumed
- Private online rooms with a shareable link, rematches and automatic reconnection; both
  players always see each result, even if the other moves on first
- Quick matches: a matchmaking queue, a 30-second turn clock with three strikes, automatic wins over players who leave, forfeits, and an opponent
  played by the database itself when nobody else is looking for a game, with a strength
  that follows the player's trophies
- Guest play by default; sign in with Google to keep the guest's progress or start a new
  account, and a recovery code as a second way back in
- Ranked play in eight modes (each universe, or all mixed): trophies won and lost by
  rank difference, six leagues, pairing with players of a similar level, and the winner
  decided by the server
- An overall score across all modes, in which the mixed mode counts double, and a
  monthly season: everyone starts again from zero, and each season's result is kept
- Cards framed by rarity (Common to Mythic, and Apex for the strongest of each series)
  with glow, holographic sheen, tilt and a flip on reveal
- A computer opponent online whose strength follows the player's rank; the strongest
  ones think ahead in a Supabase Edge Function
- Light and dark themes, sound effects synthesized in the browser, confetti and
  count-ups
- Player profiles with statistics, badges, an avatar and a country; leaderboards for the
  overall score and for each mode, worldwide, by country or among friends
- Friends by player tag, and invitations to private rooms
- Every finished online game is recorded with its full action log
- A feedback form for ideas, bugs and rating disputes
- French and English, remembered per device
- Designed for phones first, usable on desktop, keyboard accessible

## How the hidden card stays hidden

In online play a cheater could open the browser's developer tools, so the browser must
never receive anything it is not allowed to show. The app therefore never reads a database
table. All game state lives in a Postgres schema the API does not expose, and the only way
in is five SQL functions. Each one identifies the caller from a secret token and returns a
view of the room in which the card is `null` unless that player is the drawer or the round
is over. The deck order is shuffled on the server and is never sent to anyone.

The same rules exist twice: in TypeScript for same-device play, and in PL/pgSQL for online
play. A test replays random games through both and compares every intermediate state, so
the two implementations cannot drift apart unnoticed.

More detail: [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md).

## Tech stack

| Layer | Choice |
| --- | --- |
| UI | React 18, TypeScript (strict), plain CSS |
| Build | Vite |
| Online backend | Supabase: Postgres functions (PL/pgSQL) and Realtime broadcast |
| Tests | Vitest; PGlite (Postgres compiled to WebAssembly) runs the real SQL migration |
| CI | GitHub Actions: type check, tests, production build |
| Hosting | Cloudflare Pages (static site) |

## Getting started

Requires Node.js 20 or newer.

```bash
npm install
npm run dev        # http://localhost:5173
```

Same-device play works immediately. Online play uses the Supabase project configured in
`.env`; to use your own, see [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md).

| Command | What it does |
| --- | --- |
| `npm run dev` | Development server with hot reload |
| `npm test` | Runs the unit, database, parity, ranking, account, mode, season and bot tests (266 tests) |
| `npm run test:e2e` | Plays private rooms, quick matches, modes, friends and the account screens in headless browser sessions (needs Chrome) |
| `npm run build:opponent` | Bundles the opponent Edge Function into one file for the Supabase dashboard |
| `npm run ratings` | Rebuilds the power-ratings document, the CSV and the database seed (`0004`) from `src/data/rosters.json` |
| `npm run typecheck` | TypeScript in strict mode, no output |
| `npm run build` | Type check, then production build into `dist/` |
| `npm run preview` | Serves the production build locally |

## Project structure

```text
src/
  game/            Pure auction engine, team verdict and their types (no React, no I/O)
  bot/             Computer opponent and the simulator used to measure it
  data/            Universes, characters and power ratings (`rosters.json`)
  local/           Games on this device (shared screen or against the computer)
  match/           Quick-match settings
  online/          Supabase client, API calls and the room synchronisation hook
  components/      Board, cards, bidding controls, scoreboard, final screen
  screens/         Home, setup, online lobby, rules
  i18n/            French and English strings
supabase/
  migrations/      The database: tables, rules, matchmaking and the API functions
  tests/           Security, matchmaking and engine/SQL parity tests
e2e/               Two-browser end-to-end test of online play
docs/              Architecture, rules, deployment, portfolio notes
```

## Documentation

- [docs/HANDOFF.md](docs/HANDOFF.md): start here to continue the project. Where everything
  lives, how to change it safely, what is done and what is open
- [Game rules](docs/GAME_RULES.md) (English and French)
- [Power ratings](docs/POWER_RATINGS.md): the scale and every character's rating
- [Architecture](docs/ARCHITECTURE.md)
- [Deployment](docs/DEPLOYMENT.md)
- [Portfolio notes](docs/PORTFOLIO.md): project summary and CV bullet points

## Card pictures

On the website, cards show a picture of the character when one is available; the others
are drawn by the app from the character's name and universe colour. Every picture is
listed with its source in [src/assets/cards/CREDITS.md](src/assets/cards/CREDITS.md), and
app-store builds leave them all out (see
[src/assets/cards/README.md](src/assets/cards/README.md)). Rights holders can ask for a
picture to be removed through the "rights" topic of the in-game feedback form.

## Roadmap

- "Undercover" and dice variants seen in the French videos
- Spectators and audience voting on the final teams

## Contributing and community

- Questions, strategy and ideas: [Discussions](https://github.com/Faryaan-Khan/anime-encheres/discussions)
- Bugs and feature requests: [Issues](https://github.com/Faryaan-Khan/anime-encheres/issues/new/choose)
- How to propose a change: [CONTRIBUTING.md](CONTRIBUTING.md)
- Expected behaviour: [CODE_OF_CONDUCT.md](CODE_OF_CONDUCT.md)
- Found a way to cheat or see hidden data? Report it privately: [SECURITY.md](SECURITY.md)
- What changed in each version: [Releases](https://github.com/Faryaan-Khan/anime-encheres/releases)

## Licence

All rights reserved; see [LICENSE](LICENSE). The code is public to be read, not reused.

## Notice

This is a non-commercial fan project. Character and series names belong to their
respective owners and are used only to identify the characters in the game.
