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
//
// Which element a token is on. A component writes classes on its own element and on the elements of
// its template, and two tokens only meet on one element. So each class position is followed from
// where it starts: the host binding, or a member or attribute of the template. What it reaches, the
// tokens and the cva functions it calls, is on that element.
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
  'list owner': `One of ${LIST_OWNERS.join(', ')}. It writes the transition of the properties it moves, so no transition utility may stand beside it, and no driver but beside motion-follow.`,
  motion: 'Any other motion-* utility. Most say only what moves, and none writes a `transition` for a driver to replace.',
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
  /** For each token, where it is written, as `Token.where` of the extractor names it. A template adds the line, which tells its elements apart. */
  readonly places: ReadonlyMap<string, ReadonlySet<string>>;
}
/** Component folder, then part or cva function. */
export type Units = Readonly<Record<string, Readonly<Record<string, Unit>>>>;

/** How the extractor begins the place of a token in a template. */
const TEMPLATE = 'the template of ';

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
 * tokens. `elementsOf` says which functions a part calls.
 */
export function readUnits(uiDir: string, read: Read = fromDisk, root: string = ROOT): Units {
  const inUi = new RegExp(`^${uiDir.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}/[^/]+/[^/]+\\.ts$`);
  const all: Record<string, Record<string, Unit>> = {};
  for (const folder of folders(root, uiDir)) {
    const units: Record<string, { kind: Unit['kind']; segments: Record<string, string[]>; places: Map<string, Set<string>> }> = {};
    for (const file of sourceFiles(root, uiDir, folder)) {
      for (const unit of extractUnits(`${uiDir}/${folder}/${file}`, read, { cvaUnit: (path) => inUi.test(path) })) {
        const held = (units[unit.name] ??= { kind: unit.kind, segments: {}, places: new Map() });
        for (const [segment, tokens] of Object.entries(unit.segments)) {
          held.segments[segment] = [...(held.segments[segment] ?? []), ...tokens.map((token) => token.token)];
          for (const token of tokens) {
            const place = token.where.startsWith(TEMPLATE) ? `${token.where}, ${token.file}:${token.line}` : token.where;
            held.places.set(token.token, (held.places.get(token.token) ?? new Set()).add(place));
          }
        }
      }
    }
    all[folder] = units;
  }
  return all;
}

/** One element a part writes classes on. */
export interface Element {
  /** `''` for the element the part is on. For an element of its template, the member that holds its classes. */
  readonly name: string;
  /** The places, as `Unit.places` names them, whose tokens are on the element. */
  readonly places: ReadonlySet<string>;
  /** The units whose tokens are on it too: the cva functions it calls and, on the own element, the parts in `hostDirectives`. With what those carry in turn. */
  readonly units: readonly string[];
}
/** `<folder> <part>` to its elements, the own one first. A cva function has none. */
export type Elements = Readonly<Record<string, readonly Element[]>>;

/** Reads the elements of every part from the source, which is one for every style. */
export function elementsOf(units: Units, uiDir: string = SOURCE_UI_DIR, root: string = ROOT): Elements {
  const direct: Record<string, { name: string; places: Set<string>; units: Set<string> }[]> = {};
  for (const folder of Object.keys(units)) {
    for (const file of sourceFiles(root, uiDir, folder)) {
      const source = ts.createSourceFile(file, readFileSync(join(root, uiDir, folder, file), 'utf8'), ts.ScriptTarget.Latest, true);
      // Local name to the folder and the exported name it stands for. The folder is '' outside `uiDir`.
      const imported = new Map<string, readonly [folder: string, name: string]>();
      const declared = new Map<string, ts.Node>();
      for (const statement of source.statements) {
        if (ts.isFunctionDeclaration(statement) && statement.name) declared.set(statement.name.text, statement);
        if (ts.isVariableStatement(statement)) for (const declaration of statement.declarationList.declarations) declared.set(declaration.name.getText(), declaration);
        if (!ts.isImportDeclaration(statement) || !ts.isStringLiteral(statement.moduleSpecifier)) continue;
        const spec = statement.moduleSpecifier.text;
        const from = /^(?:@\/components\/ui\/|\.\.\/)([a-z0-9-]+)\//.exec(spec)?.[1] ?? (spec.startsWith('./') ? folder : '');
        const named = statement.importClause?.namedBindings;
        if (!named || !ts.isNamedImports(named)) continue;
        for (const element of named.elements) imported.set(element.name.text, [from, (element.propertyName ?? element.name).text]);
      }
      const target = (name: string) => {
        const [inFolder, as] = imported.get(name) ?? [folder, name];
        const unit = units[inFolder]?.[as];
        return unit ? { key: `${inFolder} ${as}`, kind: unit.kind } : undefined;
      };
      for (const statement of source.statements) {
        if (!ts.isClassDeclaration(statement) || !statement.name) continue;
        const part = statement.name.text;
        const members = new Map(statement.members.flatMap((member) => (member.name ? [[member.name.getText(), member] as const] : [])));
        /** Adds to `element` the members, the consts and the cva functions that `node` names, and what those name. */
        const follow = (node: ts.Node, element: (typeof direct)[string][number]): void => {
          if (ts.isPropertyAccessExpression(node) && node.expression.kind === ts.SyntaxKind.ThisKeyword) return member(node.name.text, element);
          if (ts.isPropertyAccessExpression(node)) return follow(node.expression, element);
          if (ts.isIdentifier(node)) {
            const named = target(node.text);
            if (named?.kind === 'cva') return void element.units.add(named.key);
            const name = imported.get(node.text)?.[1] ?? node.text;
            const declaration = declared.get(node.text);
            if ((!declaration && !imported.has(node.text)) || element.places.has(name)) return;
            element.places.add(name).add(`${name}()`);
            return declaration && follow(declaration, element);
          }
          node.forEachChild((child) => follow(child, element));
        };
        const member = (name: string, element: (typeof direct)[string][number]): void => {
          const found = members.get(name);
          const place = `${part}.${name}`;
          if (!found || element.places.has(place)) return;
          element.places.add(place);
          found.forEachChild((child) => follow(child, element));
        };
        const own = { name: '', places: new Set([`host of ${part}`]), units: new Set<string>() };
        for (const decorator of ts.getDecorators(statement) ?? []) {
          const config = ts.isCallExpression(decorator.expression) ? decorator.expression.arguments[0] : undefined;
          if (!config || !ts.isObjectLiteralExpression(config)) continue;
          for (const property of config.properties) {
            if (!ts.isPropertyAssignment(property)) continue;
            if (property.name.getText() === 'host' && ts.isObjectLiteralExpression(property.initializer)) {
              for (const binding of property.initializer.properties) {
                if (!ts.isPropertyAssignment(binding) || !/^\W?(\[(attr\.)?class\])\W?$/.test(binding.name.getText())) continue;
                for (const [name] of binding.initializer.getText().matchAll(/[\w$]+/g)) member(name, own);
              }
            }
            if (property.name.getText() === 'hostDirectives') {
              const visit = (node: ts.Node): void => {
                const hosted = ts.isIdentifier(node) ? target(node.text) : undefined;
                if (hosted?.kind === 'part') own.units.add(hosted.key);
                node.forEachChild(visit);
              };
              visit(property.initializer);
            }
          }
        }
        // The members the host binding does not reach: each holds the classes of an element of the
        // template, but for one that another of them reads, which is part of that one.
        const rest = [...members.keys()].filter((name) => !own.places.has(`${part}.${name}`)).map((name) => {
          const element = { name, places: new Set<string>(), units: new Set<string>() };
          member(name, element);
          return element;
        });
        const roots = rest.filter((element) => !rest.some((other) => other !== element && other.places.has(`${part}.${element.name}`)));
        direct[`${folder} ${part}`] = [own, ...roots];
      }
    }
  }
  return Object.fromEntries(
    Object.entries(direct).map(([key, elements]) => [
      key,
      elements.map((element) => {
        const reached = new Set<string>();
        const walk = (next: string): void => {
          if (next === key || reached.has(next)) return;
          reached.add(next);
          direct[next]?.[0]!.units.forEach(walk);
        };
        element.units.forEach(walk);
        return { name: element.name, places: element.places, units: [...reached].sort() };
      }),
    ]),
  );
}

/** Whether a token of `unit` is on `element`. A place that no element reaches counts as the own element, so nothing is left out. */
function isOn(element: Element, unit: Unit, token: string, elements: readonly Element[]): boolean {
  return [...(unit.places.get(token) ?? [])].some(
    (place) => element.places.has(place) || (element.name === '' && !place.startsWith(TEMPLATE) && !elements.some((other) => other.places.has(place))),
  );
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
  /** True for a token that is on an element of the part's template and not on the part's own element. */
  readonly inside?: true;
}

/** One case of a transition beside a utility that writes its own, in the styles it is found in. */
export interface Beside {
  /** `<folder> <part or cva function>`: `<transition> (<where>) beside <utility> (<where>)`. For an element of the template, the part is followed by `[<member>]`. */
  readonly line: string;
  readonly styles: 'all' | readonly StyleName[];
}

export interface Census {
  readonly about: readonly string[];
  readonly kinds: Readonly<Record<Kind, string>>;
  readonly styles: readonly StyleName[];
  /** Folder, then `<part>` or `<cva function> <segment>`, then its rows. A part with no row has no such token in any style. */
  readonly components: Readonly<Record<string, Readonly<Record<string, readonly Row[]>>>>;
  /** `<folder> <part>` to the units whose tokens its own element carries too. */
  readonly carries: Readonly<Record<string, readonly string[]>>;
  /** `<folder> <part>`, then the member that holds the classes of an element of its template, to the units whose tokens that element carries. */
  readonly inside: Readonly<Record<string, Readonly<Record<string, readonly string[]>>>>;
  /** Every case in the folders of `components`. scripts/motion-census.test.ts holds the list of all folders. */
  readonly beside: readonly Beside[];
}

const ABOUT: readonly string[] = [
  'The transition and motion tokens of every part of every folder that ports a shadcn name, in each of the eight styles. scripts/motion-census.ts writes this file, and scripts/motion-census.test.ts fails when it is not current. Do not edit it.',
  'Read the rows of a part before you add a motion utility to it. `from` says where a token is written: `source` is the string of the part in projects/registry/src/ui, and `rule` is the rule of the `cn-*` names in `names`, in projects/registry/src/styles/style-<style>.css, for the styles in `styles`.',
  'A part whose rows hold a `transition` from a rule, on its own element, must not get a driver or a list owner there in the source: the two would both set `transition`. To change what such a part transitions, write an explicit transition-[...] with duration-motion-* and ease-motion-* in the source, which replaces the token of the rule in the tree, and record it in `classDifferences` of the meta.json.',
  'A row with `dropped` is a token a rule has and the tree does not, because the source set the same property. A part with no row has no such token in any style.',
  'A row with `inside` is on an element of the template of the part, and not on the element the part is on. Two tokens meet only on one element.',
  'A cva function is listed by segment: `base`, `<axis>=<value>` and `compound`. `carries` names, for a part, the cva functions its own element calls and the parts it hosts, whose tokens are on that element too. `inside` names the cva functions of each element of its template, by the member of the class that holds the classes. `beside` lists every transition that stands beside a driver or a list owner today, on one element.',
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

/** The folder and the unit of a key. The name of a loose unit may hold spaces, the folder none. */
const split = (key: string): [folder: string, name: string] => [key.slice(0, key.indexOf(' ')), key.slice(key.indexOf(' ') + 1)];
const segmentKey = (unit: string, segment: string) => (segment ? `${unit} ${segment}` : unit);

export interface Readings {
  readonly source: Units;
  readonly elements: Elements;
  readonly trees: Readonly<Record<StyleName, Units>>;
  readonly rules: Readonly<Record<StyleName, ReadonlyMap<string, readonly string[]>>>;
}

/** Reads the source, the eight trees and the eight style files. The trees must be in step: `ensureTrees()`. */
export function readAll(root: string = ROOT): Readings {
  const each = <T>(read: (style: StyleName) => T) => Object.fromEntries(STYLES.map((style) => [style, read(style)])) as Record<StyleName, T>;
  const source = readUnits(SOURCE_UI_DIR, readingSource(fromDisk), root);
  return {
    source,
    elements: elementsOf(source, SOURCE_UI_DIR, root),
    trees: each((style) => readUnits(treeUiDir(style), fromDisk, root)),
    rules: each((style) => readStyleMap(style, root)),
  };
}

/** The rows of one folder: `<part>` or `<cva function> <segment>` to its rows. */
export function rowsOf(folder: string, { source, elements, trees, rules }: Readings): Record<string, Row[]> {
  const result: Record<string, Row[]> = {};
  for (const [name, unit] of Object.entries(source[folder] ?? {})) {
    const written = elements[`${folder} ${name}`];
    const inside = (of: Unit, token: string) => (written && !isOn(written[0]!, of, token, written) ? ({ inside: true } as const) : {});
    for (const [segment, sourceTokens] of Object.entries(unit.segments)) {
      const rows = new Map<string, { row: Omit<Row, 'styles'>; styles: StyleName[] }>();
      const add = (style: StyleName, row: Omit<Row, 'styles'>) => {
        const key = JSON.stringify([row.token, row.from, row.names ?? [], row.dropped ?? false, row.inside ?? false]);
        const held = rows.get(key) ?? { row, styles: [] };
        held.styles.push(style);
        rows.set(key, held);
      };
      for (const style of STYLES) {
        const styled = trees[style][folder]?.[name];
        const tree = styled?.segments[segment];
        if (!styled || tree === undefined) throw new Error(`${treeUiDir(style)}/${folder} has no ${segmentKey(name, segment)}, which ${SOURCE_UI_DIR}/${folder} has. Run pnpm gen.`);
        for (const token of new Set(tree)) {
          const kind = kindOf(token);
          if (kind === undefined) continue;
          const origin = originOf(token, sourceTokens, rules[style]);
          if (!origin) throw new Error(`${folder} ${segmentKey(name, segment)} has ${token} in the tree of ${style}, and neither its source nor a rule of its names has it. Run pnpm gen.`);
          add(style, { token, kind, from: origin.from, ...(origin.names.length ? { names: origin.names } : {}), ...inside(styled, token) });
        }
        for (const cn of new Set(sourceTokens.filter(isName))) {
          for (const token of new Set(rules[style].get(cn) ?? [])) {
            const kind = kindOf(token);
            if (kind === undefined || tree.includes(token)) continue;
            add(style, { token, kind, from: 'rule', names: [cn], dropped: true, ...inside(unit, cn) });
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
const together = (a: Placed, b: Placed) => a.unit !== b.unit || a.segment === b.segment || axisOf(a.segment) === undefined || axisOf(a.segment) !== axisOf(b.segment);

const owns = (token: string) => {
  const kind = kindOf(token);
  return kind === 'driver' || kind === 'list owner';
};

/**
 * Every case, in the tree of one style, of a transition on the element of a driver or a list
 * owner: `<folder> <part>: <transition> (<where>) beside <utility> (<where>)`. A case inside one
 * cva function, or between two units that a hosted part already carries, is told there.
 */
export function besideIn(style: StyleName, { source, elements, trees, rules }: Readings, only?: ReadonlySet<string>): string[] {
  const tree = trees[style];
  const placed = (key: string, on: (unit: Unit, token: string) => boolean = () => true): Placed[] => {
    const [folder, name] = split(key);
    const unit = tree[folder]?.[name];
    if (!unit) return [];
    return Object.entries(unit.segments).flatMap(([segment, tokens]) =>
      [...new Set(tokens)]
        .filter((token) => (owns(token) || kindOf(token) === 'transition') && on(unit, token))
        .map((token) => {
          const origin = originOf(token, source[folder]?.[name]?.segments[segment] ?? [], rules[style]);
          const from = !origin ? 'the tree' : origin.from === 'source' ? 'the source' : `${origin.from === 'rule' ? '' : 'the source and '}the rule of ${origin.names.join(' and ')}`;
          return { unit: key, segment, token, origin: from };
        }),
    );
  };
  const found = new Set<string>();
  const tell = (at: string, label: string, all: readonly Placed[], units: readonly string[]) => {
    const written = (token: Placed) => `${token.token} (${[token.unit === at ? '' : token.unit, token.segment].filter(Boolean).join(' ')}${token.unit === at && !token.segment ? '' : ', '}${token.origin})`;
    // What one carried unit holds by itself, or with the units it carries in turn, is told at that unit.
    const elsewhere = (a: Placed, b: Placed) => units.some((unit) => [a, b].every(({ unit: of }) => of === unit || elements[unit]?.[0]!.units.includes(of)));
    for (const transition of all.filter((token) => kindOf(token.token) === 'transition')) {
      for (const owner of all.filter((token) => owns(token.token))) {
        if (together(transition, owner) && !elsewhere(transition, owner)) found.add(`${at}${label}: ${written(transition)} beside ${written(owner)}`);
      }
    }
  };
  for (const folder of Object.keys(tree)) {
    if (only && !only.has(folder)) continue;
    for (const [name, unit] of Object.entries(tree[folder]!)) {
      const key = `${folder} ${name}`;
      const written = elements[key];
      if (!written) {
        tell(key, '', placed(key), []);
        continue;
      }
      for (const element of written) {
        const all = [...placed(key, (of, token) => isOn(element, of, token, written)), ...element.units.flatMap((carried) => placed(carried))];
        tell(key, element.name && ` [${element.name}]`, all, element.units);
      }
      // A class attribute in the template is an element of its own.
      for (const place of new Set([...unit.places.values()].flatMap((places) => [...places].filter((entry) => entry.startsWith(TEMPLATE))))) {
        tell(key, ' [template]', placed(key, (of, token) => of.places.get(token)?.has(place) ?? false), []);
      }
    }
  }
  return [...found];
}

/** The cases of every style, each line once with the styles it is found in. */
export function beside(readings: Readings, only?: ReadonlySet<string>): Beside[] {
  const styles = new Map<string, StyleName[]>();
  for (const style of STYLES) for (const line of besideIn(style, readings, only)) styles.set(line, [...(styles.get(line) ?? []), style]);
  return [...styles].map(([line, found]) => ({ line, styles: inStyles(found) })).sort((a, b) => (a.line < b.line ? -1 : 1));
}

// ---- The file ------------------------------------------------------------------------------

/** The folders that port a shadcn name, sorted. */
export function shadcnFolders(root: string = ROOT): string[] {
  const locals = readLocals(root);
  return [...new Set(Object.keys(readMap(root).components).flatMap((name) => folderFor(name, locals) ?? []))].sort();
}

export function buildCensus(readings: Readings = readAll(), root: string = ROOT): Census {
  const listed = shadcnFolders(root);
  const parts = Object.entries(readings.elements)
    .filter(([key]) => listed.includes(split(key)[0]))
    .sort(([a], [b]) => (a < b ? -1 : 1));
  return {
    about: ABOUT,
    kinds: KINDS,
    styles: STYLES,
    components: Object.fromEntries(listed.map((folder) => [folder, rowsOf(folder, readings)])),
    carries: Object.fromEntries(parts.flatMap(([key, [own]]) => (own!.units.length ? [[key, own!.units]] : []))),
    inside: Object.fromEntries(
      parts.flatMap(([key, [, ...template]]) => {
        const calling = template.filter((element) => element.units.length);
        return calling.length ? [[key, Object.fromEntries(calling.map((element) => [element.name, element.units]))]] : [];
      }),
    ),
    beside: beside(readings, new Set(listed)),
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
  for (const key of ['carries', 'inside'] as const) {
    lines.push(` "${key}": {`, ...Object.entries(census[key]).map(([part, units], index, all) => `  ${JSON.stringify(part)}: ${JSON.stringify(units)}${index < all.length - 1 ? ',' : ''}`), ' },');
  }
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
    for (const [part, rows] of Object.entries(rowsOf(argument, readings))) {
      const [own, ...template] = readings.elements[`${argument} ${part}`] ?? [];
      console.log(`${part}${own?.units.length ? `, which carries ${own.units.join(', ')}` : ''}${rows.length ? '' : ': no transition or motion token'}`);
      for (const row of rows) console.log(`  ${row.dropped ? 'dropped ' : ''}${row.token}  [${row.kind}]  from the ${row.from}${row.names ? ` of ${row.names.join(', ')}` : ''}${row.inside ? ', inside its template' : ''}  in ${row.styles === 'all' ? 'every style' : row.styles.join(', ')}`);
      for (const element of template.filter(({ units }) => units.length)) console.log(`  inside its template, ${element.name} carries ${element.units.join(', ')}`);
    }
    for (const found of beside(readings, new Set([argument]))) console.log(`BESIDE ${found.line}  in ${found.styles === 'all' ? 'every style' : found.styles.join(', ')}`);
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
