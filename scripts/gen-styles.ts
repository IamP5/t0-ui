// Writes projects/registry/src/styles/style-<name>.css for shadcn's eight styles, and
// projects/registry/style-report.json. Each file is shadcn's registry/styles/style-<name>.css in
// t0's form:
//   - the house table of verification/class-fidelity/house.ts on every `@apply` list, which is
//     what K6 already asks of every component: `data-disabled:` for `disabled:`, the motion
//     utilities for tw-animate's, logical sides for physical ones;
//   - then the patches of projects/registry/style-patches.json, each one difference of t0 from
//     shadcn in the rule of a name, with its reason: see scripts/style-patches.ts;
//   - without the `-aria` names, which are for shadcn's React Aria base. The `-ui-sdk` names stay.
// A structural patch is a rewrite and is applied to every style. A look patch names its styles.
// The report says, per style, what each patch did, which look patches were left out and whether
// the style has the tokens they were judged on, and why a name has no rule.
//
// The script fails when a patch that is for a style does not apply to it, and when a structural
// patch changes no style at all.
//
// Its last step writes the rules of the names t0 adds below shadcn's, from the fragments of
// projects/registry/style-additions: scripts/style-additions.ts. That step reads no clone, and
// scripts/gen-style-additions.ts runs it alone.
//
// It is run by hand from a clone of shadcn-ui/ui, like gen-shadcn-classes.ts, and its output is
// committed. `pnpm gen` does not run it. To regenerate:
//   pnpm exec tsx scripts/gen-styles.ts --clone <path to apps/v4>
import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import postcss from 'postcss';

import { appliesIn, applyPatch, invalid, isStructural, namesOf, sameTokens, type LookPatch, type Patch, type PatchFile, type Unapplied } from './style-patches';
import { runAdditions } from './style-additions';
import { PATCHES_PATH, REPORT_PATH, SHADCN_STYLES, housedRule, styleCssPath, type ShadcnStyle } from './styles';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const UPSTREAM = (style: ShadcnStyle) => `registry/styles/style-${style}.css`;
const split = (text: string) => text.split(/\s+/).filter(Boolean);

/** A look patch that a style is left without, because the patch names other styles. */
export interface LookSkipped {
  /** The place of the patch in the file, from 0. */
  readonly patch: number;
  readonly name: string;
  readonly remove: readonly string[];
  readonly add: readonly string[];
  readonly why: string;
  /** The styles the patch is for. */
  readonly styles: readonly ShadcnStyle[];
  /** Whether this style's rule has the tokens the patch was judged on, so that it draws the same thing. */
  readonly sameTokens: boolean;
  readonly because: string;
}

/** A name another style has a rule for and this one does not, and why. */
export interface NoRule {
  readonly name: string;
  readonly because: string;
}

export interface StyleEntry {
  /** Names shadcn's file gives a rule in t0's. `additions` of the report holds the others. */
  readonly names: number;
  /** `-aria` rules of shadcn's file that t0's leaves out. */
  readonly aria: number;
  /** What the patches did, one count per patch of the file. */
  readonly patches: {
    /** Changed a rule. */
    readonly applied: number;
    /** A rewrite that found nothing of what it rewrites: the style does not carry the difference. */
    readonly nothingToRewrite: number;
    /** The style has no rule of the name. */
    readonly noRule: number;
    /** A look patch that names other styles. `lookNotApplied` lists them. */
    readonly otherStyle: number;
  };
  /** Patches that are for this style and did not apply. The generator fails on one, so this is empty in a committed report. */
  readonly notApplied: readonly Unapplied[];
  /**
   * Structural patches that hold here and changed nothing, each with its names: the style's rule
   * has nothing of what the rewrite reads, or the style has no rule of the name. Neither is a
   * failure. They are listed so that a person can check that the style does not write the
   * difference in a form the patch does not read.
   */
  readonly unchanged: readonly { readonly patch: number; readonly kind: Patch['kind']; readonly names: readonly string[]; readonly because: 'the rule has nothing the patch rewrites' | 'the style has no rule of this name' }[];
  readonly lookNotApplied: readonly LookSkipped[];
  readonly noRule: readonly NoRule[];
}

export interface StyleReport {
  readonly source: string;
  /** Every `cn-*` name that a style file has a rule for, or that one of shadcn's eight has, `-aria` names left out. A part writes these names and no other: K6 reads the list. */
  readonly ruled: readonly string[];
  /** The names among them that t0 adds, each with the fragment of projects/registry/style-additions it is from. */
  readonly additions: Readonly<Record<string, string>>;
  /** How many patches the file holds of each kind. */
  readonly patches: { readonly structural: number; readonly look: number };
  readonly styles: Readonly<Record<ShadcnStyle, StyleEntry>>;
}

/** What one patch did in one style, name by name. */
export interface Taken {
  readonly applied: string[];
  readonly nothing: string[];
  readonly missing: { name: string; lacks: readonly string[] }[];
  readonly noRule: string[];
}

export interface Written {
  readonly css: string;
  /** The names shadcn's file has a rule with classes for, before the patches. */
  readonly ruled: readonly string[];
  /** The names with a rule in t0's file. */
  readonly kept: readonly string[];
  readonly names: number;
  readonly aria: number;
  /** Per patch of the file, what it did. A look patch for another style has no entry. */
  readonly taken: ReadonlyMap<number, Taken>;
  /** Names whose rule shadcn's file has with no class in it. */
  readonly empty: readonly string[];
  /** Names whose rule lost every token to the patches. */
  readonly emptied: readonly string[];
  /** For a look patch that names other styles, whether this style's rule has its tokens. */
  readonly look: ReadonlyMap<number, { name: string; same: boolean; lacks: readonly string[]; ruled: boolean }[]>;
}

/** shadcn's style file in t0's form. `source` names where shadcn's file came from, for the first line. */
export function t0Style(css: string, patches: readonly Patch[], source: string, style: ShadcnStyle): Written {
  const root = postcss.parse(css);
  const names = new Set<string>();
  const ruled = new Set<string>();
  const empty = new Set<string>();
  const emptied = new Set<string>();
  let aria = 0;
  /** patch -> name -> the best of what the patch did to the lists of that name. */
  const did = new Map<number, Map<string, { result: 'applied' | 'nothing' | 'missing'; lacks: readonly string[] }>>();
  const rank = { missing: 0, nothing: 1, applied: 2 } as const;
  const look = new Map<number, Map<string, { same: boolean; lacks: readonly string[] }>>();
  root.walkRules((rule) => {
    const named = (rule.selectors ?? []).map((selector) => [...selector.matchAll(/\.(cn-[\w-]+)/g)].at(-1)?.[1]).filter((name): name is string => name !== undefined);
    if (named.length === 0) return;
    const applies = (rule.nodes ?? []).filter((node): node is postcss.AtRule => node.type === 'atrule' && node.name === 'apply');
    if (applies.length === 0) {
      for (const name of named) if (!name.endsWith('-aria')) empty.add(name);
      return;
    }
    if (named.every((name) => name.endsWith('-aria'))) {
      aria++;
      rule.remove();
      return;
    }
    if (named.length > 1) throw new Error(`${source}: the rule ${rule.selector} names ${named.length} cn-* classes. gen-styles.ts reads one name per rule.`);
    const name = named[0]!;
    ruled.add(name);
    for (const apply of applies) {
      let tokens = housedRule(split(apply.params));
      patches.forEach((patch, index) => {
        if (!namesOf(patch).includes(name)) return;
        if (patch.kind === 'look' && !appliesIn(patch, style)) {
          const lacks = [...patch.remove, ...(patch.beside ?? [])].filter((token) => !tokens.includes(token));
          const seen = look.get(index) ?? new Map<string, { same: boolean; lacks: readonly string[] }>();
          // A name with two lists: the one that has the tokens speaks for it.
          if (!seen.get(name)?.same) seen.set(name, { same: sameTokens(patch, tokens), lacks });
          look.set(index, seen);
          return;
        }
        const outcome = applyPatch(tokens, patch);
        tokens = outcome.tokens;
        const byName = did.get(index) ?? new Map<string, { result: 'applied' | 'nothing' | 'missing'; lacks: readonly string[] }>();
        const before = byName.get(name);
        if (!before || rank[outcome.result] > rank[before.result]) byName.set(name, { result: outcome.result, lacks: outcome.lacks ?? [] });
        did.set(index, byName);
      });
      if (tokens.length === 0) apply.remove();
      else apply.params = tokens.join(' ');
    }
    if ((rule.nodes ?? []).length === 0) rule.remove();
    else names.add(name);
  });
  for (const name of ruled) if (!names.has(name)) emptied.add(name);
  const taken = new Map<number, Taken>();
  const skipped = new Map<number, { name: string; same: boolean; lacks: readonly string[]; ruled: boolean }[]>();
  patches.forEach((patch, index) => {
    if (!appliesIn(patch, style)) {
      skipped.set(
        index,
        namesOf(patch).map((name) => ({ name, same: look.get(index)?.get(name)?.same ?? false, lacks: look.get(index)?.get(name)?.lacks ?? [], ruled: ruled.has(name) })),
      );
      return;
    }
    const entry: Taken = { applied: [], nothing: [], missing: [], noRule: [] };
    for (const name of namesOf(patch)) {
      const outcome = did.get(index)?.get(name);
      if (!outcome) entry.noRule.push(name);
      else if (outcome.result === 'missing') entry.missing.push({ name, lacks: outcome.lacks });
      else entry[outcome.result].push(name);
    }
    taken.set(index, entry);
  });
  const head = `/* shadcn's ${source} in t0's form. Written by scripts/gen-styles.ts: do not edit it. To change a rule, change projects/registry/style-patches.json or the house table, and run the script again. */\n`;
  return { css: head + root.toString(), ruled: [...ruled], kept: [...names], names: names.size, aria, taken, empty: [...empty], emptied: [...emptied], look: skipped };
}

/** The entry of one style in the report. `ruled` holds every name some style has a rule for. */
export function styleEntry(style: ShadcnStyle, written: Written, patches: readonly Patch[], ruled: ReadonlySet<string>): StyleEntry {
  const counts = { applied: 0, nothingToRewrite: 0, noRule: 0, otherStyle: 0 };
  const notApplied: Unapplied[] = [];
  const unchanged: StyleEntry['unchanged'][number][] = [];
  const lookNotApplied: LookSkipped[] = [];
  patches.forEach((patch, index) => {
    const taken = written.taken.get(index);
    if (!taken) {
      counts.otherStyle++;
      const look = patch as LookPatch;
      for (const entry of written.look.get(index) ?? []) {
        const because = !entry.ruled
          ? `It is for ${look.styles.join(', ')}. ${style} has no rule of this name.`
          : entry.same
            ? `It is for ${look.styles.join(', ')}. The rule of ${style} has the same tokens, so it draws what the patch was judged on, and the change is likely needed here too. It is not made until it is judged in ${style}.`
            : `It is for ${look.styles.join(', ')}. The rule of ${style} has no ${entry.lacks.join(' ')}, so it draws something else and the change does not carry over.`;
        lookNotApplied.push({ patch: index, name: entry.name, remove: look.remove, add: look.add, why: look.why, styles: look.styles, sameTokens: entry.ruled && entry.same, because });
      }
      return;
    }
    for (const missing of taken.missing) notApplied.push({ patch: index, kind: patch.kind, name: missing.name, why: patch.why, because: `the rule has no ${missing.lacks.join(' ')}` });
    // A look patch names this style, so the style must have the rule.
    if (patch.kind === 'look') for (const name of taken.noRule) notApplied.push({ patch: index, kind: patch.kind, name, why: patch.why, because: 'the style has no rule of this name' });
    if (taken.nothing.length > 0) unchanged.push({ patch: index, kind: patch.kind, names: taken.nothing, because: 'the rule has nothing the patch rewrites' });
    if (taken.noRule.length > 0 && patch.kind !== 'look') unchanged.push({ patch: index, kind: patch.kind, names: taken.noRule, because: 'the style has no rule of this name' });
    if (taken.applied.length > 0) counts.applied++;
    else if (taken.nothing.length > 0 || taken.missing.length > 0) counts.nothingToRewrite++;
    else counts.noRule++;
  });
  const kept = new Set(written.kept);
  const noRule: NoRule[] = [...ruled]
    .filter((name) => !kept.has(name))
    .sort()
    .map((name) => ({
      name,
      because: written.emptied.includes(name)
        ? 'The patches take out every class of the rule shadcn has.'
        : written.empty.includes(name)
          ? `shadcn's style-${style}.css has the rule with no class in it.`
          : `shadcn's style-${style}.css has no rule of this name.`,
    }));
  return { names: written.names, aria: written.aria, patches: counts, notApplied, unchanged, lookNotApplied, noRule };
}

export function readPatches(root: string = ROOT): Patch[] {
  const path = join(root, PATCHES_PATH);
  if (!existsSync(path)) throw new Error(`${PATCHES_PATH} does not exist.`);
  const file = JSON.parse(readFileSync(path, 'utf8')) as PatchFile;
  file.patches.forEach((patch, index) => {
    const problem = invalid(patch, `${PATCHES_PATH}: patches[${index}]`);
    if (problem) throw new Error(`${problem} scripts/style-patches.ts describes the kinds.`);
  });
  return [...file.patches];
}

const label = (patch: Patch, index: number) => `patches[${index}] (${patch.kind}, ${namesOf(patch).join(', ')})`;

function main(): number {
  const args = process.argv.slice(2);
  const clone = args.includes('--clone') ? args[args.indexOf('--clone') + 1] : undefined;
  if (!clone) {
    // The runner of every scripts/gen-*.ts never gets here: the script is in MANUAL of gen.ts.
    console.log(`Give --clone <path to shadcn-ui/ui apps/v4>. The style files are committed, and this script writes them again from shadcn's.`);
    return 2;
  }
  const missing = SHADCN_STYLES.filter((style) => !existsSync(join(clone, UPSTREAM(style))));
  if (missing.length) {
    console.log(`${clone} does not hold ${missing.map(UPSTREAM).join(', ')}.`);
    return 2;
  }
  let commit = 'unknown commit';
  try {
    commit = execFileSync('git', ['-C', clone, 'rev-parse', '--short', 'HEAD'], { encoding: 'utf8' }).trim();
  } catch {
    // Not a git checkout. The files still record where they came from.
  }
  const patches = readPatches();
  const written = new Map<ShadcnStyle, Written>();
  const ruled = new Set<string>();
  for (const style of SHADCN_STYLES) {
    const result = t0Style(readFileSync(join(clone, UPSTREAM(style)), 'utf8'), patches, `apps/v4/${UPSTREAM(style)} at ${commit}`, style);
    written.set(style, result);
    for (const name of result.ruled) ruled.add(name);
  }
  const styles = {} as Record<ShadcnStyle, StyleEntry>;
  let failed = false;
  for (const style of SHADCN_STYLES) {
    const result = written.get(style)!;
    writeFileSync(join(ROOT, styleCssPath(style)), result.css);
    const entry = styleEntry(style, result, patches, ruled);
    styles[style] = entry;
    const { applied, nothingToRewrite, noRule, otherStyle } = entry.patches;
    console.log(`wrote ${styleCssPath(style)}: ${entry.names} names, ${entry.aria} -aria rules left out. Of ${patches.length} patches: ${applied} applied, ${nothingToRewrite} had nothing to rewrite, ${noRule} name no rule of the style, ${otherStyle} are look patches of another style`);
    for (const patch of entry.notApplied) {
      failed = true;
      console.log(`  NOT APPLIED ${label(patches[patch.patch]!, patch.patch)} to ${patch.name}: ${patch.because}`);
    }
  }
  // A rewrite that changes no style is a patch for a difference shadcn no longer has.
  patches.forEach((patch, index) => {
    if (!isStructural(patch) || SHADCN_STYLES.some((style) => (written.get(style)!.taken.get(index)?.applied.length ?? 0) > 0)) return;
    failed = true;
    console.log(`  STALE ${label(patch, index)} changes no style.`);
  });
  const report: StyleReport = {
    source: `shadcn-ui/ui at ${commit}, apps/v4/registry/styles`,
    ruled: [...ruled].sort(),
    additions: {},
    patches: { structural: patches.filter(isStructural).length, look: patches.filter((patch) => !isStructural(patch)).length },
    styles,
  };
  writeFileSync(join(ROOT, REPORT_PATH), `${JSON.stringify(report, null, 2)}\n`);
  console.log(`wrote ${REPORT_PATH}`);
  if (failed) {
    console.log(`FAIL: a patch of ${PATCHES_PATH} does not do what it says. A structural patch must apply to every style that has the rule: write it as a rewrite (variant, selector, utility) when the styles carry different values. A look patch must apply to each style it names. Delete a patch that changes no style.`);
  }
  // Also after a failure: the files above were written without the rules t0 adds.
  return Math.max(runAdditions(ROOT), failed ? 1 : 0);
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) process.exit(main());
