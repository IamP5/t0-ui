// Lists every place where a class a consumer passes to a registry part does not win over the
// part's own class as it does on shadcn's site, and every part whose own classes resolve in another
// order than shadcn's stylesheet. verification/class-override/find.ts and order.ts say how.
//
//   pnpm exec tsx scripts/class-override.ts            every conflict, with file and line
//   pnpm exec tsx scripts/class-override.ts --react    also the hits where shadcn's own render loses
//
// Exit 0: nothing found. Exit 1: a conflict, a token override() drops and React keeps, a part out of order, or a row of
// verification/class-override/accepted.ts that accepts nothing. scripts/class-override.test.ts
// runs the same search.
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

import { cn, override } from '../projects/registry/src/lib/utils';
import { checkFolder, loadContext } from '../verification/class-fidelity/check';
import { housed } from '../verification/class-fidelity/compare';
import { ACCEPTED, OVER_REACT } from '../verification/class-override/accepted';
import { find, line, settle, type Found, type MergeFunction } from '../verification/class-override/find';
import { misordered, orderLine, type Misordered, type Written } from '../verification/class-override/order';
import { extractMerges, extractUnits, type Read, type Token } from '../verification/class-tokens/extract';
import { docsSheet, type Sheet } from '../verification/class-tokens/stylesheet';
import type { ShadcnPart } from './gen-shadcn-classes';
import { standIn } from './verify';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const UI = 'projects/registry/src/ui';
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
 * Whether shadcn writes a part's token in its `.tsx`, where React merges it with the consumer's
 * class as t0 does, and not in a `cn-*` rule of the style, which any utility of a consumer beats.
 * A token of a part that shadcn has no part for is never one.
 */
export function inlineOracle(): (token: Token) => boolean {
  const context = loadContext(ROOT);
  const inline = new Set<string>();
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
      const theirs = segment.part
        .split(' + ')
        .flatMap((name) => (parts[name] ? written(parts[name]) : []))
        .filter((token) => !token.startsWith('cn-'));
      const kept = new Set(housed(theirs, {}, new Set(mine.map((token) => token.token))));
      for (const token of mine) if (kept.has(token.token)) inline.add(key(token));
    }
  }
  return (token) => inline.has(key(token));
}

/** Every part whose `cn()` argument order ends with another token than shadcn's stylesheet order. */
export function searchOrder(read: Read = disk): Misordered[] {
  const context = loadContext(ROOT);
  const all: Record<string, ShadcnPart> = Object.assign({}, ...Object.values(context.classes.components).map((component) => component.parts));
  const out: Misordered[] = [];
  const sources = walk(UI).filter(isSource);
  // Where each token of a cva function is written: the function and the variant value.
  const cva = new Map<string, { cva: string; segment: string }>();
  for (const unit of sources.flatMap((path) => extractUnits(path, read))) {
    if (unit.kind !== 'cva') continue;
    for (const [segment, tokens] of Object.entries(unit.segments)) for (const token of tokens) cva.set(key(token), { cva: unit.name, segment });
  }
  const written = (tokens: readonly Token[]): Written[] => tokens.map((token) => ({ token: token.token, ...cva.get(key(token)) }));
  const dropped = (name: string) => housed([name], context.classes.rules).length === 0 && (context.classes.rules[name]?.length ?? 0) > 0;
  for (const local of context.locals) {
    const ported = context.ported(local.folder);
    if (ported.length === 0) continue;
    const files = sources.filter((path) => path.startsWith(`${UI}/${local.folder}/`));
    const units = files.flatMap((path) => extractUnits(path, read));
    const merges = files.flatMap((path) => extractMerges(path, read, new Set(Object.keys(MERGE))).merges);
    const names = new Set(units.filter((unit) => unit.kind !== 'loose').map((unit) => unit.name));
    for (const name of ported.flatMap((component) => Object.keys(context.classes.components[component]?.parts ?? {}))) {
      const stand = standIn(name, local, names);
      if (stand === undefined) continue;
      const merged = merges.filter((merge) => merge.part === stand).map((merge) => written(merge.tokens));
      const unit = units.find((candidate) => candidate.name === stand);
      const sequences = merged.length > 0 ? merged : [written(Object.values(unit?.segments ?? {}).flat())];
      const ours = new Set(sequences.flat().map((entry) => entry.token));
      out.push(...misordered({ classes: context.classes, parts: all, part: name, local: stand, sequences, rewrite: (token) => housed([token], {}, ours)[0], dropped }));
    }
  }
  return out;
}

export function search(sheet: Sheet, read: Read = disk, merge = MERGE, inline = inlineOracle()): Found {
  return find({ parts: walk(UI).filter(isSource), consumers: CONSUMERS.flatMap(walk).filter(isSource), read, sheet, merge, inline, react: MERGE.cn });
}

async function main(): Promise<number> {
  const found = search(await docsSheet(ROOT));
  const { open, stale } = settle(found.conflicts, ACCEPTED);
  for (const conflict of open) console.log(line(conflict));
  for (const row of stale) console.log(`verification/class-override/accepted.ts accepts ${row.token} of ${row.part} in ${row.file}, which is not a conflict now. Delete the row.`);
  if (process.argv.includes('--react')) {
    console.log("\nshadcn writes these part tokens in its .tsx, so its own render loses in the same way:");
    for (const conflict of found.asReact) console.log(line(conflict));
    console.log("\nshadcn writes these part tokens in its .tsx and React keeps them, a consumer's !important token wins in both renders, and accepted.ts says for the rest why the state does not occur:");
    for (const conflict of found.overReact) console.log(line(conflict));
  }
  const react = settle(found.overReact, OVER_REACT, KINDS);
  for (const conflict of react.open) console.log(`${line(conflict)}. shadcn writes this token in its .tsx, so React keeps it and override() drops it. Write the token in the consumer's class, or add a row to OVER_REACT.`);
  for (const row of react.stale) console.log(`verification/class-override/accepted.ts lists ${row.token} of ${row.part} in ${row.file} under OVER_REACT, which override() does not drop now. Delete the row.`);
  for (const name of found.unmerged) console.log(`not compared: ${name} is a class input that no merge call takes.`);
  const order = searchOrder();
  for (const entry of order) console.log(orderLine(entry));
  const count = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;
  console.log(
    `\nclass-override: ${count(open.length, 'conflict', 'conflicts')} in ${found.compared} consumer tokens on ${found.uses} elements, ` +
      `${found.conflicts.length - open.length} more that accepted.ts passes over, ${found.asReact.length} more where shadcn's own render loses too, ` +
      `${count(react.open.length, 'place', 'places')} where override() drops a token React keeps and ${found.overReact.length - react.open.length} more that accepted.ts passes over. ` +
      `${count(order.length, 'part', 'parts')} whose cn() order ends with another token than shadcn's stylesheet order.`,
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
