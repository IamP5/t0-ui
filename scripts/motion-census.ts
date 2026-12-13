// The census of motion: for every part of every folder that ports a shadcn name, the transition
// and motion tokens the part has in each of the eight styles, and whether each is written in the
// source or comes from the rule of a `cn-*` name. verification/motion/census.json holds it, and
// scripts/motion-census.test.ts fails when the file is not what this script writes.
//
//   pnpm exec tsx scripts/motion-census.ts            write verification/motion/census.json
//   pnpm exec tsx scripts/motion-census.ts --check    exit 1 when the file is not current, and write nothing
//   pnpm exec tsx scripts/motion-census.ts <folder>   print the rows of one folder, of any folder under src/ui
//
// It is run by hand, because it writes a file that is checked in. Run it after a change of a
// motion or transition token in projects/registry/src/ui, and after a run of a generator that
// writes the style files.
//
// Why it exists. A part gets its tokens from two places: the string it writes, and the rule its
// `cn-*` name has in a style file, which differs by style. The conventions read the source, so
// they cannot see a `transition-colors` that a rule adds beside a `motion-press` of the source.
// Both set `transition`, one of the two loses, and which one depends on the order of two rules in
// the stylesheet. So before a motion utility is added to a part, read the part's rows here.
//
// How a row is found. The tokens of a part in a style are read from the tree of that style
// (projects/registry/styles/ui-sdk-<style>/ui), which is what ships. A token of the tree that the
// source writes is `from: "source"`. Any other came from a rule: `names` holds the `cn-*` names of
// the part whose rule in that style has the token (`createStyleMap` of scripts/styles.ts).
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import ts from 'typescript';

import { extractUnits, type Read } from '../verification/class-tokens/extract';
import { readingSource } from '../verification/ui-dir';
import { LIST_OWNERS, SELF_TRANSITIONING, TRANSITION_UTILITY, tailwindToken } from './conventions';
import { fromDisk } from './style-invariant';
import { KEPT } from './style-transform';
import { ensureTrees, readStyleMap } from './style-trees';
import { SOURCE_UI_DIR, STYLES, treeUiDir, type StyleName } from './styles';
import { folderFor, readLocals, readMap } from './verify';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
export const CENSUS_PATH = 'verification/motion/census.json';

// ---- Which tokens the census lists ---------------------------------------------------------

export type Kind = 'driver' | 'list owner' | 'motion' | 'transition' | 'timing' | 'animation' | 'variable' | 'state';

/** What each kind is, as the file says it to its reader. */
export const KINDS: Readonly<Record<Kind, string>> = {
  driver: `One of ${SELF_TRANSITIONING.join(', ')}. It writes \`transition\` for every property the motion layer moves, so no transition utility may stand beside it.`,
  'list owner': `One of ${LIST_OWNERS.join(', ')}. It writes the transition of the properties it moves, so no transition utility may stand beside it.`,
  motion: 'Any other motion-* utility. It says what moves, or animates by itself, and writes no `transition`.',
  transition: 'A utility that sets `transition` or its property list: transition, transition-colors, transition-[...], transition-none, or an arbitrary [transition:...].',
  timing: 'duration-*, delay-* or ease-*. It times the transition of the part, whoever wrote that.',
  animation: 'A keyframe animation: animate-*, shimmer, or an arbitrary [animation:...].',
  variable: 'An arbitrary property that sets a --motion-* variable, such as [--motion-slide-distance:2.5rem].',
  state: 'Any other token under data-starting-style or data-ending-style: what the part is before it enters and after it leaves.',
};

const unmarked = (utility: string) => utility.replace(/^!|!$/g, '');

/** The kind of a class token, or `undefined` for a token the census does not list. */
export function kindOf(token: string): Kind | undefined {
  const { variants, utility: written } = tailwindToken(token);
  const utility = unmarked(written);
  if (SELF_TRANSITIONING.includes(utility)) return 'driver';
  if (LIST_OWNERS.includes(utility)) return 'list owner';
  if (/^-?motion-/.test(utility)) return 'motion';
  if (TRANSITION_UTILITY.test(utility) || /^\[transition(-property)?:/.test(utility)) return 'transition';
  if (/^(duration|delay|ease)-/.test(utility) || /^\[(transition|animation)-(duration|delay|timing-function):/.test(utility)) return 'timing';
  if (/^animate-/.test(utility) || utility === 'shimmer' || /^\[animation(-name)?:/.test(utility)) return 'animation';
  if (/^\[--motion-/.test(utility)) return 'variable';
  if (variants.some((variant) => /^(data-starting-style|data-ending-style)$/.test(variant) || /^data-\[(starting|ending)-style/.test(variant))) return 'state';
  return undefined;
}

/** A `cn-*` name a style writes out: every one but the hooks of the menu color, which stay classes. */
const isName = (token: string) => /^cn-[a-z0-9-]+$/.test(token) && !KEPT.has(token);

// ---- The parts, as the source and as each tree has them ------------------------------------

export interface Unit {
  readonly kind: 'part' | 'cva' | 'loose';
  /** `''` for a part, and `base`, `axis=value` and `compound` for a cva function: the tokens in reading order. */
  readonly segments: Readonly<Record<string, readonly string[]>>;
}
/** Component folder, then part or cva function. */
export type Units = Readonly<Record<string, Readonly<Record<string, Unit>>>>;

const sourceFiles = (root: string, uiDir: string, folder: string) =>
  readdirSync(join(root, uiDir, folder))
    .filter((file) => file.endsWith('.ts') && !file.endsWith('.spec.ts') && !file.endsWith('.d.ts'))
    .sort();

const folders = (root: string, uiDir: string) =>
  readdirSync(join(root, uiDir), { withFileTypes: true })
    .filter((entry) => entry.isDirectory())
    .map((entry) => entry.name)
    .sort();

/**
 * Every part and cva function under `uiDir`, read as `readBags` of scripts/style-invariant.ts
 * reads them: a cva function is a unit of its own, and a part that calls one gets none of its
 * tokens. `carried` says which functions a part calls.
 */
export function readUnits(uiDir: string, read: Read = fromDisk, root: string = ROOT): Units {
  const inUi = new RegExp(`^${uiDir.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}/[^/]+/[^/]+\\.ts$`);
  const all: Record<string, Record<string, Unit>> = {};
  for (const folder of folders(root, uiDir)) {
    const units: Record<string, { kind: Unit['kind']; segments: Record<string, string[]> }> = {};
    for (const file of sourceFiles(root, uiDir, folder)) {
      for (const unit of extractUnits(`${uiDir}/${folder}/${file}`, read, { cvaUnit: (path) => inUi.test(path) })) {
        const held = (units[unit.name] ??= { kind: unit.kind, segments: {} });
        for (const [segment, tokens] of Object.entries(unit.segments)) held.segments[segment] = [...(held.segments[segment] ?? []), ...tokens.map((token) => token.token)];
      }
    }
    all[folder] = units;
  }
  return all;
}

/**
 * For each part, as `<folder> <part>`, the units whose tokens its element carries beside its own:
 * the cva functions it calls and the parts of this registry it names in `hostDirectives`, such as
 * ButtonStyle, and what those carry in turn. Read from the source, which is one for every style.
 */
export function carried(units: Units, uiDir: string = SOURCE_UI_DIR, root: string = ROOT): Record<string, string[]> {
  const direct = new Map<string, Set<string>>();
  for (const folder of Object.keys(units)) {
    for (const file of sourceFiles(root, uiDir, folder)) {
      const source = ts.createSourceFile(file, readFileSync(join(root, uiDir, folder, file), 'utf8'), ts.ScriptTarget.Latest, true);
      // Local name to the folder and the exported name it stands for.
      const imported = new Map<string, readonly [folder: string, name: string]>();
      for (const statement of source.statements) {
        if (!ts.isImportDeclaration(statement) || !ts.isStringLiteral(statement.moduleSpecifier)) continue;
        const spec = statement.moduleSpecifier.text;
        const from = /^(?:@\/components\/ui\/|\.\.\/)([a-z0-9-]+)\//.exec(spec)?.[1] ?? (spec.startsWith('./') ? folder : undefined);
        const named = statement.importClause?.namedBindings;
        if (from === undefined || !named || !ts.isNamedImports(named)) continue;
        for (const element of named.elements) imported.set(element.name.text, [from, (element.propertyName ?? element.name).text]);
      }
      const target = (name: string) => {
        const [inFolder, as] = imported.get(name) ?? [folder, name];
        const unit = units[inFolder]?.[as];
        return unit ? { key: `${inFolder} ${as}`, unit } : undefined;
      };
      for (const statement of source.statements) {
        if (!ts.isClassDeclaration(statement) || !statement.name) continue;
        const key = `${folder} ${statement.name.text}`;
        const found = direct.get(key) ?? new Set<string>();
        const visit = (node: ts.Node, inHostDirectives: boolean): void => {
          if (ts.isIdentifier(node)) {
            const named = target(node.text);
            const called = ts.isCallExpression(node.parent) && node.parent.expression === node;
            if (named && named.key !== key && ((named.unit.kind === 'cva' && called) || (named.unit.kind === 'part' && inHostDirectives))) found.add(named.key);
          }
          const entering = inHostDirectives || (ts.isPropertyAssignment(node) && node.name.getText() === 'hostDirectives');
          node.forEachChild((child) => visit(child, entering));
        };
        for (const decorator of ts.getDecorators(statement) ?? []) visit(decorator, false);
        for (const member of statement.members) visit(member, false);
        if (found.size) direct.set(key, found);
      }
    }
  }
  const all: Record<string, string[]> = {};
  for (const key of [...direct.keys()].sort()) {
    const reached = new Set<string>();
    const walk = (from: string): void => {
      for (const next of direct.get(from) ?? []) {
        if (next === key || reached.has(next)) continue;
        reached.add(next);
        walk(next);
      }
    };
    walk(key);
    all[key] = [...reached].sort();
  }
  return all;
}

// ---- The rows ------------------------------------------------------------------------------

export interface Row {
  readonly token: string;
  readonly kind: Kind;
  /**
   * `source`: the part writes it. `rule`: the rule of each of `names` has it, and the part does
   * not write it. `source and rule`: both, and the tree holds it once.
   */
  readonly from: 'source' | 'rule' | 'source and rule';
  /** The `cn-*` names of the part whose rule has the token, in the styles of this row. */
  readonly names?: readonly string[];
  /** The styles the row holds in, in the order of the style picker, or `all`. */
  readonly styles: 'all' | readonly StyleName[];
  /**
   * True for a token a rule has and the tree does not: a token of the source set the same
   * property and won, as tailwind-merge decides. It is listed because the rule still says what the
   * style means the part to do.
   */
  readonly dropped?: true;
}

/** One case of a transition beside a utility that writes its own, in the styles it is found in. */
export interface Beside {
  /** `<folder> <part or cva function>`: `<transition> (<where>) beside <utility> (<where>)`. */
  readonly line: string;
  readonly styles: 'all' | readonly StyleName[];
}

export interface Census {
  readonly about: readonly string[];
  readonly kinds: Readonly<Record<Kind, string>>;
  readonly styles: readonly StyleName[];
  /** Folder, then `<part>` or `<cva function> <segment>`, then its rows. A part with no row has no such token in any style. */
  readonly components: Readonly<Record<string, Readonly<Record<string, readonly Row[]>>>>;
  /** `<folder> <part>` to the units whose tokens its element carries too. */
  readonly carries: Readonly<Record<string, readonly string[]>>;
  /** Every case in the folders of `components`. scripts/motion-census.test.ts holds the list of all folders. */
  readonly beside: readonly Beside[];
}

const ABOUT: readonly string[] = [
  'The transition and motion tokens of every part of every folder that ports a shadcn name, in each of the eight styles. scripts/motion-census.ts writes this file, and scripts/motion-census.test.ts fails when it is not current. Do not edit it.',
  'Read the rows of a part before you add a motion utility to it. `from` says where a token is written: `source` is the string of the part in projects/registry/src/ui, and `rule` is the rule of the `cn-*` names in `names`, in projects/registry/src/styles/style-<style>.css, for the styles in `styles`.',
  'A part whose rows hold a `transition` from a rule must not get a driver or a list owner in the source: the two would both set `transition`. To change what such a part transitions, write an explicit transition-[...] with duration-motion-* and ease-motion-* in the source, which replaces the token of the rule in the tree, and record it in `classDifferences` of the meta.json.',
  'A row with `dropped` is a token a rule has and the tree does not, because the source set the same property. A part with no row has no such token in any style.',
  'A cva function is listed by segment: `base`, `<axis>=<value>` and `compound`. `carries` names, for a part, the cva functions it calls and the parts it hosts, whose tokens are on the same element. `beside` lists every transition that stands beside a driver or a list owner today, on one element.',
];

const inStyles = (styles: readonly StyleName[]): 'all' | readonly StyleName[] => (styles.length === STYLES.length ? 'all' : STYLES.filter((style) => styles.includes(style)));

interface Origin {
  readonly from: Row['from'];
  readonly names: readonly string[];
}

/** Where a token of a tree segment comes from, given the same segment of the source. */
function originOf(token: string, sourceTokens: readonly string[], rules: ReadonlyMap<string, readonly string[]>): Origin | undefined {
  const written = sourceTokens.includes(token);
  const names = [...new Set(sourceTokens.filter((name) => isName(name) && rules.get(name)?.includes(token)))];
  if (!written && names.length === 0) return undefined;
  return { from: written ? (names.length ? 'source and rule' : 'source') : 'rule', names };
}

const segmentKey = (unit: string, segment: string) => (segment ? `${unit} ${segment}` : unit);

export interface Readings {
  readonly source: Units;
  readonly trees: Readonly<Record<StyleName, Units>>;
  readonly rules: Readonly<Record<StyleName, ReadonlyMap<string, readonly string[]>>>;
}

/** Reads the source, the eight trees and the eight style files. The trees must be in step: `ensureTrees()`. */
export function readAll(root: string = ROOT): Readings {
  const each = <T>(read: (style: StyleName) => T) => Object.fromEntries(STYLES.map((style) => [style, read(style)])) as Record<StyleName, T>;
  return {
    source: readUnits(SOURCE_UI_DIR, readingSource(fromDisk), root),
    trees: each((style) => readUnits(treeUiDir(style), fromDisk, root)),
    rules: each((style) => readStyleMap(style, root)),
  };
}

/** The rows of one folder: `<part>` or `<cva function> <segment>` to its rows. */
export function rowsOf(folder: string, { source, trees, rules }: Readings): Record<string, Row[]> {
  const result: Record<string, Row[]> = {};
  for (const [name, unit] of Object.entries(source[folder] ?? {})) {
    for (const [segment, sourceTokens] of Object.entries(unit.segments)) {
      const rows = new Map<string, { row: Omit<Row, 'styles'>; styles: StyleName[] }>();
      const add = (style: StyleName, row: Omit<Row, 'styles'>) => {
        const key = JSON.stringify([row.token, row.from, row.names ?? [], row.dropped ?? false]);
        const held = rows.get(key) ?? { row, styles: [] };
        held.styles.push(style);
        rows.set(key, held);
      };
      for (const style of STYLES) {
        const tree = trees[style][folder]?.[name]?.segments[segment];
        if (tree === undefined) throw new Error(`${treeUiDir(style)}/${folder} has no ${segmentKey(name, segment)}, which ${SOURCE_UI_DIR}/${folder} has. Run pnpm gen.`);
        for (const token of new Set(tree)) {
          const kind = kindOf(token);
          if (kind === undefined) continue;
          const origin = originOf(token, sourceTokens, rules[style]);
          if (!origin) throw new Error(`${folder} ${segmentKey(name, segment)} has ${token} in the tree of ${style}, and neither its source nor a rule of its names has it. Run pnpm gen.`);
          add(style, { token, kind, from: origin.from, ...(origin.names.length ? { names: origin.names } : {}) });
        }
        for (const cn of new Set(sourceTokens.filter(isName))) {
          for (const token of new Set(rules[style].get(cn) ?? [])) {
            const kind = kindOf(token);
            if (kind === undefined || tree.includes(token)) continue;
            add(style, { token, kind, from: 'rule', names: [cn], dropped: true });
          }
        }
      }
      result[segmentKey(name, segment)] = [...rows.values()].map(({ row, styles }) => ({ ...row, styles: inStyles(styles) }));
    }
  }
  return result;
}

// ---- A transition beside a utility that writes its own -------------------------------------

interface Placed {
  readonly unit: string;
  readonly segment: string;
  readonly token: string;
  readonly origin: string;
}

const axisOf = (segment: string) => (segment.includes('=') ? segment.slice(0, segment.indexOf('=')) : undefined);
/** Whether two segments can be on one element: two values of one axis of one cva function cannot. */
const together = (a: Placed, b: Placed) => a.unit !== b.unit || a.segment === b.segment || axisOf(a.segment) === undefined || axisOf(b.segment) === undefined || axisOf(a.segment) !== axisOf(b.segment);

const owns = (token: string) => {
  const kind = kindOf(token);
  return kind === 'driver' || kind === 'list owner';
};

/**
 * Every case, in the tree of one style, of a transition on the element of a driver or a list
 * owner: `<folder> <part>: <transition> (<where>) beside <utility> (<where>)`. A case inside one
 * part or one cva function is told there. A case between a part and a unit it carries is told at
 * the part.
 */
export function besideIn(style: StyleName, { source, trees, rules }: Readings, carries: Readonly<Record<string, readonly string[]>>, only?: ReadonlySet<string>): string[] {
  const tree = trees[style];
  const placed = (key: string): Placed[] => {
    const [folder, name] = key.split(' ') as [string, string];
    return Object.entries(tree[folder]?.[name]?.segments ?? {}).flatMap(([segment, tokens]) =>
      [...new Set(tokens)]
        .filter((token) => owns(token) || kindOf(token) === 'transition')
        .map((token) => {
          const origin = originOf(token, source[folder]?.[name]?.segments[segment] ?? [], rules[style]);
          const from = !origin ? 'the tree' : origin.from === 'source' ? 'the source' : `${origin.from === 'rule' ? '' : 'the source and '}the rule of ${origin.names.join(' and ')}`;
          return { unit: key, segment, token, origin: from };
        }),
    );
  };
  const tell = (at: string, token: Placed) => `${token.token} (${[token.unit === at ? '' : token.unit, token.segment].filter(Boolean).join(' ')}${token.unit === at && !token.segment ? '' : ', '}${token.origin})`;
  const found: string[] = [];
  for (const folder of Object.keys(tree)) {
    if (only && !only.has(folder)) continue;
    for (const name of Object.keys(tree[folder]!)) {
      const key = `${folder} ${name}`;
      const all = [key, ...(carries[key] ?? [])].flatMap(placed);
      for (const transition of all.filter((token) => kindOf(token.token) === 'transition')) {
        for (const owner of all.filter((token) => owns(token.token))) {
          // A case inside a carried unit is told at that unit.
          if (transition.unit !== key && owner.unit !== key) continue;
          if (!together(transition, owner)) continue;
          found.push(`${key}: ${tell(key, transition)} beside ${tell(key, owner)}`);
        }
      }
    }
  }
  return found;
}

/** The cases of every style, each line once with the styles it is found in. */
export function beside(readings: Readings, carries: Readonly<Record<string, readonly string[]>>, only?: ReadonlySet<string>): Beside[] {
  const styles = new Map<string, StyleName[]>();
  for (const style of STYLES) for (const line of besideIn(style, readings, carries, only)) styles.set(line, [...(styles.get(line) ?? []), style]);
  return [...styles].map(([line, found]) => ({ line, styles: inStyles(found) })).sort((a, b) => a.line.localeCompare(b.line));
}

// ---- The file ------------------------------------------------------------------------------

/** The folders that port a shadcn name, sorted. */
export function shadcnFolders(root: string = ROOT): string[] {
  const locals = readLocals(root);
  return [...new Set(Object.keys(readMap(root).components).flatMap((name) => folderFor(name, locals) ?? []))].sort();
}

export function buildCensus(readings: Readings = readAll(), root: string = ROOT): Census {
  const listed = shadcnFolders(root);
  const carries = carried(readings.source, SOURCE_UI_DIR, root);
  const inListed = (key: string) => listed.includes(key.split(' ')[0]!);
  return {
    about: ABOUT,
    kinds: KINDS,
    styles: STYLES,
    components: Object.fromEntries(listed.map((folder) => [folder, rowsOf(folder, readings)])),
    carries: Object.fromEntries(Object.entries(carries).filter(([key]) => inListed(key))),
    beside: beside(readings, carries, new Set(listed)),
  };
}

/** The file as it is written: one row per line, so a change of one token is a change of one line. */
export function render(census: Census): string {
  const lines: string[] = ['{'];
  const list = (key: string, values: readonly unknown[], last = false) => {
    lines.push(` ${JSON.stringify(key)}: [`, ...values.map((value, index) => `  ${JSON.stringify(value)}${index < values.length - 1 ? ',' : ''}`), ` ]${last ? '' : ','}`);
  };
  list('about', census.about);
  lines.push(` "kinds": {`, ...Object.entries(census.kinds).map(([kind, what], index, all) => `  ${JSON.stringify(kind)}: ${JSON.stringify(what)}${index < all.length - 1 ? ',' : ''}`), ' },');
  lines.push(` "styles": ${JSON.stringify(census.styles)},`);
  lines.push(' "components": {');
  const componentNames = Object.keys(census.components);
  componentNames.forEach((folder, at) => {
    lines.push(`  ${JSON.stringify(folder)}: {`);
    const parts = Object.entries(census.components[folder]!);
    parts.forEach(([part, rows], index) => {
      const end = index < parts.length - 1 ? ',' : '';
      if (rows.length === 0) lines.push(`   ${JSON.stringify(part)}: []${end}`);
      else lines.push(`   ${JSON.stringify(part)}: [`, ...rows.map((row, i) => `    ${JSON.stringify(row)}${i < rows.length - 1 ? ',' : ''}`), `   ]${end}`);
    });
    lines.push(`  }${at < componentNames.length - 1 ? ',' : ''}`);
  });
  lines.push(' },');
  lines.push(' "carries": {', ...Object.entries(census.carries).map(([part, units], index, all) => `  ${JSON.stringify(part)}: ${JSON.stringify(units)}${index < all.length - 1 ? ',' : ''}`), ' },');
  list('beside', census.beside, true);
  lines.push('}');
  return `${lines.join('\n')}\n`;
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const [argument] = process.argv.slice(2);
  ensureTrees();
  const readings = readAll();
  if (argument && argument !== '--check') {
    if (!readings.source[argument]) {
      console.error(`${SOURCE_UI_DIR} has no folder ${argument}.`);
      process.exit(2);
    }
    const carries = carried(readings.source);
    for (const [part, rows] of Object.entries(rowsOf(argument, readings))) {
      const with_ = carries[`${argument} ${part}`];
      console.log(`${part}${with_ ? `, which carries ${with_.join(', ')}` : ''}${rows.length ? '' : ': no transition or motion token'}`);
      for (const row of rows) console.log(`  ${row.dropped ? 'dropped ' : ''}${row.token}  [${row.kind}]  from the ${row.from}${row.names ? ` of ${row.names.join(', ')}` : ''}  in ${row.styles === 'all' ? 'every style' : row.styles.join(', ')}`);
    }
    for (const found of beside(readings, carries, new Set([argument]))) console.log(`BESIDE ${found.line}  in ${found.styles === 'all' ? 'every style' : found.styles.join(', ')}`);
    process.exit(0);
  }
  const text = render(buildCensus(readings));
  const path = join(ROOT, CENSUS_PATH);
  const current = existsSync(path) && readFileSync(path, 'utf8') === text;
  if (argument === '--check') {
    console.log(current ? `${CENSUS_PATH} is current.` : `${CENSUS_PATH} is not what scripts/motion-census.ts writes. Run pnpm exec tsx scripts/motion-census.ts.`);
    process.exit(current ? 0 : 1);
  }
  if (!current) {
    mkdirSync(dirname(path), { recursive: true });
    writeFileSync(path, text);
  }
  const census = JSON.parse(text) as Census;
  const parts = Object.values(census.components).flatMap((component) => Object.values(component));
  console.log(
    `${current ? 'kept' : 'wrote'} ${CENSUS_PATH}: ${Object.keys(census.components).length} folders, ${parts.length} parts and cva segments, ${parts.filter((rows) => rows.length).length} with a row, ${parts.flat().length} rows, ${census.beside.length} cases of a transition beside a utility that writes its own.`,
  );
}
