// Rules for `cn-*` names that shadcn does not have, in shadcn's eight styles, without a clone of
// shadcn-ui/ui. A component of t0's own, or a part t0 adds to a component of shadcn's, names its
// look like any other part, and its rule is written from a fragment:
// projects/registry/style-additions/<folder>.json, described in the README.md of that folder.
//
// `appendAdditions()` writes the rules into projects/registry/src/styles/style-<name>.css below
// MARKER, in a second `.style-<name>` block, and lists them in style-report.json. What is above the
// marker is shadcn's file in t0's form, from scripts/gen-styles.ts, and is never changed here. A
// fragment may take the rule of one of its names as a start (`like`), and each style gives its own,
// so the shape of a style carries over.
//
// scripts/gen-style-additions.ts runs it alone, and scripts/gen-styles.ts as its last step.
// scripts/style-additions.test.ts holds the committed files to it.
import { existsSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { twMerge } from 'tailwind-merge';

import { variantsOf } from '../verification/class-fidelity/house';
import { LIST_OWNERS, SELF_TRANSITIONING, takesDriver, TRANSITION_UTILITY } from './conventions';
import { NAME, REPORT_PATH, SOURCE_UI_DIR, SHADCN_STYLES, createStyleMap, housedRule, styleCssPath, type ShadcnStyle } from './styles';

export const ADDITIONS_DIR = 'projects/registry/style-additions';
export const MARKER = `/* t0 additions: written by scripts/gen-style-additions.ts from ${ADDITIONS_DIR}. Do not edit. */`;

/** What one name draws. `scripts/style-additions.ts` resolves it in each style: see `resolve`. */
export interface Addition {
  /** Why the look needs a name of its own, and why it starts from `like`. */
  readonly why: string;
  /** A name shadcn has a rule for in every style, whose tokens the rule starts from, or null to start empty. */
  readonly like: string | null;
  /** Tokens of the `like` rule this one does not have. At least one style must have each. */
  readonly remove?: readonly string[];
  /** Tokens written after them, in every style. */
  readonly add?: readonly string[];
  /** Where one style differs: what it takes off the result, then what it writes after it. */
  readonly styles?: Readonly<Partial<Record<ShadcnStyle, { readonly remove?: readonly string[]; readonly add?: readonly string[] }>>>;
}
/** A file of ADDITIONS_DIR: its additions by `cn-*` name. */
export type Fragment = Readonly<Record<string, Addition>>;

/**
 * A variant that reads a state in a form the Angular ui-sdk does not set, such as
 * `data-[state=open]` for `data-open`. scripts/gen-styles.test.ts holds shadcn's rules to it too.
 */
export const UNSET_STATE = /^(group-|peer-|has-|in-|not-)?data-\[(state|active|disabled|invalid|selected|open|closed)(=[^\]]*)?\]|^(group-|peer-)?data-(popup-open|nested-drawer-open|horizontal|vertical)(\/|$)/;
/** A utility with a literal duration, delay or easing, or a keyframe of tw-animate-css. */
export const LITERAL_TIMING = /^(duration|delay)-(?=\d|\[|\()|^ease-(?=linear|in|out|\[|\()|^animate-(?=in$|out$)|^(fade|zoom|slide)-(?=in|out)/;
/** The animations Tailwind has of its own, which no motion level stops, and an animation or a transition written by hand. */
const UNGOVERNED = /^animate-(spin|ping|pulse|bounce|none)$|^animate-[[(]|^\[(animation|transition)(-[a-z-]+)?:/;

const same = (a: readonly string[], b: readonly string[]) => a.length === b.length && a.every((token) => b.includes(token));
const unique = (tokens: readonly string[]) => [...new Set(tokens)];
const utility = (token: string) => variantsOf(token).at(-1)!.replace(/!$/, '');

/** The part of a style file above the marker: the file as scripts/gen-styles.ts writes it. */
export function shadcnPart(css: string): string {
  const at = css.indexOf(`\n${MARKER}`);
  return at < 0 ? css : css.slice(0, at);
}

/** The second block of a style file, with the newline that parts it from the first. Empty when there is nothing to add. */
export function additionsPart(style: ShadcnStyle, rules: ReadonlyMap<string, readonly string[]>): string {
  if (rules.size === 0) return '';
  const blocks = [...rules].sort(([a], [b]) => (a < b ? -1 : 1)).map(([name, tokens]) => `  .${name} {\n    @apply ${tokens.join(' ')};\n  }`);
  return `\n${MARKER}\n.style-${style} {\n${blocks.join('\n\n')}\n}\n`;
}

/** What is wrong with the shape of an addition, or nothing. The JSON may hold anything. */
function misshapen(addition: unknown): string[] {
  const found: string[] = [];
  const isObject = (value: unknown): value is Record<string, unknown> => typeof value === 'object' && value !== null && !Array.isArray(value);
  const keys = (value: Record<string, unknown>, known: readonly string[], where: string) => {
    for (const key of Object.keys(value)) if (!known.includes(key)) found.push(`${where}has ${key}, which is none of ${known.join(', ')}`);
  };
  const lists = (value: Record<string, unknown>, where: string) => {
    for (const key of ['remove', 'add']) {
      const list = value[key];
      if (list === undefined) continue;
      if (!Array.isArray(list) || list.some((token) => typeof token !== 'string' || !/^[^\s;]+$/.test(token))) found.push(`${where}${key} must be a list of class tokens, one per entry`);
      else if (list.some((token) => NAME.test(token))) found.push(`${where}${key} holds a cn-* name. Name the one rule to start from in like, and write utilities here`);
    }
  };
  if (!isObject(addition)) return ['it must be an object with why, like, remove, add and styles'];
  keys(addition, ['why', 'like', 'remove', 'add', 'styles'], '');
  if (typeof addition['why'] !== 'string' || addition['why'].trim() === '') found.push('it needs a why: the reason the look has a name of its own');
  if (addition['like'] !== null && (typeof addition['like'] !== 'string' || !NAME.test(addition['like']))) found.push('like must be a cn-* name shadcn has a rule for, or null');
  lists(addition, '');
  const styles = addition['styles'];
  if (styles === undefined) return found;
  if (!isObject(styles)) return [...found, 'styles must be an object with a style name for each key'];
  for (const [style, entry] of Object.entries(styles)) {
    if (!(SHADCN_STYLES as readonly string[]).includes(style)) found.push(`styles names ${style}, which is none of ${SHADCN_STYLES.join(', ')}`);
    else if (!isObject(entry)) found.push(`styles.${style} must be an object with remove and add`);
    else {
      keys(entry, ['remove', 'add'], `styles.${style} `);
      lists(entry, `styles.${style} `);
    }
  }
  return found;
}

/** The tokens of an addition in one style, those of them it has from `like`, and the tokens `styles` takes off that the style does not have. */
function resolve(addition: Addition, style: ShadcnStyle, rules: ReadonlyMap<string, readonly string[]>): { inherited: string[]; tokens: string[]; absent: string[] } {
  const own = addition.styles?.[style];
  const without = (tokens: readonly string[], removed: readonly string[] = []) => tokens.filter((token) => !removed.includes(token));
  const start = without(unique(addition.like === null ? [] : (rules.get(addition.like) ?? [])), addition.remove);
  const shared = unique([...start, ...(addition.add ?? [])]);
  return {
    inherited: without(start, own?.remove),
    tokens: unique([...without(shared, own?.remove), ...(own?.add ?? [])]),
    absent: without(own?.remove ?? [], shared),
  };
}

/** Why the tokens of a resolved rule may not be written, each with the form to write instead. */
export function refused(tokens: readonly string[], inherited: readonly string[] = []): string[] {
  const found: string[] = [];
  const housed = housedRule(tokens);
  if (!same(housed, tokens)) {
    const [wrong, right] = [tokens.filter((token) => !housed.includes(token)), housed.filter((token) => !tokens.includes(token))];
    found.push(`${wrong.length ? `has ${wrong.join(' ')}, which the house table of verification/class-fidelity/house.ts writes as ${right.join(' ') || 'nothing'}` : `lacks ${right.join(' ')}, which the house table of verification/class-fidelity/house.ts writes beside its tokens`}`);
  }
  for (const token of tokens) {
    const variants = variantsOf(token).slice(0, -1);
    if (LITERAL_TIMING.test(utility(token)) || UNGOVERNED.test(utility(token))) found.push(`has ${token}. Motion comes from a motion-* utility, or from duration-motion-* and ease-motion-*, so that the motion level governs it`);
    if (variants.some((variant) => variant === 'motion-reduce' || variant === 'motion-safe')) found.push(`has ${token}. motion.css handles reduced motion once`);
    if (variants.some((variant) => UNSET_STATE.test(variant))) found.push(`has ${token}, a state that ui-sdk never sets in that form. Write the attribute it does set, such as data-open: or data-pressed:`);
  }
  const drivers = [...SELF_TRANSITIONING, ...LIST_OWNERS];
  const driver = tokens.find((token) => drivers.includes(utility(token)));
  const transition = tokens.find((token) => TRANSITION_UTILITY.test(utility(token)));
  if (driver && transition) found.push(`has ${transition} beside ${driver}, which writes its own transition. Keep one of them`);
  const shared = tokens.find((token) => SELF_TRANSITIONING.includes(utility(token)));
  const alone = tokens.find((token) => LIST_OWNERS.includes(utility(token)) && !takesDriver(utility(token)));
  if (shared && alone) found.push(`has ${shared} beside ${alone}, and both write the transition of the element. Keep one of them`);
  // The tree merges the rule with tailwind-merge, where the later token wins. The preview of the
  // create page compiles it, where the stylesheet decides. They agree when no token loses.
  const merged = (list: readonly string[]) => twMerge(list.join(' ')).split(' ');
  const kept = merged(tokens);
  const lostBefore = inherited.filter((token) => !merged(inherited).includes(token));
  const lost = tokens.filter((token) => !kept.includes(token) && !lostBefore.includes(token));
  if (lost.length) found.push(`has ${lost.join(' ')} and a later token that sets the same thing. Put ${lost.length === 1 ? 'it' : 'them'} in remove`);
  return found;
}

export interface Built {
  /** The text of every file the additions write, by its path from the root. Empty when there is a problem. */
  readonly files: ReadonlyMap<string, string>;
  /** Each added name and the fragment that adds it. */
  readonly names: ReadonlyMap<string, string>;
  /** Why nothing may be written. */
  readonly problems: readonly string[];
}

interface Report {
  readonly ruled: readonly string[];
  readonly additions?: Readonly<Record<string, string>>;
}

/** The style files and the report with every fragment applied, in memory. */
export function buildAdditions(root: string): Built {
  const problems: string[] = [];
  const read = (path: string) => readFileSync(join(root, path), 'utf8');
  const parts = new Map(SHADCN_STYLES.map((style) => [style, shadcnPart(read(styleCssPath(style)))] as const));
  const rules = new Map(SHADCN_STYLES.map((style) => [style, createStyleMap(parts.get(style)!)] as const));
  const report = JSON.parse(read(REPORT_PATH)) as Report;
  // `ruled` without what an earlier run added: the names shadcn has a rule for.
  const shadcn = report.ruled.filter((name) => !(name in (report.additions ?? {})));

  const names = new Map<string, string>();
  const added = new Map(SHADCN_STYLES.map((style) => [style, new Map<string, string[]>()] as const));
  const dir = join(root, ADDITIONS_DIR);
  const files = existsSync(dir) ? readdirSync(dir).filter((file) => file.endsWith('.json')).sort() : [];
  for (const file of files) {
    const path = `${ADDITIONS_DIR}/${file}`;
    const folder = file.replace(/\.json$/, '');
    if (!existsSync(join(root, SOURCE_UI_DIR, folder))) problems.push(`${path}: ${SOURCE_UI_DIR}/${folder} does not exist. A fragment has the name of the component's folder.`);
    let fragment: Fragment;
    try {
      fragment = JSON.parse(read(path)) as Fragment;
    } catch (error) {
      problems.push(`${path}: ${(error as Error).message}`);
      continue;
    }
    for (const [name, addition] of Object.entries(fragment)) {
      const problem = (text: string) => problems.push(`${path}: ${name}: ${text}.`);
      if (!NAME.test(name) || name.endsWith('-aria')) {
        problem('a name is cn-<component>-<part>, and does not end in -aria');
        continue;
      }
      const written = housedRule([name]);
      if (written.length) {
        problem(`the house table writes ${written.join(' ')} for this name, so it takes no rule`);
        continue;
      }
      const other = names.get(name);
      if (other) {
        problem(`${other} adds this name too`);
        continue;
      }
      names.set(name, path);
      const ruledIn = SHADCN_STYLES.filter((style) => rules.get(style)!.has(name));
      if (ruledIn.length || shadcn.includes(name)) {
        problem(`shadcn has a rule of this name${ruledIn.length ? `, which is above the marker in ${ruledIn.join(', ')}` : ''}. Change what it draws with a patch of projects/registry/style-patches.json, or take another name`);
        continue;
      }
      const shape = misshapen(addition);
      if (shape.length) {
        shape.forEach(problem);
        continue;
      }
      const unruled = addition.like === null ? [] : SHADCN_STYLES.filter((style) => !rules.get(style)!.has(addition.like!));
      if (unruled.length) {
        problem(`like is ${addition.like}, which shadcn has no rule for in ${unruled.join(', ')}. Start from a name every style draws, or from null`);
        continue;
      }
      for (const token of addition.remove ?? [])
        if (addition.like === null || !SHADCN_STYLES.some((style) => rules.get(style)!.get(addition.like!)!.includes(token))) problem(`it removes ${token}, which ${addition.like === null ? 'an empty rule does not have' : `${addition.like} has in no style`}`);
      /** One line per finding, with the styles it holds in: a fragment is fixed once for all of them. */
      const findings = new Map<string, ShadcnStyle[]>();
      const inStyle = (style: ShadcnStyle, text: string) => findings.set(text, [...(findings.get(text) ?? []), style]);
      for (const style of SHADCN_STYLES) {
        const { inherited, tokens, absent } = resolve(addition, style, rules.get(style)!);
        for (const token of absent) inStyle(style, `styles removes ${token}, which the rule does not have`);
        if (tokens.length === 0) inStyle(style, 'the rule is empty');
        for (const text of refused(tokens, inherited)) inStyle(style, `the rule ${text}`);
        added.get(style)!.set(name, tokens);
      }
      for (const [text, styles] of findings) problem(`in ${styles.length === SHADCN_STYLES.length ? 'every style' : styles.join(', ')}, ${text}`);
    }
  }
  if (problems.length) return { files: new Map(), names, problems };

  const out = new Map<string, string>(SHADCN_STYLES.map((style) => [styleCssPath(style), parts.get(style)! + additionsPart(style, added.get(style)!)] as const));
  // `additions` follows `ruled`, and the rest of the report is as gen-styles.ts wrote it.
  const next = Object.fromEntries(
    Object.entries(report)
      .filter(([key]) => key !== 'additions')
      .flatMap(([key, value]): [string, unknown][] => (key === 'ruled' ? [['ruled', [...shadcn, ...names.keys()].sort()], ['additions', Object.fromEntries([...names].sort(([a], [b]) => (a < b ? -1 : 1)))]] : [[key, value]])),
  );
  out.set(REPORT_PATH, `${JSON.stringify(next, null, 2)}\n`);
  return { files: out, names, problems };
}

/** Writes the rules of every fragment into shadcn's eight style files and the report. Writes nothing when there is a problem. */
export function appendAdditions(root: string): Built & { readonly written: readonly string[] } {
  const built = buildAdditions(root);
  const written: string[] = [];
  for (const [path, text] of built.files) {
    if (readFileSync(join(root, path), 'utf8') === text) continue;
    writeFileSync(join(root, path), text);
    written.push(path);
  }
  return { ...built, written };
}

/** Runs `appendAdditions`, says what it did, and gives the exit code: 1 when a fragment has a problem. */
export function runAdditions(root: string): number {
  const { names, problems, written } = appendAdditions(root);
  if (problems.length) {
    for (const problem of problems) console.log(`  ${problem}`);
    console.log(`FAIL: ${problems.length} ${problems.length === 1 ? 'problem' : 'problems'} in the fragments of ${ADDITIONS_DIR}. No rule of theirs was written. ${ADDITIONS_DIR}/README.md describes a fragment.`);
    return 1;
  }
  console.log(`${names.size} added ${names.size === 1 ? 'name' : 'names'} in each of the ${SHADCN_STYLES.length} styles. ${written.length ? `Wrote ${written.join(', ')}.` : 'Every file was current.'}`);
  return 0;
}
