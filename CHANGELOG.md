# Changelog

Every release of Anime Auction Draft (Enchères Animés), newest first. Each one is also on
[GitHub Releases](https://github.com/Faryaan-Khan/anime-encheres/releases) with screenshots.

## v0.9.12 — Soi Fon picture (2027-01-03)

#### New
- Bleach picture for Soi Fon (40 of 49 now).

## v0.9.11 — Kensei Muguruma picture (2027-01-02)

#### New
- Bleach picture for Kensei Muguruma (39 of 49 now).

## v0.9.10 — Kaname Tosen picture (2027-01-01)

#### New
- Bleach picture for Kaname Tosen (38 of 49 now).

## v0.9.9 — Bambietta Basterbine picture (2026-12-30)

#### New
- Bleach picture for Bambietta Basterbine (37 of 49 now).

## v0.9.8 — Nnoitra Gilga picture (2026-12-29)

#### New
- Bleach picture for Nnoitra Gilga (36 of 49 now).

## v0.9.7 — Sajin Komamura picture (2026-12-25)

#### New
- Bleach picture for Sajin Komamura (35 of 49 now).

## v0.9.6 — Bazz-B picture (2026-12-24)

#### New
- Bleach picture for Bazz-B (34 of 49 now).

## v0.9.5 — Shinji Hirako picture (2026-12-23)

#### New
- Bleach picture for Shinji Hirako (33 of 49 now).

## v0.9.4 — Grimmjow Jaegerjaquez picture (2026-12-21)

#### New
- Bleach picture for Grimmjow Jaegerjaquez (32 of 49 now).

## v0.9.3 — Tier Harribel picture (2026-12-20)

#### New
- Bleach picture for Tier Harribel (31 of 49 now).

## v0.9.2 — Jushiro Ukitake picture (2026-12-19)

#### New
- Bleach picture for Jushiro Ukitake (30 of 49 now).

## v0.9.1 — Five more Bleach pictures (2026-12-17)

#### New
- Bleach pictures for Gin Ichimaru, Yoruichi Shihoin, As Nodt, Rukia Kuchiki and Renji Abarai (29 of 49 now).

## v0.9.0 — Player profiles and first Bleach pictures (2026-12-09)

Originally shipped on 9 Dec 2026.

#### New
- Tap a player on a leaderboard, in your friends list or on a results screen to see their profile.
- Tap your own picture on your profile to change it.
- More Jujutsu Kaisen pictures (36 of 40 now).
- First 24 Bleach pictures.

Database: `0020_player_profiles.sql`.

## v0.8.0 — One Piece and Naruto pictures complete (2026-12-05)

Originally shipped on 5 Dec 2026.

#### New
- Every One Piece character now has a picture.
- Every Naruto character now has a picture.
- First Jujutsu Kaisen pictures, including Toji Fushiguro.

## v0.7.0 — All Dragon Ball pictures, flags and face profile pictures (2026-11-23)

Originally shipped on 23 Nov 2026.

#### New
- Every Dragon Ball character now has a picture.
- First 27 One Piece pictures.
- Flags after players' names, on Windows too.

#### Changed
- Profile pictures show the character's whole head and shoulders.
- Removing a friend asks you to confirm first.

#### Fixed
- Card names stay readable in dark mode.

## v0.6.0 — Cards up close, glass bar and immersive online games (2026-11-19)

Originally shipped on 19 Nov 2026.

#### New
- Cards up close on the Characters page, with a sound for each tier, finger tilt and a shine on A, S and number-one cards.
- Pull down to refresh.
- Add friends from the results screen of any online game, and "Reject all" for friend requests.
- A sun-and-moon theme switch.
- Nine more Dragon Ball pictures.

#### Changed
- The Back button is always at the top of the screen.
- Cards with a picture show it over the whole card.
- Frosted-glass top bar.
- Online games are full-screen: no top bar or footer links, and the back gesture doesn't leave the game.

#### Fixed
- Pages no longer scroll or bounce past their end on phones.
- The search radar spins again.

Database: `0019_friends_after_match.sql`.

## v0.5.0 — Card pictures, public rooms, 2v2 and 1v1v1 (2026-11-19)

Originally shipped on 19 Nov 2026.

#### New
- First card pictures (Zeno, Grand Priest, Whis, Vados, Beerus, Gogeta).
- Pick any character as your profile picture.
- Public rooms that anyone can join from the Play online page.
- 2v2 rooms, and offline Teams on one device.
- 1v1v1 on one device and in rooms.
- Ranked 1v1v1, with its own rating and leaderboard.
- Play again in the same universe, or change universe, after a match.

#### Changed
- Seasons drop you to your bracket's floor instead of zero.
- Name rules: free to change below 500 trophies, once a month after that, locked once you reach Legend.
- Out of passes, the 10M button counts down 8 seconds and then bids.

Database: `0014_seasons_names_avatars.sql` to `0018_ranked_trio.sql`.

## v0.4.0 — Fair play, three passes and the Characters page (2026-11-18)

Originally shipped on 18 Nov 2026.

#### New
- Three passes per player. Skipping a card nobody bid on costs one; out of passes, you must bid.
- Decks are the whole universe: every character, or all 326 when mixed.
- Characters page: every character, filter by universe, with the reason for each rating.
- An animated How to play, with a round that plays itself.
- Sounds for each sale, win and loss.

#### Changed
- Fair play: 30 seconds per move, three time-outs in a row lose, and a player who leaves loses.
- Once you can't buy any more, the rest of the game plays out by itself and your result still counts.
- Results move on to the next round by themselves.
- Out of passes with no bid on the table, the minimum is bid for you after a few seconds.
- One-universe games show powers on that universe's own 0 to 100 scale.
- Leaderboards show the top 1000, plus your own spot.
- The site moved to https://anime-encheres.pages.dev.

Database: `0010_fair_play.sql` to `0013_old_site_and_auto_bid.sql`.

## v0.3.0 — Ranked modes, seasons, friends and accounts (2026-11-17)

Originally shipped on 17 Nov 2026.

#### New
- Ranked modes: play one universe or everything mixed, each with its own trophies and leaderboard, plus an overall score.
- Monthly seasons, with each season's result kept on your profile.
- Friends: add each other by tag, a friends leaderboard, and invitations to private rooms.
- Keep your profile across devices with a recovery code, or with Google sign-in.
- Rarity cards with glowing frames, holographic sheen and tilt.
- Dark mode, sound effects, confetti and count-ups.
- The English name Anime Auction Draft, a logo, a privacy policy and terms.

#### Changed
- Stronger opponents in quick matches as you climb.
- The home screen leads with online play.

Database: `0005_accounts_and_opponent.sql` to `0009_google_accounts.sql`.

## v0.2.0 — Quick matches, ranking and profiles (2026-11-17)

Originally shipped on 17 Nov 2026.

#### New
- Quick matches: tap once and the game finds you an opponent.
- Ranking: trophies won or lost by the gap between players, shown on the final screen.
- Profiles with statistics, badges, a picture and a country.
- Leagues and leaderboards (world, this week, country).
- A feedback form.

#### Changed
- A 60-second turn clock in quick matches, with a two-tap forfeit.

Database: `0002_matchmaking.sql`, `0003_ranking.sql`, `0004_character_powers.sql`.

## v0.1.0 — The game (2026-11-17)

Originally shipped on 17 Nov 2026.

#### New
- The game: a hidden-card anime auction. One player draws a card and sees it, the other doesn't, and both bid from a 500M budget. Bluff your way to the best team.
- 326 characters from seven universes, each with a power rating and a one-line reason.
- Team verdict: the stronger team wins, and the final screen shows the margin and each team's power.
- A computer opponent with two levels (Normal and Ultra hard).
- Same-device play for two people, and private online rooms with a code.
- French and English.

Database: `0001_init.sql`.
