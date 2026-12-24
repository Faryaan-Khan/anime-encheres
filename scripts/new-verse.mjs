/**
 * Adds a universe ("verse") to the game from one filled-in file.
 *
 *   node scripts/new-verse.mjs <verse.json>           check it, change nothing
 *   node scripts/new-verse.mjs <verse.json> --write   check it, then add it
 *
 * Start from docs/new-verse.template.json. docs/NEW_VERSE.md explains every
 * field and everything that is left to do by hand afterwards.
 */
import { readFileSync, writeFileSync } from 'node:fs';

const [file, ...flags] = process.argv.slice(2);
if (!file) {
  console.error('Usage: node scripts/new-verse.mjs <verse.json> [--write]');
  process.exit(1);
}

const url = (path) => new URL(`../${path}`, import.meta.url);
const read = (path) => readFileSync(url(path), 'utf8');
const verse = JSON.parse(readFileSync(file, 'utf8'));
const rosters = JSON.parse(read('src/data/rosters.json'));

// Same as slug() in src/data/characters.ts.
const slug = (name) =>
  name
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');

// Same as tierOf() in src/data/characters.ts.
const tier = (ratio) => (ratio >= 0.93 ? 'S' : ratio >= 0.82 ? 'A' : ratio >= 0.66 ? 'B' : ratio >= 0.45 ? 'C' : 'D');

// The server refuses a deck above this (create_room, find_match), and "mix" deals everyone.
const MAX_CHARACTERS = 400;
const RESERVED = ['mix', 'trio', 'all', 'overall', 'unknown'];

const problems = [];
const check = (ok, message) => ok || problems.push(message);

const { id = '', name = '', folder = '', color = '', characters = [], scenes = {} } = verse;
check(/^[a-z0-9]+(-[a-z0-9]+)*$/.test(id), `id "${id}": lower-case letters, digits and dashes only`);
check(!RESERVED.includes(id), `id "${id}" is a word the game already uses`);
check(!(id in rosters), `id "${id}" is already in the game`);
check(name.trim().length > 0, 'name is empty');
check(folder.trim().length > 0 && !/[<>:"/\\|?*]/.test(folder), `folder "${folder}": Windows does not allow < > : " / \\ | ? * in a folder name`);
check(/^#[0-9a-f]{6}$/i.test(color) && color !== '#000000', `color "${color}": pick one like #ff8a1f`);
check(!read('src/data/characters.ts').includes(color.toLowerCase()), `color ${color} is already used`);

const existing = new Map(Object.entries(rosters).flatMap(([u, list]) => list.map(([n]) => [slug(n), `${n} (${u})`])));
const seen = new Set();
let previous = 100;
for (const [character, power, note] of characters) {
  const key = slug(character);
  check(key.length > 0 && key.length <= 64, `${character}: the name gives no usable id`);
  check(!seen.has(key), `${character}: listed twice`);
  check(!existing.has(key), `${character}: same id as ${existing.get(key)}; use a fuller name`);
  check(Number.isInteger(power) && power >= 1 && power <= 100, `${character}: power must be a whole number from 1 to 100`);
  check(power <= previous, `${character}: out of order, the list goes from strongest to weakest`);
  check(typeof note === 'string' && note.length > 3, `${character}: needs a reason`);
  seen.add(key);
  previous = power;
}
for (const n of Object.keys(scenes)) check(characters.some(([c]) => c === n), `scenes: "${n}" is not in the list`);

const top = Math.max(...characters.map(([, power]) => power));
const count = { S: 0, A: 0, B: 0, C: 0, D: 0 };
for (const [, power] of characters) count[tier(power / top)] += 1;
const total = existing.size + characters.length;
check(characters.length >= 28, `${characters.length} characters: at least 28 are needed (30 to 60 is usual)`);
check(total <= MAX_CHARACTERS, `the game would have ${total} characters and the server accepts ${MAX_CHARACTERS}: see "The 400 limit" in docs/NEW_VERSE.md`);
// Same spread as characters.test.ts asks for.
check(count.S >= 2 && count.S <= characters.length * 0.3, `${count.S} S cards: at least 2, and no more than 30% of the list`);
check(count.A + count.B >= 8, `${count.A + count.B} A and B cards: at least 8`);
check(count.C + count.D >= 5, `${count.C + count.D} C and D cards: at least 5`);

console.log(`${name}: ${characters.length} characters, top power ${top}, ${Object.entries(count).map(([t, n]) => `${t} ${n}`).join(', ')}`);
console.log(`The game: ${existing.size} characters now, ${total} with this verse (limit ${MAX_CHARACTERS})`);
if (problems.length) {
  console.error(`\n${problems.length} to fix, nothing was changed:\n${problems.map((p) => `- ${p}`).join('\n')}`);
  process.exit(1);
}
if (!flags.includes('--write')) {
  console.log('\nAll good. Nothing was changed; run again with --write to add it.');
  process.exit(0);
}

/** Puts `text` just before the first `end` that follows `start`. Fails rather than guess. */
function insert(source, path, start, end, text) {
  const from = source.indexOf(start);
  const at = from < 0 ? -1 : source.indexOf(end, from);
  if (at < 0) throw new Error(`${path}: the list starting with "${start}" was not found`);
  return source.slice(0, at) + text + source.slice(at);
}

const str = JSON.stringify;
const list = characters.map((c) => `    [${c.map(str).join(', ')}]`).join(',\n');
const edits = [
  ['src/data/rosters.json', (s, p) => insert(s, p, `"${Object.keys(rosters).at(-1)}"`, '\n}', `,\n  ${str(id)}: [\n${list}\n  ]`)],
  ['src/data/characters.ts', (s, p) => insert(s, p, 'export const UNIVERSES', '\n];', `\n  { id: ${str(id)}, name: ${str(name)}, color: ${str(color.toLowerCase())} },`)],
  ['scripts/ratings.mjs', (s, p) => insert(s, p, 'const UNIVERSES', '\n};', `\n  ${str(id)}: ${str(name)},`)],
  ['scripts/card_art.py', (s, p) => insert(s, p, 'UNIVERSE_NAMES = {', '\n}', `\n    ${str(id)}: ${str(folder)},`)],
  [
    'scripts/card-prompts.py',
    (s, p) => {
      const named = insert(s, p, 'NAMES = {', '}', `,\n         ${str(id)}: ${str(folder)}`);
      const lines = Object.entries(scenes).map(([n, scene]) => `\n    ${str(n)}: ${str(scene)},`);
      return insert(named, p, 'PEAK = {', '\n}', lines.join(''));
    },
  ],
];
// Work everything out first, so that a failure leaves every file as it was.
const results = edits.map(([path, edit]) => [path, edit(read(path), path)]);
JSON.parse(results[0][1]);
for (const [path, text] of results) writeFileSync(url(path), text);

console.log(`\nAdded to ${results.map(([path]) => path).join(', ')}.`);
console.log('Next: npm run ratings, python3 scripts/card-prompts.py, npm run build:opponent, then docs/NEW_VERSE.md from step 4.');
