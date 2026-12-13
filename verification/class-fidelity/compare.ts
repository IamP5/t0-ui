// K6, class fidelity: the class tokens of each Angular part against the tokens shadcn writes for
// the part it stands in for. This file is the comparison alone, with no file access.
//
// A part names its look as shadcn's source does, with `cn-*` names, and writes its structure as
// utilities. So the comparison is of names with names and of utilities with utilities: see
// `named()`. What a name draws is in projects/registry/src/styles/style-<name>.css, which
// scripts/gen-styles.ts writes from shadcn's file, the house table and
// projects/registry/style-patches.json. scripts/gen-styles.test.ts holds the nova file to that.
//
// Grain: one bag of tokens per part, and per variant value of a cva function. A bag counts: a
// part that writes `flex` on its host and on an inner element has it twice, and so must shadcn's.
import type { ShadcnPart } from '../../scripts/gen-shadcn-classes';
import type { Unit } from '../class-tokens/extract';
import { HOUSE, type HouseRow } from './house';

/** One row of `classDifferences` in a component's meta.json. */
export interface Row {
  /** shadcn's name for the part, or the t0 class name of a part shadcn does not have. `*` is every part. */
  readonly part: string | readonly string[];
  /** For a cva function: `base`, `compound`, or `axis=value` such as `size=lg`. Left out, the row may hold in any of them. */
  readonly variant?: string;
  /** Tokens shadcn writes there and t0 does not. */
  readonly shadcn: readonly string[];
  /** Tokens t0 writes there and shadcn does not. */
  readonly t0: readonly string[];
  readonly reason: string;
}

export const ROW_FORM =
  '{ "part": "<shadcn\'s name of the part>", "shadcn": ["<token only shadcn writes>"], "t0": ["<token only t0 writes>"], "reason": "<why>" }, ' +
  'and for a cva function also "variant": "base" or "<axis>=<value>"';

export interface Segment {
  /** shadcn's name of the part, or the local name when shadcn has no such part. */
  readonly part: string;
  /** The local part that stands in for it, when there is one. */
  readonly local?: string;
  /** `''`, `base`, `compound` or `axis=value`. */
  readonly segment: string;
  /** shadcn's tokens after the house table, and t0's tokens as written. */
  readonly shadcn: readonly string[];
  readonly t0: readonly string[];
  /** What differs before any `classDifferences` row is applied. */
  readonly differs: { readonly shadcn: readonly string[]; readonly t0: readonly string[] };
  /** What differs and no row accounts for. */
  readonly open: { readonly shadcn: readonly string[]; readonly t0: readonly string[] };
}

export interface Comparison {
  readonly segments: readonly Segment[];
  /** Each line is a failure: an open difference, a stale row, or a row K6 cannot read. */
  readonly findings: readonly string[];
  /** For each open difference, the row that would record it. */
  readonly suggestions: readonly Row[];
  /** shadcn parts that write a class that draws and have no local stand-in. Part coverage judges those. */
  readonly uncompared: readonly string[];
  readonly rows: number;
}

export interface Input {
  /** The parts of every shadcn component the folder ports, from shadcn-classes.json. */
  readonly parts: Readonly<Record<string, ShadcnPart>>;
  readonly rules: Readonly<Record<string, readonly string[]>>;
  /** The units of every source file of the folder. */
  readonly units: readonly Unit[];
  /** The local part that stands in for a shadcn part. */
  readonly standIn: (shadcnPart: string) => string | undefined;
  /** `classDifferences` as the meta.json has it. */
  readonly rows: unknown;
  readonly house?: readonly HouseRow[];
  /**
   * The `cn-*` names some style has a rule for, from projects/registry/style-report.json. A part
   * writes those and no other. Left out: the names with a rule in `rules`.
   */
  readonly ruled?: ReadonlySet<string>;
}

export const label = (segment: Pick<Segment, 'part' | 'segment'>) => (segment.segment ? `${segment.part} ${segment.segment}` : segment.part);

const NAME = /^cn-[a-z0-9-]+$/;

/** What the house table writes for `token`, `undefined` when no row applies. `kept` is a token t0 writes as shadcn does. */
const rewriter =
  (house: readonly HouseRow[]) =>
  (token: string, part: readonly string[], kept = false): string[] | undefined => {
    let result: string[] | undefined;
    for (const row of house) {
      if (!row.always && (kept || result !== undefined)) continue;
      const turned = (result ?? [token]).map((entry) => row.rewrite(entry, part));
      if (turned.every((entry) => entry === undefined)) continue;
      result = (result ?? [token]).flatMap((entry, index) => {
        const next = turned[index];
        return next === undefined ? [entry] : next === null ? [] : typeof next === 'string' ? [next] : next;
      });
    }
    return result;
  };

/**
 * shadcn's tokens of one element with every `cn-*` name written out: names expanded to their
 * rules, then the house table, then each token once. One element's class list is a set: shadcn
 * writes `bg-popover` on a submenu twice, through two `cn-*` names, and it draws once. A token of
 * shadcn's that t0 writes as it is stays as it is: a native input keeps `disabled:`. A row marked
 * `always` still rewrites it, so a part cannot keep `pl-2` where `shadcn add` writes `ps-2`.
 *
 * This is the form a style file's rule takes (scripts/gen-styles.ts) and the form the docs-only
 * style layers compare. K6 compares `named()`.
 */
export function housed(written: readonly string[], rules: Input['rules'], ours: ReadonlySet<string> = new Set(), house: readonly HouseRow[] = HOUSE): string[] {
  const rewrite = rewriter(house);
  const expanded = written.flatMap((token) => (NAME.test(token) ? (rewrite(token, written) ?? rules[token] ?? []) : [token]));
  const kept = new Set<string>();
  for (const token of expanded) {
    const same = rewrite(token, expanded, true) ?? [token];
    for (const entry of same.every((written) => ours.has(written)) ? same : (rewrite(token, expanded) ?? [token])) kept.add(entry);
  }
  return [...kept];
}

/**
 * shadcn's tokens of one element as a part must write them: each `cn-*` name as the name, and
 * each other token after the house table, once. The look of a name is in the style files, so a
 * part writes the name and K6 compares names with names. Two kinds of name are not written:
 *   - one the house table rewrites: `cn-font-heading` is `font-heading`, `cn-rtl-flip` is
 *     `rtl:rotate-180`, and the menu hooks are nothing;
 *   - one outside `ruled`, which no style has a rule for, so it draws nothing anywhere.
 * `rules` still gives the house table what it reads of the whole part: `duration-100` goes only
 * from a part whose rule animates. A token of shadcn's that t0 writes as it is stays, as in
 * `housed()`.
 */
export function named(
  written: readonly string[],
  rules: Input['rules'],
  ruled: ReadonlySet<string>,
  ours: ReadonlySet<string> = new Set(),
  house: readonly HouseRow[] = HOUSE,
): string[] {
  const rewrite = rewriter(house);
  const expanded = written.flatMap((token) => (NAME.test(token) ? (rewrite(token, written) ?? rules[token] ?? []) : [token]));
  const kept = new Set<string>();
  for (const token of written) {
    const literals = NAME.test(token) ? rewrite(token, written) : [token];
    if (literals === undefined) {
      if (ruled.has(token)) kept.add(token);
      continue;
    }
    for (const literal of literals) {
      const same = rewrite(literal, expanded, true) ?? [literal];
      for (const entry of same.every((written) => ours.has(written)) ? same : (rewrite(literal, expanded) ?? [literal])) kept.add(entry);
    }
  }
  return [...kept];
}

type Bag = Map<string, number>;
const bag = (tokens: readonly string[]): Bag => {
  const counts: Bag = new Map();
  for (const token of tokens) counts.set(token, (counts.get(token) ?? 0) + 1);
  return counts;
};
const spread = (counts: Bag) => [...counts].flatMap(([token, count]) => Array<string>(count).fill(token)).sort();
/** `a` without `b`, by count. */
const minus = (a: Bag, b: Bag): Bag => {
  const left: Bag = new Map();
  for (const [token, count] of a) if (count > (b.get(token) ?? 0)) left.set(token, count - (b.get(token) ?? 0));
  return left;
};
const holds = (whole: Bag, piece: Bag) => [...piece].every(([token, count]) => (whole.get(token) ?? 0) >= count);

/** shadcn's tokens of each segment of a part as written, one list per element. */
function shadcnSegments(part: ShadcnPart): Record<string, readonly (readonly string[])[]> {
  if (part.elements) return { '': part.elements.map((element) => element.tokens) };
  const segments: Record<string, readonly (readonly string[])[]> = { base: [part.base ?? []] };
  for (const [axis, values] of Object.entries(part.variants ?? {})) {
    for (const [value, tokens] of Object.entries(values)) segments[`${axis}=${value}`] = [tokens];
  }
  if (part.compound) segments['compound'] = [part.compound];
  return segments;
}

const flat = <T>(segments: Readonly<Record<string, readonly T[]>>) => ({ '': Object.values(segments).flat() });

/** Reads `classDifferences`. A row K6 cannot read becomes a finding that says how to write it. */
export function readRows(raw: unknown): { rows: Row[]; problems: string[] } {
  if (raw === undefined) return { rows: [], problems: [] };
  if (!Array.isArray(raw)) return { rows: [], problems: [`classDifferences is not an array. Write an array of rows, each ${ROW_FORM}.`] };
  const rows: Row[] = [];
  const problems: string[] = [];
  const old: number[] = [];
  const tokens = (value: unknown): value is string[] => Array.isArray(value) && value.every((token) => typeof token === 'string' && /^\S+$/.test(token));
  raw.forEach((entry: Record<string, unknown> | null, index) => {
    const at = `classDifferences[${index}]`;
    if (entry === null || typeof entry !== 'object') return void problems.push(`${at} is not an object. Write ${ROW_FORM}.`);
    if (typeof entry['shadcn'] === 'string' || typeof entry['t0'] === 'string') return void old.push(index);
    const part = entry['part'];
    const named = typeof part === 'string' ? part !== '' : Array.isArray(part) && part.length > 0 && part.every((name) => typeof name === 'string' && name !== '');
    if (!named) return void problems.push(`${at} has no "part". Name shadcn's part, such as "DropdownMenuItem" or "buttonVariants", or "*" for every part. The form is ${ROW_FORM}.`);
    if (!tokens(entry['shadcn']) || !tokens(entry['t0']))
      return void problems.push(`${at}: "shadcn" and "t0" must each be an array of class tokens, one token per entry, [] when that side has none. The form is ${ROW_FORM}.`);
    if (entry['shadcn'].length + entry['t0'].length === 0) return void problems.push(`${at} names no token on either side, so it records no difference. Delete it, or list the tokens.`);
    if (typeof entry['reason'] !== 'string' || entry['reason'].trim() === '') return void problems.push(`${at} has no "reason". Say why t0 differs from shadcn there.`);
    if (entry['variant'] !== undefined && typeof entry['variant'] !== 'string') return void problems.push(`${at}: "variant" must be "base", "compound" or "<axis>=<value>".`);
    rows.push(entry as unknown as Row);
  });
  if (old.length) {
    problems.unshift(
      `classDifferences[${old.join('], [')}] ${old.length > 1 ? 'are' : 'is'} in the old form, with prose in "shadcn" and "t0". K6 reads tokens: write ${ROW_FORM}. ` +
        `One token per array entry, no backticks, and the prose goes in "reason". Run \`pnpm exec tsx verification/class-fidelity/check.ts --only <name>\`: it prints the row for each difference.`,
    );
  }
  return { rows, problems };
}

export function compare(input: Input): Comparison {
  const house = input.house ?? HOUSE;
  const ruled = input.ruled ?? new Set(Object.keys(input.rules).filter((name) => input.rules[name]!.length > 0));
  const local = new Map(input.units.map((unit) => [unit.name, unit]));
  const written = (unit: Unit): Record<string, readonly string[]> =>
    Object.fromEntries(Object.entries(unit.segments).map(([segment, tokens]) => [segment, tokens.map((token) => token.token)]));

  // Pair each shadcn part with its local stand-in. Two shadcn parts can share one.
  const paired = new Map<string, string[]>();
  const uncompared: string[] = [];
  for (const [name, part] of Object.entries(input.parts)) {
    const stand = input.standIn(name);
    if (stand !== undefined && local.has(stand)) paired.set(stand, [...(paired.get(stand) ?? []), name]);
    // A part whose only tokens are `cn-*` names with no rule, or hooks the house table drops, draws nothing.
    else if (Object.values(shadcnSegments(part)).some((lists) => lists.some((tokens) => named(tokens, input.rules, ruled, new Set(), house).length > 0))) uncompared.push(name);
  }

  const drafts: { part: string; local?: string; segment: string; shadcn: string[]; t0: readonly string[] }[] = [];
  for (const unit of input.units) {
    const names = paired.get(unit.name);
    if (!names) {
      for (const [segment, tokens] of Object.entries(written(unit))) if (tokens.length) drafts.push({ part: unit.name, segment, shadcn: [], t0: tokens });
      continue;
    }
    const part = names.join(' + ');
    let theirs: Record<string, readonly (readonly string[])[]> = {};
    for (const name of names) {
      for (const [segment, lists] of Object.entries(shadcnSegments(input.parts[name]!))) theirs[segment] = [...(theirs[segment] ?? []), ...lists];
    }
    let ours = written(unit);
    // A cva function on one side and a plain part on the other have no variant values in common.
    if ('' in theirs !== '' in ours) {
      theirs = flat(theirs);
      ours = flat(ours);
    }
    for (const segment of new Set([...Object.keys(theirs), ...Object.keys(ours)])) {
      const mine = ours[segment] ?? [];
      const wanted = (theirs[segment] ?? []).flatMap((tokens) => named(tokens, input.rules, ruled, new Set(mine), house));
      drafts.push({ part, local: unit.name === part ? undefined : unit.name, segment, shadcn: wanted, t0: mine });
    }
  }

  const state = drafts.map((draft) => {
    const theirs = bag(draft.shadcn);
    const ours = bag(draft.t0);
    const differs = { shadcn: minus(theirs, ours), t0: minus(ours, theirs) };
    return { draft, differs, open: { shadcn: new Map(differs.shadcn), t0: new Map(differs.t0) } };
  });

  const { rows, problems } = readRows(input.rows);
  const findings = [...problems];
  rows.forEach((row, index) => {
    const wanted = { shadcn: bag(row.shadcn), t0: bag(row.t0) };
    for (const name of typeof row.part === 'string' ? [row.part] : row.part) {
      const there = state.filter(({ draft }) => (name === '*' || draft.part.split(' + ').includes(name) || draft.local === name) && (row.variant === undefined || draft.segment === row.variant));
      const fits = there.filter(({ open }) => holds(open.shadcn, wanted.shadcn) && holds(open.t0, wanted.t0));
      for (const { open } of fits) {
        open.shadcn = minus(open.shadcn, wanted.shadcn);
        open.t0 = minus(open.t0, wanted.t0);
      }
      if (fits.length > 0) continue;
      const where = `${name === '*' ? 'any part' : name}${row.variant === undefined ? '' : ` ${row.variant}`}`;
      findings.push(
        there.length === 0
          ? `classDifferences[${index}] names ${where}, and ${name === '*' ? 'the component has no part with classes' : 'there is no such part or variant value'}. Name shadcn's part, or delete the row.`
          : `classDifferences[${index}] accounts for nothing in ${where}: shadcn ${row.shadcn.join(' ') || '(none)'} against t0 ${row.t0.join(' ') || '(none)'} is not a difference there now. Delete the row, or list the tokens that do differ.`,
      );
    }
  });

  const segments: Segment[] = [];
  const suggestions: Row[] = [];
  for (const { draft, differs, open } of state) {
    const segment: Segment = {
      part: draft.part,
      ...(draft.local === undefined ? {} : { local: draft.local }),
      segment: draft.segment,
      shadcn: draft.shadcn,
      t0: draft.t0,
      differs: { shadcn: spread(differs.shadcn), t0: spread(differs.t0) },
      open: { shadcn: spread(open.shadcn), t0: spread(open.t0) },
    };
    segments.push(segment);
    if (segment.open.shadcn.length) findings.push(`${label(segment)}: shadcn writes, t0 does not: ${segment.open.shadcn.join(' ')}`);
    if (segment.open.t0.length) findings.push(`${label(segment)}: t0 writes, shadcn does not: ${segment.open.t0.join(' ')}`);
    if (segment.open.shadcn.length + segment.open.t0.length)
      suggestions.push({ part: segment.part, ...(segment.segment ? { variant: segment.segment } : {}), shadcn: segment.open.shadcn, t0: segment.open.t0, reason: '' });
  }
  return { segments, findings, suggestions, uncompared, rows: rows.length };
}
