# Brief for Claude Code: taking over Anime Auction Draft

Paste this into Claude Code, or say: "Read docs/CLAUDE_CODE_TAKEOVER.md and do it."

---

You are taking over my project **Anime Auction Draft** (French name: Enchères Animés), a web game of the French TikTok anime auction format. Until now another Claude session built and ran it; from now on you do. Work in this folder, which is my clone of https://github.com/Faryaan-Khan/anime-encheres. The live site is https://anime-encheres.pages.dev (Cloudflare Pages deploys every push to `main` in about a minute). The database is Supabase project `iwlmrwwuslebvaqjahnt`.

Do the four parts below in order. Tell me in one line when each part is done, and stop and ask me whenever a step would delete something, publish something I did not name, or cannot be undone.

---

## Part 1 — Get set up

1. **Bring this folder in line with GitHub.** The history on GitHub was rewritten on 23 Nov 2026, so this local copy is out of step. Run `git fetch origin` then `git reset --hard origin/main`. Leave untracked files alone: `card-art/` (my original pictures) and the Google `client_secret_….json` file must not be deleted, committed or moved.
2. **Read `docs/HANDOFF.md` in full.** It is the complete state of the project: hosting, database, every migration, how each feature works, open decisions, and what is pending. Also skim `docs/ARCHITECTURE.md` and `docs/GAME_RULES.md`. Treat HANDOFF.md as the source of truth and keep it up to date.
3. **Commit the two files I left for you:** `CLAUDE.md` (root) and `docs/CLAUDE_CODE_TAKEOVER.md` (this brief). They are new and not on GitHub yet. Also change the line in `docs/HANDOFF.md` under "Conventions" that says commits carry no AI co-author lines: since 15 Dec 2026 Claude may be co-author on this project. Commit and push.
4. **Tools:** check `node -v` (22), run `npm ci`, check `python --version` and install Pillow (`pip install pillow`), and check that the GitHub CLI is installed and signed in (`gh auth status`). If `gh` is missing or signed out, tell me how to sign in; never ask me for a token in the chat and never type one yourself.
5. **Run the checks once:** `npm run typecheck`, `npm test` (about 260 tests), `npm run build`. Report anything that fails before changing code.

---

## My rules (always)

- **Commits:** author `Faryaan Khan <Faryaan-Khan@users.noreply.github.com>` — set it per commit with `git -c user.name="Faryaan Khan" -c user.email="Faryaan-Khan@users.noreply.github.com" commit …`. On this project (and only this one) you may add `Co-Authored-By: Claude <noreply@anthropic.com>` as co-author; no session links. Never put my personal email in the repository.
- **Never type passwords, secrets or tokens** into any field, file or command.
- **Publish only what I name.** If I say to hold something back, hold it (see `src/assets/cards/held.json`). If you are unsure whether something should go live, ask before pushing.
- **Don't remove or replace anything that is already live** (pictures, features, characters) unless I ask.
- **Docs go with the code:** update the relevant file in `docs/` (usually HANDOFF.md) in the same commit.
- **Check before saying done:** run the tests, push, then confirm CI passed with `gh run list -R Faryaan-Khan/anime-encheres -L 1`.
- **Keep replies short:** say what changed and what's live. No long recaps.
- Sexualized pictures of characters who are minors in their story are not published; keep them in `held.json` and tell me in one line.

---

## Part 2 — Fill in the past releases (v0.1.0 to v0.9.0)

There are no tags or releases yet. Create them for the history we already have. Each tag points at the last commit of that version (the hashes below are from GitHub `main`; check each exists with `git show --stat <hash>` first). Use annotated tags.

| Tag | Commit | Shipped | What's in it (from the commits) |
|---|---|---|---|
| v0.1.0 | `40b76ab` | 17 Nov 2026 | The game: hidden-card auction, 326 characters with power ratings, team verdict, computer opponent, same-device play |
| v0.2.0 | `aa0b1d7` | 17 Nov 2026 | Online: matchmaking, quick matches with a computer fallback, ranking, profiles, leagues, leaderboards, feedback |
| v0.3.0 | `a6634a4` | 17 Nov 2026 | Accounts and recovery codes, server opponent, ranked modes, overall score, monthly seasons, friends, stronger opponent, rarity cards, dark mode, sound, Google sign-in, English name, logo, privacy policy and terms |
| v0.4.0 | `bca102b` | 18 Nov 2026 | Fair play (time-outs, strikes, wins over players who leave), autopilot, 3 passes, whole-universe decks, Characters page, animated How to play, move to Cloudflare Pages, automatic minimum bid |
| v0.5.0 | `43cefd1` | 19 Nov 2026 | Card pictures, character profile pictures, season brackets, name rules, public rooms, offline teams, 2v2, 1v1v1, ranked 1v1v1 |
| v0.6.0 | `0e3124f` | 19 Nov 2026 | Back button always in reach, full-picture cards, cards up close, glass top bar, tier sounds, finger tilt, pull to refresh, sun/moon theme switch, immersive online games, friends after a match, first Dragon Ball pictures |
| v0.7.0 | `d8ca41f` | 23 Nov 2026 | All Dragon Ball pictures, profile pictures framed on the head, card names in dark mode, flags after names (Windows too), two-step unfriending, first One Piece pictures |
| v0.8.0 | `5170f68` | 5 Dec 2026 | Every One Piece and Naruto character pictured, first Jujutsu Kaisen pictures, card-art workflow |
| v0.9.0 | latest `main` | 9 Dec 2026 | Other players' profiles (from leaderboards, friends and results), tap your own picture to change it, more Jujutsu Kaisen pictures, first Bleach pictures |

For each version:

1. **Notes:** write them from `git log <previous tag>..<this commit>`, grouped as *New*, *Changed* and *Fixed*, in plain words a player understands (not file names). Start with "Originally shipped on <date>." Mention any database migration that came with it (file names in `supabase/migrations/`). Keep each release short: a few bullets per group.
2. **Screenshots:** for each tag, `git worktree add ../ae-<tag> <commit>`, copy `.env` into it, `npm ci`, `npm run build`, then serve `dist/` with `npx vite preview --port 4400` and take screenshots with Puppeteer or Playwright (the repo already has `puppeteer-core`; Chrome path in `CHROME_PATH`). Set `localStorage` `ae.lang` to `en` before loading. Take a phone size (390×844) and a desktop size (1280×800) of:
   - the home screen;
   - an offline game against the computer in progress (bidding on a card);
   - its results screen;
   - the Characters page, if that version has it.
   Offline screens only: old versions talk to today's database, so their online screens may not work. If a version can't build or a screen doesn't exist yet, skip it and say so in the notes. Save them as `release-screenshots/<tag>/<name>.png` (git-ignored, not committed), then remove the worktree.
3. **Release:** push the tags (`git push origin --tags`), then `gh release create <tag> --verify-tag --title "<tag> — <short title>" --notes-file <file> release-screenshots/<tag>/*.png`. Mark v0.9.0 as latest.
4. Add a `CHANGELOG.md` at the root with the same notes, newest first, and a line in HANDOFF.md under "Working on it" explaining how releases work. Commit and push that.

When all nine are up, send me the link to https://github.com/Faryaan-Khan/anime-encheres/releases.

---

## Part 3 — Every update from now on

- After every push I asked for that changes the game, make a new release:
  - **minor version** (v0.10.0, v0.11.0…) for new features or changes;
  - **patch version** (v0.9.1…) for picture-only batches and small fixes.
- Each release gets notes in the same style, plus screenshots of what changed (the screens it affects; for picture batches, a sheet of the new cards and their profile pictures).
- Add the entry to `CHANGELOG.md` in the same commit.
- Tag the commit that went live, after CI passes.
- When the game is ready for a real launch I'll tell you, and that one becomes v1.0.0.

---

## Part 4 — Adding character pictures (your job from now on)

I make pictures myself and save them in `card-art/<Universe>/<Character>.png`. The universe folders are `Dragon Ball`, `One Piece`, `Naruto`, `Jujutsu Kaisen`, `Bleach`, `Hunter x Hunter` and `Demon Slayer`. When I say something like "new pics in Bleach, add and push":

1. **Find what's new:** run `python scripts/card_art.py card-art --dry-run`. It compares content hashes (`src/assets/cards/sources.json`), so it only redoes new or changed pictures. Only process the universe(s) I named: copy just that universe's folder into a temp folder and point the script there. Files directly in `card-art/` (like `Imu mommy.png`) are ignored on purpose.
2. **Names:** the script matches file names to the game's list (`src/data/rosters.json`). It accepts close spellings ("Kinji Hakar" → Kinji Hakari) and fuller names ("Karin Uzumaki" → Karin), and reports what it did. If a name has **no match** (e.g. "Genryūsai Shigekuni Yamamoto" is "Genryusai Yamamoto" in the game), copy it under the game's name and process it. If the character **isn't in the game at all** (Bellamy, Brogy, Dorry, Pernida so far), don't add them; tell me, and only add a new character to the roster (with a power rating, `npm run ratings`, and the generated migration) if I say so.
3. **Run it:** `python scripts/card_art.py <folder>`. It cuts the picture to the card's 5:7 shape (around the point in `src/assets/cards/crops.json` if it's wider; set that point by looking at the original when the subject isn't centred), saves `src/assets/cards/<id>.webp` (420×588, quality 80), and adds the row to `src/assets/cards/CREDITS.md`.
4. **Place each new face by hand** in `src/data/faces.json`. The script adds a guess (`"guess": true`) that the tests reject.
   - Make a sheet of the new cards with a 10% grid drawn on them, and look at it.
   - For each card, write `{"x": …, "y": …, "size": …}`: the centre of the face as fractions of the card's width (x) and height (y), and the face's width as a fraction of the card width (size, usually 0.2–0.3).
   - Then **preview the profile pictures** before committing. Draw each one as a 96 px circle using exactly the app's math (`facePlacement` in `src/components/Avatar.tsx`):
     - `w = clamp(0.45 / size, 1, 4)`
     - `h = 1.4 × w`
     - `left = clamp(0.5 − x·w, 1 − w, 0)`
     - `top = clamp(0.42 − y·h, 1 − h, 0)`
     - in units of the circle's width
   - I want the **whole head and the top of the shoulders**, face a little above the middle, never only an arm or a body. My reference is the old Zeno profile picture. Fix any circle that misses and preview again.
5. **Check and ship:**
   - Run `npm test`; the characters test checks that every picture matches a character, is credited and has a placed face.
   - Update the line in HANDOFF.md that lists which pictures are live.
   - Commit, with a message like "Five more Jujutsu Kaisen pictures" plus the names in the body, my author line (Claude as co-author is fine).
   - Push, confirm CI, make the patch release, and tell me which characters went live and anything you skipped.
6. **Held pictures:** characters in `src/assets/cards/held.json` are skipped. When I say to release them, empty the list, run the script, push. If I say "add until X" or "don't push Y yet", put the others in `held.json`.

---

## Other things to know (details in HANDOFF.md)

- **Database changes:**
  - Write a new numbered migration in `supabase/migrations/`, safe to run twice. Add it to `MIGRATIONS` in `supabase/tests/helpers.ts` and to the list in `e2e/online.e2e.mjs`, and test with `npm test` and `npm run test:e2e`.
  - Order: push the commit to the `release-modes` branch, have me apply the SQL in the Supabase SQL editor (give me the file link on GitHub and say exactly what to click), and only then push `main`. You can't reach my Supabase dashboard yourself.
- **Computer opponents online are never revealed to players.** Their names, friend requests and profiles look like real players' on purpose. Keep it that way.
- **Pending items:**
  - **On or after 16 Dec 2026:** turn the old Netlify site into a redirect to pages.dev (`public/_redirects` line `/* https://anime-encheres.pages.dev/:splat 301`, deployed to Netlify), then remove the old-site exemption (`encheres.old_client`) in a new migration. Ask me before touching Netlify.
  - **Google brand verification** still fails ("home page not registered to you"); the options are in HANDOFF.md, and the decision is mine.
  - **Real offline play** (installable, opens without internet) is agreed but **on hold until I say so**.
- **Design work:** use the Mobbin skills if they're installed in this Claude Code (search for references, redesign-screen, best-practices).

Start with Part 1 now.
