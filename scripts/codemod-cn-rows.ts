// One-time codemod, the second half of codemod-cn-names.ts: rewrites the `classDifferences` rows
// of every meta.json for a K6 that compares `cn-*` names with names and utilities with
// utilities (verification/class-fidelity/compare.ts).
//
// Before, a row recorded a difference between shadcn's expanded nova tokens and t0's tokens. The
// differences in what a name draws are now entries of projects/registry/style-patches.json, and
// the tokens of a rule are no longer compared here. So for each row:
//   - it stays as it is where it still accounts for a difference;
//   - where only some of its tokens still differ, a row with those tokens and the same reason
//     takes its place, for the part and the cva value they differ in;
//   - it goes where none of its tokens differ now.
// What still differs after that is printed, with the row to write by hand.
//
//   pnpm exec tsx scripts/codemod-cn-rows.ts            report
//   pnpm exec tsx scripts/codemod-cn-rows.ts --write    rewrite the meta.json files
import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

import { checkFolder, loadContext } from '../verification/class-fidelity/check';
import { readRows, type Row } from '../verification/class-fidelity/compare';
import type { Read } from '../verification/class-tokens/extract';
import { SOURCE_UI_DIR } from './styles';
import { fromDisk } from './style-invariant';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');

type Bag = Map<string, number>;
const bag = (tokens: readonly string[]): Bag => {
  const counts: Bag = new Map();
  for (const token of tokens) counts.set(token, (counts.get(token) ?? 0) + 1);
  return counts;
};
const holds = (whole: Bag, piece: Bag) => [...piece].every(([token, count]) => (whole.get(token) ?? 0) >= count);
const take = (whole: Bag, piece: Bag) => {
  for (const [token, count] of piece) {
    const left = (whole.get(token) ?? 0) - count;
    if (left > 0) whole.set(token, left);
    else whole.delete(token);
  }
};
const shared = (whole: Bag, piece: readonly string[]): string[] => {
  const left = new Map(whole);
  return piece.filter((token) => ((left.get(token) ?? 0) > 0 ? (left.set(token, left.get(token)! - 1), true) : false));
};

/** The text of a file with the value of its top-level `classDifferences` replaced. */
function withRows(text: string, rows: readonly Row[]): string {
  const key = text.indexOf('"classDifferences"');
  const body = rows.length ? `[\n${rows.map((row) => `    ${JSON.stringify(row, null, 2).split('\n').join('\n    ')}`).join(',\n')}\n  ]` : '[]';
  if (key < 0) return rows.length ? text.replace(/\n}\s*$/, `,\n  "classDifferences": ${body}\n}\n`) : text;
  const open = text.indexOf('[', key);
  let depth = 0;
  let inString = false;
  for (let i = open; i < text.length; i++) {
    const char = text[i]!;
    if (inString) {
      if (char === '\\') i++;
      else if (char === '"') inString = false;
    } else if (char === '"') inString = true;
    else if (char === '[') depth++;
    else if (char === ']' && --depth === 0) return text.slice(0, open) + body + text.slice(i + 1);
  }
  throw new Error('classDifferences does not close.');
}

function main(): number {
  const write = process.argv.includes('--write');
  const context = loadContext();
  let [kept, cut, gone, open] = [0, 0, 0, 0];
  for (const { folder } of context.locals) {
    const path = `${SOURCE_UI_DIR}/${folder}/${folder}.meta.json`;
    const text = fromDisk(path);
    if (text === undefined) continue;
    const old = readRows((JSON.parse(text) as { classDifferences?: unknown }).classDifferences).rows;
    // The comparison with no row at all: what differs.
    const bare: Read = (file) => (file === path ? withRows(text, []) : fromDisk(file));
    const { comparison } = checkFolder(folder, context, bare);
    const state = comparison.segments.map((segment) => ({ segment, shadcn: bag(segment.differs.shadcn), t0: bag(segment.differs.t0) }));
    const rows: Row[] = [];
    for (const row of old) {
      const names = typeof row.part === 'string' ? [row.part] : row.part;
      const whole: string[] = [];
      for (const name of names) {
        const there = state.filter(({ segment }) => (name === '*' || segment.part.split(' + ').includes(name) || segment.local === name) && (row.variant === undefined || segment.segment === row.variant));
        const wanted = { shadcn: bag(row.shadcn), t0: bag(row.t0) };
        const fits = there.filter((entry) => holds(entry.shadcn, wanted.shadcn) && holds(entry.t0, wanted.t0));
        if (fits.length) {
          for (const entry of fits) (take(entry.shadcn, wanted.shadcn), take(entry.t0, wanted.t0));
          whole.push(name);
          continue;
        }
        let some = false;
        for (const entry of there) {
          const piece = { shadcn: shared(entry.shadcn, row.shadcn), t0: shared(entry.t0, row.t0) };
          if (piece.shadcn.length + piece.t0.length === 0) continue;
          take(entry.shadcn, bag(piece.shadcn));
          take(entry.t0, bag(piece.t0));
          rows.push({ part: name === '*' ? entry.segment.part : name, ...(entry.segment.segment ? { variant: entry.segment.segment } : {}), shadcn: piece.shadcn, t0: piece.t0, reason: row.reason });
          some = true;
        }
        if (some) cut++;
        else gone++;
      }
      if (whole.length) {
        rows.push({ ...row, part: whole.length === 1 && typeof row.part === 'string' ? row.part : whole.length === names.length ? row.part : whole });
        kept++;
      }
    }
    for (const entry of state) {
      if (entry.shadcn.size + entry.t0.size === 0) continue;
      open++;
      const spread = (counts: Bag) => [...counts].flatMap(([token, count]) => Array<string>(count).fill(token));
      console.log(`OPEN ${folder} ${JSON.stringify({ part: entry.segment.part, ...(entry.segment.segment ? { variant: entry.segment.segment } : {}), shadcn: spread(entry.shadcn), t0: spread(entry.t0), reason: '' })}`);
    }
    const next = withRows(text, rows);
    if (write && next !== text) writeFileSync(join(ROOT, path), next);
  }
  console.log(`${kept} rows stay, ${cut} are cut to the tokens that still differ, ${gone} go, and ${open} parts and cva values have a difference no row accounts for.`);
  if (!write) console.log('Nothing written. Pass --write to rewrite the meta.json files.');
  return 0;
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) process.exit(main());
