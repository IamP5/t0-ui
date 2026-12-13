// Writes projects/registry/src/styles/style-<name>.css for shadcn's eight styles, and
// projects/registry/style-report.json. Each file is shadcn's registry/styles/style-<name>.css in
// t0's form:
//   - the house table of verification/class-fidelity/house.ts on every `@apply` list, which is
//     what K6 already asks of every component: `data-disabled:` for `disabled:`, the motion
//     utilities for tw-animate's, logical sides for physical ones;
//   - then the entries of projects/registry/style-patches.json, each one difference of t0's look
//     from shadcn's in the rule of one name, with its reason;
//   - without the `-aria` names, which are for shadcn's React Aria base. The `-ui-sdk` names stay.
// A patch is written against nova. It applies to another style where that style's rule has the
// tokens it removes. Where it does not, the report lists it, and nothing is guessed.
//
// It is run by hand from a clone of shadcn-ui/ui, like gen-shadcn-classes.ts, and its output is
// committed. `pnpm gen` does not run it. To regenerate:
//   pnpm exec tsx scripts/gen-styles.ts --clone <path to apps/v4>
import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import postcss from 'postcss';

import { PATCHES_PATH, REPORT_PATH, STYLES, housedRule, patched, styleCssPath, type Patch, type PatchFile, type StyleName, type Unapplied } from './styles';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const UPSTREAM = (style: StyleName) => `registry/styles/style-${style}.css`;
const split = (text: string) => text.split(/\s+/).filter(Boolean);

export interface StyleReport {
  readonly source: string;
  /** Every `cn-*` name that one of shadcn's eight files has a rule for, `-aria` names left out. A part writes these names and no other: K6 reads the list. */
  readonly ruled: readonly string[];
  readonly styles: Readonly<
    Record<
      StyleName,
      {
        /** Names with a rule in t0's file. */
        readonly names: number;
        /** `-aria` rules of shadcn's file that t0's leaves out. */
        readonly aria: number;
        readonly patchesApplied: number;
        /** Patches that left the style as shadcn has it, for a later phase to judge. */
        readonly patchesNotApplied: readonly Unapplied[];
      }
    >
  >;
}

export interface Written {
  readonly css: string;
  /** The names shadcn's file has a rule for, before the patches. */
  readonly ruled: readonly string[];
  readonly names: number;
  readonly aria: number;
  readonly applied: number;
  readonly unapplied: readonly Unapplied[];
}

/** shadcn's style file in t0's form. `source` names where shadcn's file came from, for the first line. */
export function t0Style(css: string, patches: readonly Patch[], source: string): Written {
  const root = postcss.parse(css);
  const names = new Set<string>();
  const ruled = new Set<string>();
  let aria = 0;
  /** patch -> whether a rule took it, and why the last one did not. */
  const taken = new Map<Patch, { applied: boolean; missed?: Unapplied }>();
  root.walkRules((rule) => {
    const applies = (rule.nodes ?? []).filter((node): node is postcss.AtRule => node.type === 'atrule' && node.name === 'apply');
    if (applies.length === 0) return;
    const named = (rule.selectors ?? []).map((selector) => [...selector.matchAll(/\.(cn-[\w-]+)/g)].at(-1)?.[1]).filter((name): name is string => name !== undefined);
    if (named.length === 0) return;
    if (named.every((name) => name.endsWith('-aria'))) {
      aria++;
      rule.remove();
      return;
    }
    if (named.length > 1) throw new Error(`${source}: the rule ${rule.selector} names ${named.length} cn-* classes. gen-styles.ts reads one name per rule.`);
    const name = named[0]!;
    ruled.add(name);
    for (const apply of applies) {
      const mine = patches.filter((patch) => patch.name === name);
      let tokens = housedRule(split(apply.params));
      for (const patch of mine) {
        const missed: Unapplied[] = [];
        tokens = patched(name, tokens, [patch], missed);
        const state = taken.get(patch) ?? { applied: false };
        taken.set(patch, missed.length ? { ...state, missed: missed[0] } : { applied: true });
      }
      if (tokens.length === 0) apply.remove();
      else apply.params = tokens.join(' ');
    }
    if ((rule.nodes ?? []).length === 0) rule.remove();
    else names.add(name);
  });
  const present = new Set(names);
  const unapplied: Unapplied[] = [];
  for (const patch of patches) {
    const state = taken.get(patch);
    if (state?.applied) continue;
    unapplied.push(state?.missed ?? { ...patch, because: present.has(patch.name) ? 'the rule lost every token' : 'the style has no rule of this name' });
  }
  const head = `/* shadcn's ${source} in t0's form. Written by scripts/gen-styles.ts: do not edit it. To change a rule, change projects/registry/style-patches.json or the house table, and run the script again. */\n`;
  return { css: head + root.toString(), ruled: [...ruled], names: names.size, aria, applied: patches.length - unapplied.length, unapplied };
}

export function readPatches(root: string = ROOT): Patch[] {
  const path = join(root, PATCHES_PATH);
  if (!existsSync(path)) throw new Error(`${PATCHES_PATH} does not exist.`);
  const file = JSON.parse(readFileSync(path, 'utf8')) as PatchFile;
  file.patches.forEach((patch, index) => {
    const ok = typeof patch.name === 'string' && /^cn-[a-z0-9-]+$/.test(patch.name) && Array.isArray(patch.remove) && Array.isArray(patch.add) && typeof patch.why === 'string' && patch.why.trim() !== '' && patch.remove.length + patch.add.length > 0;
    if (!ok) throw new Error(`${PATCHES_PATH}: patches[${index}] must be { "name": "cn-…", "remove": [tokens], "add": [tokens], "why": "<reason>" } and change one token at least.`);
  });
  return [...file.patches];
}

function main(): number {
  const args = process.argv.slice(2);
  const clone = args.includes('--clone') ? args[args.indexOf('--clone') + 1] : undefined;
  if (!clone) {
    // The runner of every scripts/gen-*.ts never gets here: the script is in MANUAL of gen.ts.
    console.log(`Give --clone <path to shadcn-ui/ui apps/v4>. The style files are committed, and this script writes them again from shadcn's.`);
    return 2;
  }
  const missing = STYLES.filter((style) => !existsSync(join(clone, UPSTREAM(style))));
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
  const styles = {} as Record<StyleName, StyleReport['styles'][StyleName]>;
  let failed = false;
  const ruled = new Set<string>();
  for (const style of STYLES) {
    const written = t0Style(readFileSync(join(clone, UPSTREAM(style)), 'utf8'), patches, `apps/v4/${UPSTREAM(style)} at ${commit}`);
    writeFileSync(join(ROOT, styleCssPath(style)), written.css);
    for (const name of written.ruled) ruled.add(name);
    styles[style] = { names: written.names, aria: written.aria, patchesApplied: written.applied, patchesNotApplied: written.unapplied };
    console.log(`wrote ${styleCssPath(style)}: ${written.names} names, ${written.aria} -aria rules left out, ${written.applied} of ${patches.length} patches applied`);
    for (const patch of written.unapplied) console.log(`  NOT APPLIED ${patch.name}: ${patch.because}. Patch: -[${patch.remove.join(' ')}] +[${patch.add.join(' ')}]`);
    // The patches are written against nova, so each must change it.
    if (style === 'nova' && written.unapplied.length) failed = true;
  }
  const report: StyleReport = { source: `shadcn-ui/ui at ${commit}, apps/v4/registry/styles`, ruled: [...ruled].sort(), styles };
  writeFileSync(join(ROOT, REPORT_PATH), `${JSON.stringify(report, null, 2)}\n`);
  console.log(`wrote ${REPORT_PATH}`);
  if (failed) {
    console.log(`FAIL: a patch of ${PATCHES_PATH} changes nothing in nova, the style it is written against. Delete it, or name the tokens nova's rule has.`);
    return 1;
  }
  return 0;
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) process.exit(main());
