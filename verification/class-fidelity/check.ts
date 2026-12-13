// K6, class fidelity: every class token an Angular part writes is the token shadcn writes for the
// part it stands in for, or the house table or a `classDifferences` row of the component's
// meta.json accounts for the difference. The oracle is projects/registry/shadcn-classes.json,
// which scripts/gen-shadcn-classes.ts wrote once from shadcn's own source.
//
// A part writes shadcn's `cn-*` names, so a name is compared as a name. What a name draws is in
// projects/registry/src/styles/style-<name>.css, and its differences from shadcn's rule are the
// entries of projects/registry/style-patches.json, not rows here. scripts/gen-styles.test.ts
// holds the nova file to the oracle's rules.
//
//   pnpm exec tsx verification/class-fidelity/check.ts                  every component
//   pnpm exec tsx verification/class-fidelity/check.ts --only <name>    one component, each difference with the row that records it
//   pnpm exec tsx verification/class-fidelity/check.ts --prove          change and drop every token in turn, in memory, and
//                                                                       write back the physical side of each token that
//                                                                       `shadcn add` rewrites for right to left, and
//                                                                       require each break to fail the rule
//   pnpm exec tsx verification/class-fidelity/check.ts --write-findings write findings/<name>.md for each component that fails
//
// Exit 0: every component matches, or fails exactly as recorded.ts says. Exit 1: a difference
// nothing accounts for, a stale row, a stale record, or `--prove` missed a break. Exit 2: the
// check cannot read the code or its data.
import { existsSync, mkdirSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

import { CLASSES_PATH, type ShadcnClasses, type ShadcnPart } from '../../scripts/gen-shadcn-classes';
import { backticked, portedBy, readLocals, readMap, standIn, type LocalComponent } from '../../scripts/verify';
import { extractUnits, type Read, type Token, type Unit } from '../class-tokens/extract';
import { compare, label, type Comparison, type Row } from './compare';
import { HOUSE } from './house';
import { RECORDED } from './recorded';
import { SOURCE_UI_DIR, readingSource } from '../ui-dir';
import { physicalOf } from './rtl';

const HERE = dirname(fileURLToPath(import.meta.url));
const ROOT = resolve(HERE, '../..');
const UI_DIR = SOURCE_UI_DIR;
const REPORT_PATH = 'projects/registry/style-report.json';
const RECORD = 'verification/class-fidelity/recorded.ts';
const FINDINGS_DIR = 'verification/class-fidelity/findings';

export type Outcome = 'PASS' | 'FAIL' | 'OUT OF STEP';

const fromDisk: Read = (path) => {
  const full = join(ROOT, path);
  return existsSync(full) && statSync(full).isFile() ? readFileSync(full, 'utf8') : undefined;
};

export interface Context {
  readonly classes: ShadcnClasses;
  /** The `cn-*` names some style has a rule for. */
  readonly ruled: ReadonlySet<string>;
  readonly locals: readonly LocalComponent[];
  readonly ported: (folder: string) => string[];
}

export function loadContext(root: string = ROOT): Context {
  const path = join(root, CLASSES_PATH);
  if (!existsSync(path)) throw new Error(`${CLASSES_PATH} does not exist. It is written once by scripts/gen-shadcn-classes.ts --clone <path to shadcn-ui/ui apps/v4>.`);
  const classes = JSON.parse(readFileSync(path, 'utf8')) as ShadcnClasses;
  const report = join(root, REPORT_PATH);
  if (!existsSync(report)) throw new Error(`${REPORT_PATH} does not exist. scripts/gen-styles.ts --clone <path to shadcn-ui/ui apps/v4> writes it.`);
  const ruled = new Set((JSON.parse(readFileSync(report, 'utf8')) as { ruled: string[] }).ruled);
  const map = readMap(root);
  const locals = readLocals(root);
  return { classes, ruled, locals, ported: (folder) => portedBy(folder, map, locals) };
}

const sources = (folder: string) =>
  readdirSync(join(ROOT, UI_DIR, folder))
    .filter((file) => file.endsWith('.ts') && !file.endsWith('.spec.ts') && !file.endsWith('.test.ts') && !file.endsWith('.d.ts'))
    .sort()
    .map((file) => `${UI_DIR}/${folder}/${file}`);

export interface Checked {
  readonly folder: string;
  /** The shadcn components the folder ports. None: there is no oracle, and nothing is compared. */
  readonly ported: readonly string[];
  readonly comparison: Comparison;
  /** Every class token of the folder, once each. */
  readonly tokens: readonly Token[];
  /** The names of shadcn's parts. */
  readonly shadcnParts: ReadonlySet<string>;
  /** For a shadcn part that is not compared: why its `shadcnNames` row pairs it with no local part. */
  readonly unpaired: Readonly<Record<string, string>>;
}

/**
 * Why the `shadcnNames` row that names `part` gives it no stand-in, `undefined` when no row names
 * it. A row pairs names by position, so it pairs none unless both cells hold the same number.
 */
export function unpairedBy(part: string, local: LocalComponent, names: ReadonlySet<string>): string | undefined {
  const row = local.names.find((entry) => backticked(entry.shadcn).includes(part));
  if (!row) return undefined;
  const [from, to] = [backticked(row.shadcn), backticked(row.t0)];
  const quoted = (list: readonly string[]) => list.map((name) => `\`${name}\``).join(', ') || 'none';
  if (from.length !== to.length)
    return `Its shadcnNames row has ${from.length} ${from.length === 1 ? 'name' : 'names'} in backticks under "shadcn" (${quoted(from)}) and ${to.length} under "t0" (${quoted(to)}). A row pairs the names by position, so it pairs none unless both cells hold the same number. Keep the selector of the stand-in in backticks under "t0" and write the rest without backticks.`;
  const stand = to[from.indexOf(part)]!.replace(/^t0(?=[A-Z])/, '');
  return names.has(stand) ? undefined : `Its shadcnNames row pairs it with \`${stand}\`, and no part or cva function of the folder has that name.`;
}

/** Compares one folder with shadcn. `read` gives each file by its path from the repo root. */
export function checkFolder(folder: string, context: Context, from: Read = fromDisk): Checked {
  const read = readingSource(from);
  const ported = context.ported(folder);
  // A cva function of this folder, or of a folder that K6 compares with shadcn, is compared as a
  // part of its own, so a call of it gives the calling part nothing. A call of any other imported
  // cva function gives the calling part every token of that function.
  const cvaUnit = (file: string) => {
    const owner = new RegExp(`^${UI_DIR}/([^/]+)/[^/]+\\.ts$`).exec(file)?.[1];
    return owner !== undefined && (owner === folder || context.ported(owner).length > 0);
  };
  const units: Unit[] = sources(folder).flatMap((path) => extractUnits(path, read, { cvaUnit }));
  const seen = new Set<string>();
  const tokens = units
    .flatMap((unit) => Object.values(unit.segments).flat())
    .filter((token) => {
      const key = `${token.file}:${token.start >= 0 ? token.start : `${token.line}:${token.token}`}`;
      return seen.has(key) ? false : (seen.add(key), true);
    });
  const local = context.locals.find((entry) => entry.folder === folder)!;
  const parts: Record<string, ShadcnPart> = Object.assign({}, ...ported.map((name) => context.classes.components[name]?.parts ?? {}));
  const names = new Set(units.filter((unit) => unit.kind !== 'loose').map((unit) => unit.name));
  const meta = read(`${UI_DIR}/${folder}/${folder}.meta.json`);
  const rows = meta === undefined ? undefined : (JSON.parse(meta) as { classDifferences?: unknown }).classDifferences;
  const comparison = compare({ parts, rules: context.classes.rules, ruled: context.ruled, units, standIn: (name) => standIn(name, local, names), rows });
  const unpaired = Object.fromEntries(comparison.uncompared.flatMap((name) => [[name, unpairedBy(name, local, names)] as const].filter((entry): entry is readonly [string, string] => entry[1] !== undefined)));
  return { folder, ported, comparison, tokens, shadcnParts: new Set(Object.keys(parts)), unpaired };
}

export interface Verdict {
  readonly outcome: Outcome;
  /** Findings the record lists, which the step passes over. */
  readonly recorded: readonly string[];
  /** What fails the step. */
  readonly failures: readonly string[];
}

/**
 * A component that is not in the record fails on any finding. A component in the record passes
 * while it fails exactly as recorded, and fails on a finding the record lacks and on a record
 * that no longer happens, so the record can only shrink.
 */
export function verdict(folder: string, findings: readonly string[], record: Readonly<Record<string, readonly string[]>> = RECORDED): Verdict {
  const listed = record[folder];
  if (listed === undefined) return { outcome: findings.length ? 'FAIL' : 'PASS', recorded: [], failures: findings };
  const fresh = findings.filter((finding) => !listed.includes(finding));
  const gone = listed.filter((line) => !findings.includes(line));
  const failures = [
    ...fresh,
    ...gone.map((line) => `${RECORD} lists a failure of ${folder} that no longer happens. Delete the line, and the whole entry once it is empty: ${line}`),
    ...(listed.length === 0 ? [`${RECORD} has an empty entry for ${folder}. Delete it.`] : []),
  ];
  return { outcome: failures.length ? 'FAIL' : 'PASS', recorded: findings.filter((finding) => listed.includes(finding)), failures };
}

const SCOPE =
  'Scope: every class token of every part of the folder, per part and per cva variant value, counted, against the tokens shadcn writes for the part it stands in for, each cn-* name as the name and each other token as `shadcn add` writes it with rtl: true. Bound: none.';
const LEFT_OUT =
  'Not covered: the demo and the lab, which element inside a part a token is on, the order of tokens, a shadcn part with no local stand-in (part coverage judges it), whether a recorded reason is a good one, and what a cn-* name draws: scripts/gen-styles.test.ts holds the style files to shadcn\'s rules and projects/registry/style-patches.json.';

const rowText = (row: Row) => JSON.stringify(row).replace(/","/g, '", "').replace(/":/g, '": ').replace(/,"/g, ', "');

/** Prints the result of one folder. `whole` prints each recorded finding and the rows to paste. */
function report(checked: Checked, whole: boolean): Outcome {
  const { folder, ported, comparison, tokens } = checked;
  if (ported.length === 0) {
    console.log(`PASS: ${folder} is not a shadcn name, so there is no shadcn source to compare its ${tokens.length} class tokens with.`);
    return 'PASS';
  }
  const result = verdict(folder, comparison.findings);
  const count = `${tokens.length} class tokens in ${comparison.segments.length} parts and variant values of ${folder}`;
  for (const name of comparison.uncompared) {
    console.log(
      `NOT COMPARED: ${name} of shadcn ${ported.join(', ')} writes classes and no local part is compared with it. This does not fail K6: part coverage judges a missing part. ` +
        (checked.unpaired[name] ??
          `No shadcnNames row of ${folder}.meta.json names it. If a local part stands in for it, add a row with "\`${name}\`" under "shadcn" and "\`t0<its local part>\`" under "t0".`),
    );
  }
  if (result.outcome === 'FAIL') {
    console.log(`FAIL: ${folder}: ${result.failures.length} ${result.failures.length > 1 ? 'differences' : 'difference'} from shadcn ${ported.join(', ')} that nothing accounts for.`);
    for (const failure of result.failures) console.log(`  ${failure}`);
    const open = comparison.suggestions;
    if (open.length) {
      console.log(`  Make t0 write shadcn's tokens. Where t0 differs on purpose, add the row to "classDifferences" in ${UI_DIR}/${folder}/${folder}.meta.json and give its reason:`);
      for (const row of open) console.log(`    ${rowText(row)}`);
    }
    if (RECORDED[folder]) console.log(`  ${folder} is in ${RECORD}: the lines above are new, or name a record to delete. Never add a line there to get a pass.`);
    return 'FAIL';
  }
  if (result.recorded.length) {
    const differences = `${result.recorded.length} ${result.recorded.length === 1 ? 'difference' : 'differences'}`;
    if (whole) for (const finding of result.recorded) console.log(`RECORDED in ${RECORD}, still to fix: ${finding}`);
    else console.log(`RECORDED in ${RECORD}, still to fix: ${folder}, ${differences} from shadcn. See ${FINDINGS_DIR}/${folder}.md.`);
    console.log(`PASS: ${folder} differs from shadcn ${ported.join(', ')} exactly as recorded: ${differences} in ${count}.`);
  } else {
    console.log(
      `PASS: ${count} match shadcn ${ported.join(', ')}, after the ${HOUSE.length} rows of the house table and ${comparison.rows} classDifferences ${comparison.rows === 1 ? 'row' : 'rows'}.`,
    );
  }
  return 'PASS';
}

// ---- Prove -------------------------------------------------------------------------------

const BREAK = 'zz-';

/** Changes and drops every token of a folder in turn. Each break must fail the rule. */
function prove(folders: readonly string[], context: Context): number {
  console.log(
    `class-fidelity --prove: each break is made in a copy of the source in memory. No file changes.\n` +
      `Every class token is broken twice, once by writing ${BREAK} before it and once by dropping it, and the rule must fail both times.\n` +
      `A token that \`shadcn add\` rewrites for right to left, such as ps-2 for pl-2, is broken a third time by writing shadcn's physical token back.`,
  );
  let physical = 0;
  let caught = 0;
  let total = 0;
  let unplaced = 0;
  const missed: string[] = [];
  for (const folder of folders) {
    const base = checkFolder(folder, context);
    if (base.ported.length === 0) continue;
    if (verdict(folder, base.comparison.findings).outcome !== 'PASS') {
      console.log(`NOT PROVED: ${folder} fails on the unbroken source. Run the check without --prove.`);
      return 1;
    }
    const tally = { caught: 0, total: 0 };
    for (const token of base.tokens) {
      if (token.start < 0) {
        unplaced++;
        continue;
      }
      tally.total++;
      const text = fromDisk(token.file)!;
      const end = token.start + token.token.length;
      const broken = [text.slice(0, token.start) + BREAK + text.slice(token.start), text.slice(0, token.start) + text.slice(end)];
      const back = physicalOf(token.token);
      if (back !== undefined) {
        broken.push(text.slice(0, token.start) + back + text.slice(end));
        physical++;
      }
      const fails = broken.every((copy) => {
        try {
          const result = checkFolder(folder, context, (path) => (path === token.file ? copy : fromDisk(path)));
          return verdict(folder, result.comparison.findings).outcome === 'FAIL';
        } catch {
          // A copy that no longer parses is not a pass, and it is not this rule that caught it.
          return false;
        }
      });
      if (fails) tally.caught++;
      else missed.push(`${token.file}:${token.line}: a change or a drop of ${token.token}${back === undefined ? '' : `, or ${back} in its place,`} in ${token.where} did not fail the rule`);
    }
    caught += tally.caught;
    total += tally.total;
    console.log(`  ${tally.caught === tally.total ? 'caught    ' : 'NOT CAUGHT'}  ${folder}: ${tally.caught}/${tally.total} tokens, changed and dropped`);
  }
  if (physical > 0) console.log(`  ${physical} of the tokens are a rewrite for right to left, and were also broken by writing the physical token back.`);
  if (unplaced > 0) console.log(`  ${unplaced} tokens sit in strings with escapes or in class maps, where the break cannot be placed. They are compared, not broken.`);
  const what = folders.length === 1 ? folders[0] : `${folders.length} components`;
  if (total === 0) {
    console.log(`\nPROVED 0/0: ${what} writes no class token, so there is nothing to break.`);
    return 0;
  }
  if (caught === total) {
    console.log(`\nPROVED ${caught}/${total} (${what})`);
    return 0;
  }
  console.log(`\nNOT PROVED: ${caught}/${total} caught. Not caught:`);
  for (const line of missed) console.log(`  ${line}`);
  return 1;
}

// ---- Findings files ----------------------------------------------------------------------

/** The findings of one component as a file a fix worker can work from. */
export function findingsFile(checked: Checked): string {
  const { folder, ported, comparison } = checked;
  const open = comparison.segments.filter((segment) => segment.open.shadcn.length + segment.open.t0.length > 0);
  const other = comparison.findings.filter((finding) => finding.startsWith('classDifferences'));
  const count = (side: 'shadcn' | 't0') => open.reduce((sum, segment) => sum + segment.open[side].length, 0);
  const lines = [
    `# ${folder}: class differences from shadcn ${ported.join(', ')}`,
    '',
    `Written by \`pnpm exec tsx verification/class-fidelity/check.ts --write-findings\` on the commit that added K6. The live list is \`pnpm exec tsx verification/class-fidelity/check.ts --only ${folder}\`.`,
    '',
    `${count('shadcn')} tokens only shadcn writes and ${count('t0')} tokens only t0 writes, in ${open.length} parts and variant values. shadcn's tokens are shown after the house table of \`verification/class-fidelity/house.ts\`.`,
    '',
    `For each line: make t0 write shadcn's token, or record why not as a row of \`classDifferences\` in \`${UI_DIR}/${folder}/${folder}.meta.json\`. Then delete the lines you fixed from \`${RECORD}\`.`,
    '',
  ];
  for (const segment of open) {
    lines.push(`## ${label(segment)}${segment.local ? ` (t0 \`${segment.local}\`)` : !checked.shadcnParts.has(segment.part.split(' + ')[0]!) ? ' (no shadcn part of this name)' : ''}`, '');
    if (segment.open.shadcn.length) lines.push(`- Only shadcn: ${segment.open.shadcn.map((token) => `\`${token}\``).join(' ')}`);
    if (segment.open.t0.length) lines.push(`- Only t0: ${segment.open.t0.map((token) => `\`${token}\``).join(' ')}`);
    lines.push('');
  }
  if (other.length) lines.push('## Rows of classDifferences', '', ...other.map((finding) => `- ${finding}`), '');
  if (comparison.uncompared.length) lines.push('## Not compared', '', `shadcn parts with classes and no local stand-in: ${comparison.uncompared.map((name) => `\`${name}\``).join(', ')}.`, '');
  return lines.join('\n');
}

// ---- Command line ------------------------------------------------------------------------

function main(): number {
  const args = process.argv.slice(2);
  const flags = new Set<string>();
  let only: string | undefined;
  for (let i = 0; i < args.length; i++) {
    const arg = args[i]!;
    if (arg === '--only') only = args[++i];
    else if (['--prove', '--write-findings'].includes(arg)) flags.add(arg);
    else {
      console.log(`unknown argument ${arg}\nSee the commands at the top of verification/class-fidelity/check.ts.`);
      return 2;
    }
  }
  if (only !== undefined && !existsSync(join(ROOT, UI_DIR, only))) {
    console.log(`OUT OF STEP: --only ${only}: there is no ${UI_DIR}/${only}/.`);
    return 2;
  }
  const context = loadContext();
  const folders = only !== undefined ? [only] : context.locals.map((local) => local.folder);
  if (flags.has('--prove')) return prove(folders, context);

  const checked = folders.map((folder) => checkFolder(folder, context));
  if (flags.has('--write-findings')) {
    rmSync(join(ROOT, FINDINGS_DIR), { recursive: true, force: true });
    mkdirSync(join(ROOT, FINDINGS_DIR), { recursive: true });
    let written = 0;
    for (const entry of checked) {
      if (entry.comparison.findings.length === 0) continue;
      writeFileSync(join(ROOT, FINDINGS_DIR, `${entry.folder}.md`), findingsFile(entry));
      written++;
    }
    console.log(`wrote ${written} files under ${FINDINGS_DIR}/.`);
    return 0;
  }
  const outcomes = checked.map((entry) => report(entry, only !== undefined));
  const failed = outcomes.filter((outcome) => outcome === 'FAIL').length;
  const unknown = Object.keys(RECORDED).filter((folder) => !context.locals.some((local) => local.folder === folder));
  for (const folder of unknown) console.log(`FAIL: ${RECORD} has an entry for ${folder}, and there is no ${UI_DIR}/${folder}/. Delete it.`);
  if (failed + unknown.length === 0) {
    console.log(`  ${SCOPE}`);
    console.log(`  ${LEFT_OUT}`);
  }
  return failed + unknown.length ? 1 : 0;
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  try {
    process.exit(main());
  } catch (error) {
    console.log(`OUT OF STEP: the check cannot read the code or its data:\n  ${(error as Error).message}`);
    process.exit(2);
  }
}
