# Anime Auction Draft (Enchères Animés)

Read `docs/HANDOFF.md` first (and `docs/CLAUDE_CODE_TAKEOVER.md` when starting out): it is the full state of the project (hosting, database,
migrations, how each piece works, open decisions). `docs/ARCHITECTURE.md` gives the
reasons behind the design, `docs/GAME_RULES.md` the rules as players see them.

## Owner's rules

- **Commits:** author `Faryaan Khan <Faryaan-Khan@users.noreply.github.com>`. Claude may
  be listed as co-author (`Co-Authored-By: Claude <noreply@anthropic.com>`) on this
  project only; no session links. Never put the owner's personal email in the repository.
- **Never type passwords, secrets or tokens** into any field or file.
- **Publish only what the owner names.** When he says to hold something back, hold it;
  when unsure what to push, ask first.
- Update the docs in `docs/` in the same commit as the code they describe.

## Everyday tasks

- **Checks:** `npm run typecheck`, `npm test`, `npm run test:e2e` (needs Chrome,
  `CHROME_PATH`), `npm run build`. Pushing `main` deploys to Cloudflare Pages
  (https://anime-encheres.pages.dev) in about a minute.
- **Database changes:** a new numbered file in `supabase/migrations/`, safe to run twice,
  added to `MIGRATIONS` in `supabase/tests/helpers.ts` and to the list in
  `e2e/online.e2e.mjs`. Apply it in the Supabase SQL editor (project
  `iwlmrwwuslebvaqjahnt`) **before** pushing client code that needs it.
- **New verse (anime universe):** follow `docs/NEW_VERSE.md`. Fill in
  `docs/new-verse.template.json`, check it with `node scripts/new-verse.mjs <file>`, and
  show the owner the list before adding it.
- **Card pictures:** the owner keeps originals in `card-art/<Universe>/<Character>.png`
  (git-ignored, never committed). Run `python3 scripts/card_art.py card-art` (needs
  Pillow); it makes `src/assets/cards/<id>.webp`, credits and hashes, skips what is
  unchanged or listed in `src/assets/cards/held.json`, and lists characters whose face
  must be placed by hand in `src/data/faces.json` (look at each card). To process one
  universe only, point it at a folder holding just that sub-folder. Details in
  `docs/HANDOFF.md`, "Character rights".
- Sexualized pictures of characters who are minors in their story are not published
  (they stay in `held.json`).
