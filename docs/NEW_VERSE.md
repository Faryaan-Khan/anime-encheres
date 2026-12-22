# Adding a new verse

The blueprint for adding an anime universe ("verse") to the game. The seven verses in the
game all have the same shape, so a new one means filling in one file, letting a script put
it in the right places, and working through the short list of things that change by hand.

Steps 1 to 4, and the SQL of steps 6 and "Undoing it", were tried on 22 Dec 2026 with a
made-up verse of 32 characters, in a throwaway copy with a test database. The live site and
database were not involved, so step 6 itself has not been done for real yet.

## What the owner gives, what Claude does

| Owner | Claude |
| --- | --- |
| The verse's name | Proposes the characters, powers, reasons and colour |
| Yes or changes to the proposed list | Runs the script, updates tests and docs, opens the pull request |
| Pictures, whenever they are ready (a verse works without any) | Processes only the ones the owner names |
| Yes to going live, then the two Supabase steps | Merges right after them |

Nothing in the live game changes before the last row.

## What changes and what does not

| Changes for each verse | Where | How |
| --- | --- | --- |
| Characters, powers, reasons | `src/data/rosters.json` | script |
| Name and card colour | `UNIVERSES` in `src/data/characters.ts` | script |
| Name in the ratings documents | `UNIVERSES` in `scripts/ratings.mjs` | script |
| Picture folder name | `UNIVERSE_NAMES` in `scripts/card_art.py`, `NAMES` in `scripts/card-prompts.py` | script |
| Scenes for the picture prompts | `PEAK` in `scripts/card-prompts.py` | script |
| Power documents and the server's card list | `docs/POWER_RATINGS.md`, `docs/power-ratings.csv`, `supabase/migrations/0004_character_powers.sql` | generated (step 3) |
| Picture prompts | `docs/card-art-prompts.csv` | generated (step 3) |
| Online opponent's card list | `supabase/functions/opponent/bundle.js` | generated (step 3) |
| Numbers written into five test files | see step 4 | by hand |
| Counts in the documents, changelog | see step 5 | by hand |

**Does not change:** screens, translations, rules, card design and database functions. The
verse pickers, ranked mode, 1v1v1 queue, leaderboard, Characters page, profile pictures and
card frames all read the list above and pick up the new verse by themselves.

## Step 1. Fill in the blueprint

Copy `docs/new-verse.template.json` to a file outside the repository and fill it in:

| Field | What to put | Example |
| --- | --- | --- |
| `id` | Lower case with dashes. **Permanent** once live: trophies are stored under it | `hunter-x-hunter` |
| `name` | As players see it, the same in French and English | `Hunter × Hunter` |
| `folder` | Name of the picture folder in `card-art/`. No `: ? * / \ < > \| "` (Windows refuses them), so "Re:Zero" becomes "Re Zero" | `Hunter x Hunter` |
| `color` | `#rrggbb`, easy to tell from the other verses' colours and readable on light and dark | `#3fc46b` |
| `characters` | `[name, power, reason]`, strongest first | `["Meruem", 42, "The Chimera Ant King"]` |
| `scenes` | Optional: the most iconic moment of the top few, for the picture prompts | |

Choosing the characters:

- **30 to 60 characters**, 28 at the very least. The verses so far have 30 to 62.
- **A real spread**: main cast, villains, fan favourites, and a few weak or funny cards.
  Tiers count from the verse's own strongest (S from 93% of it, A 82%, B 66%, C 45%, D
  below). At least 2 S, at least 8 A and B together, at least 5 C and D together, and no
  more than 30% S.
- **Powers are on the scale shared by every verse**, not "strongest = 100"; the game makes
  that conversion itself. Use the anchors in `docs/POWER_RATINGS.md` and compare with
  characters already there. The top of each verse today: Dragon Ball 100, Naruto 65,
  Bleach 62, One Piece 58, Jujutsu Kaisen 48, Hunter × Hunter 42, Demon Slayer 33.
- **Peak form counts**, and characters whose gift is not fighting are rated as fighters.
- **Reasons are one short line** in English. Check them online: series still running
  change, and memory gets details wrong.
- **Names are unique across the whole game.** If one is taken, use a fuller name. A
  character's id comes from the name and is permanent once live.

## Step 2. Check it, then show the owner

```
node scripts/new-verse.mjs my-verse.json
```

This changes nothing. It lists everything to fix, or the size, the tiers and the new total.
Send the owner the list of characters and powers, and go on once he agrees.

## Step 3. Add it

On a new branch:

```
node scripts/new-verse.mjs my-verse.json --write
npm run ratings
python3 scripts/card-prompts.py
npm run build:opponent
```

## Step 4. Update the tests

One more verse is one more share of the overall score (`verses + 3`: 10 today, 11 with the
next one), so these fail until their numbers are updated. Work each number out from the new
share count; do not just paste what the test printed. Any **other** failure is a real problem.

| File | What to change |
| --- | --- |
| `src/ranking.test.ts` | `OVERALL_SHARES`, and the four scores under it |
| `supabase/tests/modes.test.ts` | "keep their own trophies": 90 ÷ shares, and the comment |
| `supabase/tests/ranking.test.ts` | "rank the world by overall score": the three scores, Ana's total, and the comment |
| `supabase/tests/trio.test.ts` | "give trophies by place": the overall score, 330 ÷ shares |
| `e2e/online.e2e.mjs` | `modeLabels.length` (verses + 1), and One Piece's `#48 across all` if the new verse has characters at power 58 or more |

Then `npm run typecheck`, `npm test`, `npm run test:e2e` and `npm run build`, and look at
the Characters page and the quick-match list on a phone-sized screen.

## Step 5. Update the documents

- `README.md`: "Seven universes and 326 characters", "Ranked play in eight modes".
- `docs/HANDOFF.md`: "all 326 when mixed", "With seven universes that is ten shares",
  "quick matches in eight modes", and the picture counts under "Character rights".
- `docs/CLAUDE_CODE_TAKEOVER.md`: the list of picture folders.
- This file: the list of top powers, the share count and the room left under the limit.
- `CHANGELOG.md`: a new verse is a **minor** version (v0.10.0, v0.11.0…).

## Step 6. Go live

Only when the owner says so. Have the pull request open with its checks green first, then do
these one after the other, without a break:

1. **Opponent:** paste `supabase/functions/opponent/bundle.js` into the `opponent` Edge
   Function in Supabase and deploy it. First because knowing extra characters does no harm,
   while missing some makes the opponent count them as worth nothing.
2. **Database:** in the Supabase SQL editor, run the new `0004_character_powers.sql`, then:

   ```sql
   update encheres.profiles set trophies = encheres.overall(id)
    where trophies <> encheres.overall(id);
   ```

3. **Site:** merge the pull request. Cloudflare deploys in about a minute.

The database comes before the site because the server refuses a verse it does not know. In
the minute between the two, a mixed online game can deal a new character that the old site
shows without its proper name, which is why there should be no break.

**Tell the owner beforehand:** every player's overall score drops a little on that day (by
one eleventh for the eighth verse), because the new mode starts at zero for everyone.
Trophies in each mode do not move.

Afterwards, play one offline game and open one quick match in the new verse, then make the
release and replace the README's screenshots as `docs/HANDOFF.md` describes.

## Step 7. Pictures, later and only when named

A verse is complete without pictures: its cards show the name and initials. When the owner
names pictures to publish, they go in `card-art/<folder>/<Character>.png` and follow "Card
pictures" in `CLAUDE.md` and "Character rights" in `docs/HANDOFF.md`: only the ones named,
each face placed by hand, and no sexualized pictures of characters who are minors in their
story (those go in `held.json`). `docs/card-art-prompts.csv` has a ready prompt for every
character of the new verse.

## Undoing it

Revert the pull request, deploy the previous `bundle.js`, and run this with the verse's id:

```sql
delete from encheres.characters where universe = 'the-verse-id';
update encheres.profiles set trophies = encheres.overall(id)
 where trophies <> encheres.overall(id);
```

Re-running the old `0004` alone is not enough: it adds and updates characters but never
removes any. Trophies won in the verse stay stored but stop counting, and come back if it
does.

## The 400 limit

The server accepts at most **400 characters** in one game, and a mixed game uses everyone.
There are 326 now, so **74 places are left**: one large verse or two small ones. The script
stops if a verse goes over.

To raise it, before adding that verse: a new migration that replaces `create_room` (latest
version in 0017) and `find_match` (latest in 0006) with a higher number in place of
`v_pool_size > 400`, then the same number in `src/data/characters.test.ts` and in
`MAX_CHARACTERS` in `scripts/new-verse.mjs`.
