// The class tokens every part of every registry component writes, read part by part, and the
// comparison that says whether two readings give each part the same classes. The invariant test
// (style-invariant.test.ts) holds the generated ui-sdk-nova tree to the reading that was recorded
// from the source before it was rewritten in `cn-*` names: style-invariant.fixture.json.
//
//   pnpm exec tsx scripts/style-invariant.ts --record <ui folder> <commit>   write the fixture from a ui folder
//   pnpm exec tsx scripts/style-invariant.ts --port "<folder> <part>" "<why>"
//                                         take one part of the fixture from the nova tree as it is now
//
// `--port` is for a change that moves nova on purpose, such as a port of what shadcn changed. It
// rewrites the one part it names and lists it under `ported` with the reason, so a reader of the
// fixture sees every part that is no longer the reading of `source`.
import { existsSync, readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { twMerge } from 'tailwind-merge';

import { extractUnits, type Read } from '../verification/class-tokens/extract';
import { treeUiDir } from './styles';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
export const FIXTURE_PATH = 'scripts/style-invariant.fixture.json';

/** Component folder, then part or cva function, then segment (`''`, `base`, `axis=value`, `compound`): the tokens in reading order. */
export type Bags = Record<string, Record<string, Record<string, string[]>>>;

export interface Fixture {
  /** Where the reading was taken. */
  readonly source: string;
  /** The parts taken from a later nova tree with `--port`, each with why nova moved there. */
  readonly ported?: readonly { readonly part: string; readonly why: string }[];
  readonly components: Bags;
}

export const fromDisk: Read = (path) => {
  const full = join(ROOT, path);
  return existsSync(full) && statSync(full).isFile() ? readFileSync(full, 'utf8') : undefined;
};

/**
 * Reads every component folder under `uiDir`, a path from the repo root. A cva function of any
 * component is a unit of its own, so a part that calls one gets none of its tokens. A const a part
 * imports gives the part its tokens, as K6 reads it.
 */
export function readBags(uiDir: string, read: Read = fromDisk, root: string = ROOT): Bags {
  const bags: Bags = {};
  const inUi = new RegExp(`^${uiDir.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}/[^/]+/[^/]+\\.ts$`);
  for (const entry of readdirSync(join(root, uiDir), { withFileTypes: true })) {
    if (!entry.isDirectory()) continue;
    const folder = entry.name;
    const files = readdirSync(join(root, uiDir, folder))
      .filter((file) => file.endsWith('.ts') && !file.endsWith('.spec.ts') && !file.endsWith('.d.ts'))
      .sort();
    const units: Bags[string] = {};
    for (const file of files) {
      for (const unit of extractUnits(`${uiDir}/${folder}/${file}`, read, { cvaUnit: (path) => inUi.test(path) })) {
        const segments: Record<string, string[]> = units[unit.name] ?? {};
        for (const [segment, tokens] of Object.entries(unit.segments)) segments[segment] = [...(segments[segment] ?? []), ...tokens.map((token) => token.token)];
        units[unit.name] = segments;
      }
    }
    bags[folder] = units;
  }
  return bags;
}

const merged = new Map<string, boolean>();
/**
 * Whether the order of `a` and `b` in one class list can change what `cn()` returns: tailwind-merge
 * drops one of them in one order at least. `text-sm leading-5` keeps both and `leading-5 text-sm`
 * drops the line height, so that pair is ordered.
 */
export function ordered(a: string, b: string): boolean {
  if (a === b) return false;
  const key = a < b ? `${a} ${b}` : `${b} ${a}`;
  let found = merged.get(key);
  if (found === undefined) {
    found = twMerge(`${a} ${b}`).split(' ').length < 2 || twMerge(`${b} ${a}`).split(' ').length < 2;
    merged.set(key, found);
  }
  return found;
}

const count = (tokens: readonly string[]) => {
  const counts = new Map<string, number>();
  for (const token of tokens) counts.set(token, (counts.get(token) ?? 0) + 1);
  return counts;
};

/**
 * What differs between two readings of one segment. The tokens must be the same, counted. Their
 * order may differ, except for two tokens that `ordered` names: those must come in the same order,
 * because `cn()` and `override()` let the later one win.
 */
export function differences(before: readonly string[], after: readonly string[]): string[] {
  const found: string[] = [];
  const [was, is] = [count(before), count(after)];
  const lost = [...was].flatMap(([token, times]) => (times > (is.get(token) ?? 0) ? [`${token}${times - (is.get(token) ?? 0) > 1 ? ` x${times - (is.get(token) ?? 0)}` : ''}`] : []));
  const gained = [...is].flatMap(([token, times]) => (times > (was.get(token) ?? 0) ? [`${token}${times - (was.get(token) ?? 0) > 1 ? ` x${times - (was.get(token) ?? 0)}` : ''}`] : []));
  if (lost.length) found.push(`lost ${lost.join(' ')}`);
  if (gained.length) found.push(`gained ${gained.join(' ')}`);
  if (found.length) return found;
  // Same tokens: every ordered pair keeps its order. A token written twice is judged by its last place.
  const [wasAt, isAt] = [new Map(before.map((token, index) => [token, index])), new Map(after.map((token, index) => [token, index]))];
  const distinct = [...wasAt.keys()];
  for (let i = 0; i < distinct.length; i++) {
    for (let j = i + 1; j < distinct.length; j++) {
      const [a, b] = [distinct[i]!, distinct[j]!];
      if (!ordered(a, b)) continue;
      if (wasAt.get(a)! < wasAt.get(b)! !== isAt.get(a)! < isAt.get(b)!) found.push(`${a} and ${b} changed places, and cn() lets the later one win`);
    }
  }
  return found;
}

/** Every difference between two readings, one line each, with the component, the part and the segment. */
export function compareBags(before: Bags, after: Bags): string[] {
  const found: string[] = [];
  for (const folder of new Set([...Object.keys(before), ...Object.keys(after)])) {
    const [was, is] = [before[folder], after[folder]];
    if (!was || !is) {
      found.push(`${folder}: ${was ? 'is gone' : 'is new'}`);
      continue;
    }
    for (const unit of new Set([...Object.keys(was), ...Object.keys(is)])) {
      for (const segment of new Set([...Object.keys(was[unit] ?? {}), ...Object.keys(is[unit] ?? {})])) {
        const where = `${folder} ${unit}${segment ? ` ${segment}` : ''}`;
        for (const line of differences(was[unit]?.[segment] ?? [], is[unit]?.[segment] ?? [])) found.push(`${where}: ${line}`);
      }
    }
  }
  return found;
}

/** The fixture with one part, `<folder> <part>`, as `now` reads it. Throws when neither reading has the part. */
export function port(fixture: Fixture, now: Bags, part: string, why: string): Fixture {
  const [folder, unit] = part.split(' ');
  const read = folder && unit ? now[folder]?.[unit] : undefined;
  if (!folder || !unit || (read === undefined && fixture.components[folder]?.[unit] === undefined)) throw new Error(`no part "${part}": name it as "<folder> <part>", such as "command CommandEmpty".`);
  const { [unit]: _gone, ...others } = fixture.components[folder] ?? {};
  return {
    source: fixture.source,
    ported: [...(fixture.ported ?? []).filter((entry) => entry.part !== part), { part, why }],
    components: { ...fixture.components, [folder]: read === undefined ? others : { ...fixture.components[folder], [unit]: read } },
  };
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const [flag, uiDir, source] = process.argv.slice(2);
  if (flag === '--port' && uiDir && source) {
    const fixture = port(JSON.parse(readFileSync(join(ROOT, FIXTURE_PATH), 'utf8')) as Fixture, readBags(treeUiDir('nova')), uiDir, source);
    writeFileSync(join(ROOT, FIXTURE_PATH), `${JSON.stringify(fixture, null, 1)}\n`);
    console.log(`wrote ${FIXTURE_PATH}: ${uiDir} is now the reading of the nova tree. ${fixture.ported!.length} parts are ported.`);
    process.exit(0);
  }
  if (flag !== '--record' || !uiDir || !source) {
    console.log('usage: tsx scripts/style-invariant.ts --record <ui folder from the repo root> <where the reading is taken, such as "main at a5cf2e7">\n       tsx scripts/style-invariant.ts --port "<folder> <part>" "<why nova moved>"');
    process.exit(2);
  }
  const fixture: Fixture = { source, components: readBags(uiDir) };
  writeFileSync(join(ROOT, FIXTURE_PATH), `${JSON.stringify(fixture, null, 1)}\n`);
  const units = Object.values(fixture.components).flatMap((component) => Object.values(component));
  console.log(`wrote ${FIXTURE_PATH}: ${Object.keys(fixture.components).length} components, ${units.length} parts and cva functions, ${units.flatMap((unit) => Object.values(unit)).flat().length} tokens, from ${source}`);
}
