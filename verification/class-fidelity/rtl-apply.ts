// Writes into the parts of a folder what `shadcn add` writes in a project with `rtl: true`: each
// class token of each part becomes rtlTokens(token), and so does each token of a
// `classDifferences` row of its meta.json. Running it twice changes nothing more.
//
//   pnpm exec tsx verification/class-fidelity/rtl-apply.ts <name>...   those folders of projects/registry/src/ui
//   pnpm exec tsx verification/class-fidelity/rtl-apply.ts             every folder
//   add --dry to print the changes and write nothing
//
// It does not read a class in a spec, a guide or a demo. K6 then says what is left. A class of
// t0's own that names a side of the screen and not of the text stays as it is: list it in PHYSICAL.
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

import { checkFolder, loadContext } from './check';
import { rtlTokens, turns } from './rtl';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
const UI_DIR = 'projects/registry/src/ui';

/** Classes of t0's own, by folder, that keep their physical side in right to left. shadcn has no such class, so K6 reads each from a `classDifferences` row. */
export const PHYSICAL: Readonly<Record<string, { readonly tokens: readonly string[]; readonly reason: string }>> = {
  popover: {
    tokens: ['data-[side=bottom]:border-l', 'data-[side=left]:border-r', 'data-[side=right]:border-l', 'data-[side=top]:border-r'],
    reason: 'The arrow is a square turned 45 degrees, and the two borders that show are those that face away from the popup. `data-side` is a side of the screen.',
  },
  'navigation-menu': {
    tokens: ['left-(--active-item-left)'],
    reason: 'ui-sdk sets `--active-item-left`, by its name a distance from the left edge. Not measured in right to left.',
  },
};

const escaped = (text: string) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/** What stands at `start` after the rewrite: the token alone when its string already holds the `rtl:` token it gains. */
function written(text: string, start: number, token: string): string {
  const [first, ...beside] = rtlTokens(token);
  if (beside.length === 0) return first!;
  const quote = /['"`]/g;
  const from = Math.max(...["'", '"', '`'].map((mark) => text.lastIndexOf(mark, start)));
  quote.lastIndex = start + token.length;
  const to = quote.exec(text)?.index ?? text.length;
  const siblings = text.slice(from + 1, to).split(/\s+/);
  return [first, ...beside.filter((entry) => !siblings.includes(entry))].join(' ');
}

/** `text` with each `[start, token]` replaced by what shadcn writes for it, and how many of them changed. */
export function applyToSource(text: string, tokens: readonly { start: number; token: string }[]): { text: string; changed: number } {
  let out = text;
  let changed = 0;
  for (const { start, token } of [...tokens].sort((a, b) => b.start - a.start)) {
    if (out.slice(start, start + token.length) !== token) throw new Error(`the token ${token} is not at offset ${start}`);
    const next = written(out, start, token);
    if (next === token) continue;
    changed++;
    out = out.slice(0, start) + next + out.slice(start + token.length);
  }
  return { text: out, changed };
}

/**
 * A meta.json with every token of a `shadcn` or `t0` list of `classDifferences` as shadcn writes
 * it. It rewrites the text in place, so a file keeps its own line breaks.
 */
export function applyToMeta(text: string, physical: readonly string[] = []): string {
  const rows = (JSON.parse(text) as { classDifferences?: unknown }).classDifferences;
  if (!Array.isArray(rows)) return text;
  const lists = rows.flatMap((row: Record<string, unknown> | null) => (row === null || typeof row !== 'object' ? [] : [row['shadcn'], row['t0']]));
  const tokens = new Set(lists.flatMap((list) => (Array.isArray(list) ? list.filter((token): token is string => typeof token === 'string' && turns(token) && !physical.includes(token)) : [])));
  let out = text;
  for (const token of tokens) {
    const [first, ...beside] = rtlTokens(token).map((entry) => JSON.stringify(entry));
    // An entry of an array: after `[` or `,`, and not a key. `rest` is what a first run wrote beside it.
    const rest = beside.map((entry) => `(?!\\s*,\\s*${escaped(entry)})`).join('');
    out = out.replace(new RegExp(`([\\[,])(\\s*)${escaped(JSON.stringify(token))}(?!\\s*:)${rest}`, 'g'), (_match, before: string, space: string) => {
      return before + space + [first, ...beside].join(space.includes('\n') ? `,${space}` : ', ');
    });
  }
  return out;
}

function main(): number {
  const args = process.argv.slice(2);
  const dry = args.includes('--dry');
  const names = args.filter((arg) => arg !== '--dry');
  const context = loadContext();
  const folders = names.length ? names : context.locals.map((local) => local.folder);
  const missing = folders.filter((folder) => !existsSync(join(ROOT, UI_DIR, folder)));
  if (missing.length) {
    console.log(`there is no ${UI_DIR}/${missing.join(', ')}/.`);
    return 2;
  }

  const byFile = new Map<string, Map<number, string>>();
  let unplaced = 0;
  for (const folder of folders) {
    for (const token of checkFolder(folder, context).tokens) {
      if (!turns(token.token) || PHYSICAL[folder]?.tokens.includes(token.token)) continue;
      if (token.start < 0) {
        unplaced++;
        console.log(`BY HAND: ${token.file}:${token.line}: ${token.token} sits in a string with escapes or in a class map. Write ${rtlTokens(token.token).join(' ')}.`);
        continue;
      }
      byFile.set(token.file, (byFile.get(token.file) ?? new Map()).set(token.start, token.token));
    }
  }
  let changed = 0;
  let files = 0;
  for (const [file, tokens] of byFile) {
    const text = readFileSync(join(ROOT, file), 'utf8');
    const next = applyToSource(text, [...tokens].map(([start, token]) => ({ start, token })));
    if (next.changed === 0) continue;
    for (const [, token] of tokens) console.log(`${file}: ${token} -> ${rtlTokens(token).join(' ')}`);
    changed += next.changed;
    files++;
    if (!dry) writeFileSync(join(ROOT, file), next.text);
  }

  for (const folder of folders) {
    const path = join(ROOT, UI_DIR, folder, `${folder}.meta.json`);
    if (!existsSync(path)) continue;
    const text = readFileSync(path, 'utf8');
    const next = applyToMeta(text, PHYSICAL[folder]?.tokens);
    if (next === text) continue;
    console.log(`${UI_DIR}/${folder}/${folder}.meta.json: classDifferences rewritten`);
    if (!dry) writeFileSync(path, next);
  }
  console.log(`${dry ? 'would change' : 'changed'} ${changed} tokens in ${files} files. ${unplaced} left to do by hand.`);
  return unplaced ? 1 : 0;
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) process.exit(main());
