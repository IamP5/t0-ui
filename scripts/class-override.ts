// Lists every place where a class a consumer passes to a registry part loses to the part's own
// class and shadcn's built output does not lose in the same way, and every part whose own classes
// resolve to another token than shadcn's built class list. The built files are the ones under
// ui.shadcn.com/r/styles/ui-sdk-nova. verification/class-override/find.ts and order.ts say how.
//
//   pnpm exec tsx scripts/class-override.ts            every conflict, with file and line
//   pnpm exec tsx scripts/class-override.ts --react    also the hits where shadcn's own render loses, and where override() and its merge differ
//   pnpm exec tsx scripts/class-override.ts --order    also each part, with the tokens tailwind-merge takes out of its built class lists
//
// Exit 0: nothing found. Exit 1: a conflict, a token of shadcn's .tsx that override() drops and React keeps, a part out of
// order, or a row of verification/class-override/accepted.ts that accepts nothing.
// scripts/class-override.test.ts runs the same search.
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

import { cn, override } from '../projects/registry/src/lib/utils';
import { checkFolder, loadContext } from '../verification/class-fidelity/check';
import { housed } from '../verification/class-fidelity/compare';
import { ACCEPTED, OVER_REACT } from '../verification/class-override/accepted';
import { find, line, settle, type Found, type MergeFunction, type Origin } from '../verification/class-override/find';
import { orderLine, review, type Lost, type Misordered, type Review, type Written } from '../verification/class-override/order';
import { extractMerges, extractUnits, type Merge, type Read, type Token } from '../verification/class-tokens/extract';
import { docsSheet, type Sheet } from '../verification/class-tokens/stylesheet';
import type { ShadcnPart } from './gen-shadcn-classes';
import { standIn } from './verify';
import { UI_DIR } from '../verification/ui-dir';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
// The components as an app gets them, with each `cn-*` name written out: a conflict is between utilities.
const UI = UI_DIR;
/** The folders whose templates may pass a class to a part. */
export const CONSUMERS = [UI, 'projects/registry/src/blocks', 'projects/registry/src/examples', 'projects/registry/src/components', 'projects/docs/src/app/examples'];

export const disk: Read = (path) => (existsSync(join(ROOT, path)) && statSync(join(ROOT, path)).isFile() ? readFileSync(join(ROOT, path), 'utf8') : undefined);

function walk(dir: string): string[] {
  if (!existsSync(join(ROOT, dir))) return [];
  return readdirSync(join(ROOT, dir), { withFileTypes: true }).flatMap((entry) => (entry.isDirectory() ? walk(`${dir}/${entry.name}`) : [`${dir}/${entry.name}`]));
}
const isSource = (path: string) => path.endsWith('.ts') && !/\.(spec|test|d)\.ts$/.test(path);

/** Every kind: a row of OVER_REACT accepts a token whatever way React's render keeps it. */
export const KINDS = ['nested', 'dropped', 'partial', 'crossed'] as const;

/** The functions a part merges its classes with the consumer's by. */
export const MERGE: Readonly<Record<string, MergeFunction>> = { cn: (part, consumer) => cn(part, consumer), override };

const key = (token: Pick<Token, 'file' | 'start' | 'line' | 'token'>) => `${token.file}:${token.start >= 0 ? token.start : `${token.line}:${token.token}`}`;

/**
 * Where shadcn's built class list has a part's token from: its `.tsx`, or a `cn-*` rule that its
 * build writes into the list. React merges both with the consumer's class. `undefined` for a
 * token that only t0 writes, and for every token of a part that shadcn has no part for.
 */
export function originOracle(): (token: Token) => Origin | undefined {
  const context = loadContext(ROOT);
  const origins = new Map<string, Origin>();
  const written = (part: ShadcnPart) => [...(part.elements ?? []).flatMap((element) => element.tokens), ...(part.base ?? []), ...Object.values(part.variants ?? {}).flatMap((axis) => Object.values(axis).flat()), ...(part.compound ?? [])];
  for (const entry of readdirSync(join(ROOT, UI), { withFileTypes: true })) {
    if (!entry.isDirectory() || !existsSync(join(ROOT, UI, entry.name, `${entry.name}.meta.json`))) continue;
    const ported = context.ported(entry.name);
    if (ported.length === 0) continue;
    const parts: Record<string, ShadcnPart> = Object.assign({}, ...ported.map((name) => context.classes.components[name]?.parts ?? {}));
    const cvaUnit = (file: string) => {
      const owner = new RegExp(`^${UI}/([^/]+)/[^/]+\\.ts$`).exec(file)?.[1];
      return owner !== undefined && (owner === entry.name || context.ported(owner).length > 0);
    };
    const units = walk(`${UI}/${entry.name}`)
      .filter(isSource)
      .flatMap((path) => extractUnits(path, disk, { cvaUnit }));
    for (const segment of checkFolder(entry.name, context).comparison.segments) {
      const unit = units.find((candidate) => candidate.name === (segment.local ?? segment.part));
      if (!unit) continue;
      const mine = Object.values(unit.segments).flat();
      const ours = new Set(mine.map((token) => token.token));
      const theirs = segment.part.split(' + ').flatMap((name) => (parts[name] ? written(parts[name]) : []));
      const tsx = new Set(housed(theirs.filter((token) => !token.startsWith('cn-')), {}, ours));
      const all = new Set(housed(theirs, context.classes.rules, ours));
      for (const token of mine) {
        if (tsx.has(token.token)) origins.set(key(token), 'tsx');
        else if (all.has(token.token) && !origins.has(key(token))) origins.set(key(token), 'rule');
      }
    }
  }
  return (token) => origins.get(key(token));
}

/** One shadcn part that a t0 part stands in for, with what the merge-order check found. */
export interface OrderRow extends Review {
  readonly folder: string;
  readonly part: string;
  readonly local: string;
}

/** Every shadcn part a t0 part stands in for: what its built class lists lose, and where the t0 part resolves to another token. */
export function reviewOrder(read: Read = disk): OrderRow[] {
  const context = loadContext(ROOT);
  const all: Record<string, ShadcnPart> = Object.assign({}, ...Object.values(context.classes.components).map((component) => component.parts));
  const out: OrderRow[] = [];
  const sources = walk(UI).filter(isSource);
  // Where each token of a cva function is written: the function and the variant value.
  const cva = new Map<string, { cva: string; segment: string }>();
  for (const unit of sources.flatMap((path) => extractUnits(path, read))) {
    if (unit.kind !== 'cva') continue;
    for (const [segment, tokens] of Object.entries(unit.segments)) for (const token of tokens) cva.set(key(token), { cva: unit.name, segment });
  }
  const written = (tokens: readonly Token[]): Written[] => tokens.map((token) => ({ token: token.token, ...cva.get(key(token)) }));
  const dropped = (name: string) => housed([name], context.classes.rules).length === 0 && (context.classes.rules[name]?.length ?? 0) > 0;
  const found = sources.map((path) => extractMerges(path, read, new Set(Object.keys(MERGE))));
  const [merges, forwards] = [found.flatMap((entry) => entry.merges), found.flatMap((entry) => entry.forwards)];
  /** The merge calls of a part and of each host directive it gives its consumer's class to, as Button gives it to ButtonStyle. */
  const reached = (part: string, hops = new Set<string>()): Merge[] => {
    if (hops.has(part)) return [];
    hops.add(part);
    return [...merges.filter((merge) => merge.part === part), ...forwards.filter((forward) => forward.part === part).flatMap((forward) => reached(forward.to, hops))];
  };
  for (const local of context.locals) {
    const ported = context.ported(local.folder);
    if (ported.length === 0) continue;
    const units = sources.filter((path) => path.startsWith(`${UI}/${local.folder}/`)).flatMap((path) => extractUnits(path, read));
    const names = new Set(units.filter((unit) => unit.kind !== 'loose').map((unit) => unit.name));
    for (const name of ported.flatMap((component) => Object.keys(context.classes.components[component]?.parts ?? {}))) {
      const stand = standIn(name, local, names);
      if (stand === undefined) continue;
      const merged = [...new Set(reached(stand))].map((merge) => written(merge.tokens));
      const unit = units.find((candidate) => candidate.name === stand);
      const sequences = merged.length > 0 ? merged : [written(Object.values(unit?.segments ?? {}).flat())];
      const ours = new Set(sequences.flat().map((entry) => entry.token));
      out.push({ folder: local.folder, part: name, local: stand, ...review({ classes: context.classes, parts: all, part: name, local: stand, sequences, unmerged: merged.length === 0 && unit?.kind !== 'cva', rewrite: (token) => housed([token], {}, ours)[0], dropped }) });
    }
  }
  return out;
}

/** Every part whose own class list resolves to another token than shadcn's built class list. */
export const searchOrder = (read: Read = disk): Misordered[] => reviewOrder(read).flatMap((row) => row.found);

export function search(sheet: Sheet, read: Read = disk, merge = MERGE, origin = originOracle()): Found {
  return find({ parts: walk(UI).filter(isSource), consumers: CONSUMERS.flatMap(walk).filter(isSource), read, sheet, merge, origin, react: MERGE.cn });
}

async function main(): Promise<number> {
  const found = search(await docsSheet(ROOT));
  const { open, stale } = settle(found.conflicts, ACCEPTED);
  for (const conflict of open) console.log(line(conflict));
  for (const row of stale) console.log(`verification/class-override/accepted.ts accepts ${row.token} of ${row.part} in ${row.file}, which is not a conflict now. Delete the row.`);
  if (process.argv.includes('--react')) {
    console.log("\nshadcn's built class list holds these part tokens and no merge call drops them, so its own render loses in the same way:");
    for (const conflict of found.asReact) console.log(line(conflict));
    console.log("\nshadcn writes these part tokens in its .tsx and React keeps them, a consumer's !important token wins in both renders, and accepted.ts says for the rest why the state does not occur:");
    for (const conflict of found.overReact) console.log(line(conflict));
    console.log("\nshadcn's build writes these part tokens in from a cn-* rule. React's merge keeps them, or drops a line height for a font size, and override() does the other. These do not fail the check:");
    for (const conflict of found.overRule) console.log(line(conflict));
  }
  const react = settle(found.overReact, OVER_REACT, KINDS);
  for (const conflict of react.open) console.log(`${line(conflict)}. shadcn writes this token in its .tsx, so React keeps it and override() drops it. Write the token in the consumer's class, or add a row to OVER_REACT.`);
  for (const row of react.stale) console.log(`verification/class-override/accepted.ts lists ${row.token} of ${row.part} in ${row.file} under OVER_REACT, which override() does not drop now. Delete the row.`);
  for (const name of found.unmerged) console.log(`not compared: ${name} is a class input that no merge call takes.`);
  const rows = reviewOrder();
  const order = rows.flatMap((row) => row.found);
  if (process.argv.includes('--order')) {
    console.log('\nEach shadcn part a t0 part stands in for: the elements compared, and the tokens tailwind-merge takes out of its built class lists:');
    for (const row of rows) {
      const said = (pairs: readonly Lost[]) => [...new Set(pairs.map((pair) => `${pair.loser.token} for ${pair.winner.token}`))].join('; ');
      const verdict = row.found.length > 0 ? `${row.found.length} out of order` : row.unseen.length > 0 ? 'not compared' : 'as built';
      console.log(
        `${row.folder}  ${row.local}${row.local === row.part ? '' : ` (shadcn ${row.part})`}  ${row.compared} of ${row.elements} elements  ${verdict}` +
          (row.lost.length > 0 ? `  takes out: ${said(row.lost)}` : '') +
          (row.unseen.length > 0 ? `  not compared: ${said(row.unseen)}` : ''),
      );
    }
    console.log('');
  }
  for (const entry of order) console.log(orderLine(entry));
  const count = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;
  const unseen = rows.filter((row) => row.unseen.length > 0);
  console.log(
    `\nclass-override: ${count(open.length, 'conflict', 'conflicts')} in ${found.compared} consumer tokens on ${found.uses} elements, ` +
      `${found.conflicts.length - open.length} more that accepted.ts passes over, ${found.asReact.length} more where shadcn's own render loses too, ` +
      `${count(react.open.length, 'place', 'places')} where override() drops a token of shadcn's .tsx that React keeps and ${found.overReact.length - react.open.length} more that accepted.ts passes over. ` +
      `${count(found.overRule.length, 'place', 'places')} where override() and React's merge differ on a token of a cn-* rule, which --react lists and which do not fail. ` +
      `${count(order.length, 'place', 'places')} where a part's own class list resolves to another token than shadcn's built class list, in ${rows.length} parts` +
      (unseen.length > 0 ? `; ${count(unseen.length, 'part has', 'parts have')} an element that loses a token and that no merge call of the t0 part stands in for, which --order lists.` : '.'),
  );
  return open.length + stale.length + react.open.length + react.stale.length + order.length > 0 ? 1 : 0;
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main().then(
    (code) => process.exit(code),
    (error: unknown) => {
      console.error(error);
      process.exit(2);
    },
  );
}
