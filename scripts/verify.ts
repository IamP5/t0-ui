// The one gate for a registry component. How to use it and how to read it:
// .claude/skills/verify-component/SKILL.md.
//
//   pnpm exec tsx scripts/verify.ts <name>            every rule of one component
//   pnpm exec tsx scripts/verify.ts <name> --prove    also break it on purpose: each rule kind must catch a break
//   pnpm exec tsx scripts/verify.ts --paths <files, folders or globs>
//                                                     K2 and the specs under those paths, for code outside src/ui
//   pnpm exec tsx scripts/verify.ts                   everything, and which shadcn names are still missing
//   pnpm exec tsx scripts/verify.ts --expect-all      the same, and fail while one of the names is missing
//   pnpm exec tsx scripts/verify.ts --changed [--base <ref>]
//                                                     what a change reaches, since its merge base with <ref> (origin/main),
//                                                     uncommitted and untracked files included: `<name> --prove` of each
//                                                     changed component, every motion test it reaches, CI's and the ones CI
//                                                     leaves to the agent, and its pages of verification/layout/component-preview.test.ts.
//                                                     scripts/affected.ts says what a change reaches.
//
// K6, class fidelity, runs for every folder that ports a shadcn name: verification/class-fidelity/check.ts.
//
// A component is written once, with `cn-*` names for its look, and ships in eight styles, each with
// its own utilities for a name. K1 and K2 read utilities, so they run in every style, on the tree
// `pnpm gen` writes for it, and each prints one line per style. K6, the conventions, K5 and the
// registry build read the source, which is the same for every style. The specs run in the tree of
// nova, the style the docs app draws: a tree differs from another in the class strings alone, which
// scripts/style-trees.test.ts pins, and the class tokens a spec expects are nova's.
//
// T0_SHARED=1 skips the steps that compile other components' files (the demo render, K5 and the
// registry dry build), for a worker whose neighbors are half done.
//
// Exit 0: every step passed. Exit 1: a rule found a defect. Exit 2: a rule or the harness no
// longer describes the code (OUT OF STEP), which is not a defect of the component.
import { SOURCE_UI_DIR, UI_DIR as TREE_UI_DIR } from '../verification/ui-dir';
import { ensureTrees } from './style-trees';
import { DOCS_STYLE, STYLES } from './styles';
import { spawnSync } from 'node:child_process';
import { existsSync, mkdtempSync, readdirSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

import { pathFiles } from '../verification/class-tokens/check';
import { DEFAULT_BASE, planSince, summary } from './affected';
import { checkRepo, componentTraits } from './conventions';
import { MAP_PATH, readModule, type Kind, type ShadcnComponent, type ShadcnMap } from './gen-shadcn-map';
import { dryBuild, dryShip } from './registry-dry';
import { withTestLock } from './test-lock';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
// The parts, their exports and their meta.json are read where they are written. The specs run
// from the tree of the style the docs app draws, where the `cn-*` names are utilities.
const UI_DIR = SOURCE_UI_DIR;
const EXAMPLES_DIR = 'projects/docs/src/app/examples';
const K1_CHECK = 'verification/text-contrast/check.ts';
const K2_CHECK = 'verification/class-tokens/check.ts';
const K6_CHECK = 'verification/class-fidelity/check.ts';
const K5_SPEC = `${EXAMPLES_DIR}/agent-ready.spec.ts`;
const K5_RECORD = 'verification/agent-ready/recorded.ts';
const PROOF_TITLE = /^catches a broken/;

export type Outcome = 'PASS' | 'FAIL' | 'OUT OF STEP' | 'SKIP';
const EXIT: Readonly<Record<Outcome, number>> = { PASS: 0, SKIP: 0, FAIL: 1, 'OUT OF STEP': 2 };

// ---- Part coverage -----------------------------------------------------------------------

/** One row of `shadcnNames` in a component's meta.json. */
export interface ShadcnName {
  readonly shadcn: string;
  readonly t0: string;
}

/** What one folder under src/ui exports, and the name rows its meta.json records. */
export interface LocalComponent {
  readonly folder: string;
  readonly exports: readonly string[];
  /** cva function name to axis to values. */
  readonly variants: Readonly<Record<string, Readonly<Record<string, readonly string[]>>>>;
  readonly names: readonly ShadcnName[];
}

export function readLocal(root: string, folder: string): LocalComponent {
  const dir = join(root, UI_DIR, folder);
  const exports: string[] = [];
  const variants: Record<string, Record<string, readonly string[]>> = {};
  for (const file of readdirSync(dir).sort()) {
    if (!file.endsWith('.ts') || file.endsWith('.spec.ts') || file.endsWith('.d.ts')) continue;
    const module = readModule(file, readFileSync(join(dir, file), 'utf8'));
    exports.push(...module.exports);
    Object.assign(variants, module.variants);
  }
  const meta = join(dir, `${folder}.meta.json`);
  const names = existsSync(meta) ? ((JSON.parse(readFileSync(meta, 'utf8')) as { shadcnNames?: ShadcnName[] }).shadcnNames ?? []) : [];
  return { folder, exports, variants, names };
}

export function readLocals(root: string): LocalComponent[] {
  return readdirSync(join(root, UI_DIR), { withFileTypes: true })
    .filter((entry) => entry.isDirectory())
    .map((entry) => readLocal(root, entry.name))
    .sort((a, b) => a.folder.localeCompare(b.folder));
}

/** The names a text puts in backticks. */
export const backticked = (text: string): string[] => [...text.matchAll(/`([^`]+)`/g)].map((match) => match[1]!);

/** A t0 selector is its class name with a `t0` prefix: `t0DialogBackdrop` is `DialogBackdrop`. */
const className = (name: string) => name.replace(/^t0(?=[A-Z])/, '');

/** shadcn name to t0 name, from the rows that list the same number of names on both sides. */
function pairs(local: LocalComponent): [string, string][] {
  return local.names.flatMap((row) => {
    const from = backticked(row.shadcn);
    const to = backticked(row.t0);
    return from.length === to.length ? from.map((name, index): [string, string] => [name, className(to[index]!)]) : [];
  });
}

/**
 * The folder that ports the shadcn item `name`: the folder of that name, or else the one folder
 * whose meta.json names `name` in a `shadcnNames` row. Every folder now takes its shadcn name, so
 * the second path is a fallback. Throws when two folders claim one name.
 */
export function folderFor(name: string, locals: readonly LocalComponent[]): string | undefined {
  if (locals.some((local) => local.folder === name)) return name;
  const claims = locals.filter((local) => local.names.some((row) => backticked(row.shadcn).includes(name)));
  if (claims.length > 1)
    throw new Error(`the shadcn name ${name} is claimed by the shadcnNames of ${claims.map((local) => local.folder).join(' and ')}. Keep one.`);
  return claims[0]?.folder;
}

export interface Coverage {
  readonly shadcn: string;
  readonly folder: string;
  readonly same: readonly string[];
  /** `shadcn name -> local name`. */
  readonly mapped: readonly string[];
  /** Names with no local part, which a `shadcnNames` row explains. */
  readonly explained: readonly string[];
  /** Names with neither a local part, nor a mapping, nor a reason. Each is a failure. */
  readonly missing: readonly string[];
}

/**
 * The local name that stands in for the shadcn name `name`: the same name, or the one a
 * `shadcnNames` row pairs it with, by the name itself or by its prefix. `has` holds the local
 * names to choose from, the folder's exports unless given.
 */
export function standIn(name: string, local: LocalComponent, has: ReadonlySet<string> = new Set(local.exports)): string | undefined {
  const named = pairs(local);
  if (has.has(name)) return name;
  for (const [from, to] of named) if (from === name && has.has(to)) return to;
  // The longest prefix first, so `DropdownMenuSub` wins over `DropdownMenu` when both are recorded.
  for (const [from, to] of [...named].sort((a, b) => b[0].length - a[0].length)) {
    if (/^[A-Za-z]/.test(from) && name.startsWith(from) && has.has(to + name.slice(from.length))) return to + name.slice(from.length);
  }
  return undefined;
}

/**
 * Says how each export and each variant value of one shadcn component is covered by a folder.
 * Covered means: a local export of the same name; or a mapping recorded in `shadcnNames`, either
 * the name itself or its prefix (`DropdownMenu` -> `Menu` also maps `DropdownMenuItem` ->
 * `MenuItem`); or the name in backticks in the `shadcn` text of a row, which is a recorded reason.
 */
export function cover(shadcn: string, component: ShadcnComponent, local: LocalComponent): Coverage {
  const reasons = new Set(local.names.flatMap((row) => backticked(row.shadcn)));
  const same: string[] = [];
  const mapped: string[] = [];
  const explained: string[] = [];
  const missing: string[] = [];
  const localName = (name: string) => standIn(name, local);

  for (const name of component.exports) {
    const found = localName(name);
    if (found === name) same.push(name);
    else if (found !== undefined) mapped.push(`${name} -> ${found}`);
    else if (reasons.has(name)) explained.push(name);
    else missing.push(name);
  }
  for (const [fn, axes] of Object.entries(component.variants)) {
    const localFn = localName(fn);
    // A cva function with no local stand-in is already listed above, explained or missing.
    if (localFn === undefined) continue;
    for (const [axis, values] of Object.entries(axes)) {
      for (const value of values) {
        const label = `${fn} ${axis}=${value}`;
        if (local.variants[localFn]?.[axis]?.includes(value)) same.push(label);
        else if (reasons.has(`${axis}=${value}`) || reasons.has(axis)) explained.push(label);
        else missing.push(label);
      }
    }
  }
  return { shadcn, folder: local.folder, same, mapped, explained, missing };
}

export const coverLine = (c: Coverage): string => {
  const total = c.same.length + c.mapped.length + c.explained.length + c.missing.length;
  const parts = [
    `${c.same.length} by the same name`,
    ...(c.mapped.length ? [`${c.mapped.length} mapped (${c.mapped.join(', ')})`] : []),
    ...(c.explained.length ? [`${c.explained.length} explained in shadcnNames (${c.explained.join(', ')})`] : []),
  ];
  const head = `${c.folder} covers ${total - c.missing.length} of the ${total} exports and variant values of shadcn ${c.shadcn}: ${parts.join(', ')}.`;
  return c.missing.length
    ? `${head}\n  NOT COVERED: ${c.missing.join(', ')}.\n  Add the part, or record in ${UI_DIR}/${c.folder}/${c.folder}.meta.json under shadcnNames which local part stands in for it, or why there is none.`
    : head;
};

export function readMap(root: string): ShadcnMap {
  return JSON.parse(readFileSync(join(root, MAP_PATH), 'utf8')) as ShadcnMap;
}

/** The shadcn names a folder ports. */
export function portedBy(folder: string, map: ShadcnMap, locals: readonly LocalComponent[]): string[] {
  return Object.keys(map.components).filter((name) => folderFor(name, locals) === folder);
}

// ---- The K3 and K4 rules, as the JSON report of a test run tells them -----------------------

export interface RuleMeta {
  readonly kind: 'K3' | 'K4' | 'K5';
  readonly proof: boolean;
  readonly summary: string;
  /** K5 only: what the rule found. A test that passed with failures found exactly the recorded ones. */
  readonly failures?: readonly string[];
  /** K5 only: each t0 attribute on a ui-sdk part of the demo or the lab, with the kind of bridge entry it belongs to. */
  readonly parts?: readonly { readonly attribute: string; readonly kind: string | null }[];
}

export interface Reported {
  readonly file: string;
  readonly title: string;
  readonly status: string;
  readonly failure: string;
  readonly rule?: RuleMeta;
}

interface JsonReport {
  testResults: {
    name: string;
    message?: string;
    assertionResults: { title: string; status: string; failureMessages?: string[]; meta?: { t0?: RuleMeta } }[];
  }[];
}

export function readReport(text: string): Reported[] {
  return (JSON.parse(text) as JsonReport).testResults.flatMap((file) => [
    // A file that fails before any test runs has no assertion to carry the error.
    ...(file.assertionResults.length === 0
      ? [{ file: file.name, title: '(the file did not load)', status: 'failed', failure: file.message ?? '' }]
      : []),
    ...file.assertionResults.map((test) => ({
      file: file.name,
      title: test.title,
      status: test.status,
      failure: (test.failureMessages ?? []).join('\n'),
      rule: test.meta?.t0,
    })),
  ]);
}

export interface Judgement {
  /** One line per rule that passed: its scope and bound. */
  readonly lines: readonly string[];
  /** A rule kind the component must carry and does not, or a proof that is not one. */
  readonly problems: readonly string[];
}

/**
 * Checks that the tests of one component carry the rule kinds it needs. `required` comes from the
 * shadcn map. With `prove`, each kind that is required or present also needs a passing fail proof.
 */
export function judge(tests: readonly Reported[], required: readonly Kind[], prove: boolean): Judgement {
  const lines: string[] = [];
  const problems: string[] = [];
  const passed = tests.filter((test) => test.status === 'passed');

  for (const test of passed) {
    if (PROOF_TITLE.test(test.title) && !test.rule?.proof)
      problems.push(`"${test.title}" is named as a fail proof and does not end in catches(). A proof runs the rule on a forkPart copy and passes the result to catches().`);
    if (test.rule?.proof && !PROOF_TITLE.test(test.title))
      problems.push(`"${test.title}" is a fail proof. Start its title with "catches a broken" so a reader and --prove can find it.`);
  }
  for (const kind of ['K3', 'K4'] as const) {
    const rules = passed.filter((test) => test.rule?.kind === kind && !test.rule.proof);
    const proofs = passed.filter((test) => test.rule?.kind === kind && test.rule.proof && PROOF_TITLE.test(test.title));
    for (const test of rules) lines.push(test.rule!.summary);
    if (required.includes(kind) && rules.length === 0)
      problems.push(`no ${kind} rule: no passing test gives a ${kind} result to holds(). The shadcn map asks this component for ${required.join(', ')}.`);
    if (!prove) continue;
    for (const test of proofs) lines.push(`${kind} proof, "${test.title}": ${test.rule!.summary}`);
    if ((required.includes(kind) || rules.length > 0) && proofs.length === 0)
      problems.push(`no ${kind} fail proof: no passing test titled "catches a broken ..." gives a ${kind} result to catches(). A rule nobody has seen fail proves nothing.`);
  }
  return { lines, problems };
}

// ---- K5, agent-ready ---------------------------------------------------------------------------

/**
 * Says why the demo and the lab of a component do not show its own parts to an agent, or
 * `undefined` when one of them does. `attributes` are the t0 attributes of the parts that host a
 * ui-sdk directive. One of them must sit on a ui-sdk part, of the demo or of the lab, whose
 * `data-slot` belongs to an entry of the bridge. `parts` holds the ui-sdk parts of both.
 */
export function missingEntry(folder: string, attributes: readonly string[], parts: NonNullable<RuleMeta['parts']>): string | undefined {
  const own = new Set(attributes.map((attribute) => attribute.toLowerCase()));
  const shown = parts.filter((part) => own.has(part.attribute));
  if (shown.some((part) => part.kind !== null)) return undefined;
  return (
    `demo and lab: no entry of the bridge belongs to a part of ${folder}. Its parts that host a ui-sdk directive are ${attributes.join(', ')}, and the demo and the lab ` +
    (shown.length ? `render ${shown.map((part) => part.attribute).join(', ')} with no entry behind them.` : 'render none of them as a ui-sdk part.') +
    ` Use the part in ${EXAMPLES_DIR}/${folder}-demo.ts, or in ${folder}-lab.ts when shadcn's demo has none, and keep its ui-sdk directive in hostDirectives.`
  );
}

export interface K5Judgement {
  readonly outcome: Outcome;
  readonly lines: readonly string[];
}

/**
 * The verdict of K5 for one component, from the tests of the K5 spec that ran. `interactive` and
 * `attributes` come from the component's source. With `prove`, every fail proof must have passed,
 * and the entry check must fail on a demo and a lab with no parts.
 */
export function judgeK5(folder: string, tests: readonly Reported[], interactive: boolean, attributes: readonly string[], prove: boolean): K5Judgement {
  const rule = tests.find((test) => test.rule?.kind === 'K5' && !test.rule.proof && test.title.startsWith(`${folder} is agent-ready`));
  if (!rule?.rule) return { outcome: 'OUT OF STEP', lines: [`no test named "${folder} is agent-ready ..." ran in ${K5_SPEC}.`] };
  const failures = rule.rule.failures ?? [];
  const recorded = failures.map((failure) => `RECORDED in ${K5_RECORD}, still to fix: ${failure}`);
  const missing = interactive ? missingEntry(folder, attributes, rule.rule.parts ?? []) : undefined;
  const lines = [rule.rule.summary, ...(interactive ? [] : [`${folder} forwards no ui-sdk output, so its demo and its lab owe no entry of their own.`]), ...recorded];
  if (missing) return { outcome: 'FAIL', lines: [...lines, missing] };
  if (!prove) return { outcome: 'PASS', lines };

  const proofs = tests.filter((test) => test.rule?.kind === 'K5' && test.rule.proof && PROOF_TITLE.test(test.title));
  const caught = proofs.filter((test) => test.status === 'passed').map((test) => test.rule!.summary);
  let total = proofs.length;
  if (interactive) {
    total++;
    const broken = missingEntry(folder, attributes, []);
    if (broken) caught.push(`caught a demo and a lab that render no part of ${folder}: ${broken}`);
  }
  const proved = `PROVED ${caught.length}/${total}: K5 failed on each broken page.`;
  return { outcome: total > 0 && caught.length === total ? 'PASS' : 'FAIL', lines: [...lines, ...caught.map((line) => `K5 proof, ${line}`), proved] };
}

// ---- Steps -----------------------------------------------------------------------------------

export interface StepResult {
  readonly name: string;
  readonly outcome: Outcome;
  readonly seconds: number;
  /** What the step covered, or what it found. */
  readonly lines: readonly string[];
}

const bin = (name: string) => join(ROOT, 'node_modules/.bin', name);

function exec(command: string, args: readonly string[], env: Readonly<Record<string, string>> = {}): { code: number; out: string } {
  const result = spawnSync(bin(command), args, {
    cwd: ROOT,
    encoding: 'utf8',
    env: { ...process.env, NO_COLOR: '1', FORCE_COLOR: '0', CI: '1', ...env },
    maxBuffer: 64 * 1024 * 1024,
  });
  if (result.error) return { code: 2, out: `could not run ${command}: ${result.error.message}` };
  return { code: result.status ?? 2, out: `${result.stdout}${result.stderr}` };
}

const tail = (text: string, count = 60): string[] => {
  const lines = text.split('\n').filter((line) => line.trim() !== '');
  return lines.length > count ? [`… ${lines.length - count} lines above`, ...lines.slice(-count)] : lines;
};

async function step(name: string, body: () => Omit<StepResult, 'name' | 'seconds'> | Promise<Omit<StepResult, 'name' | 'seconds'>>): Promise<StepResult> {
  const start = performance.now();
  let result: Omit<StepResult, 'name' | 'seconds'>;
  try {
    result = await body();
  } catch (error) {
    result = { outcome: 'OUT OF STEP', lines: [(error as Error).message] };
  }
  const done: StepResult = { name, seconds: (performance.now() - start) / 1000, ...result };
  console.log(`${done.outcome.padEnd(11)} ${name}  (${done.seconds.toFixed(1)}s)`);
  for (const line of done.lines) console.log(line.split('\n').map((part) => `    ${part}`).join('\n'));
  return done;
}

const skip = (name: string, why: string) => step(name, () => ({ outcome: 'SKIP', lines: [why] }));

/** Lines of a check's output that a passing step prints with the indented lines under them. */
export interface Block {
  readonly heading: RegExp;
  /** Printed after the block, to say what it means for the verdict. */
  readonly note: string;
}

/**
 * The lines of a check's output that a passing step prints: each line `keep` matches, and each
 * line `block.heading` matches with the indented lines that follow it.
 */
export function keptLines(out: string, keep: RegExp, block?: Block): string[] {
  const kept: string[] = [];
  let under = false;
  for (const line of out.split('\n')) {
    const heads = block?.heading.test(line) ?? false;
    if (under && !heads && !/^\s+\S/.test(line)) {
      under = false;
      kept.push(block!.note);
    }
    under ||= heads;
    if (under) kept.push(heads ? line.trim() : line.trimEnd());
    else if (keep.test(line)) kept.push(line.trim());
  }
  if (under) kept.push(block!.note);
  // A check that runs in every style says what it covers once per style, in the same words.
  return kept.filter((line, index) => kept.indexOf(line) === index);
}

/** The verdict of a check that prints its own and exits 0, 1 or 2: K1 and K2. */
export function checkVerdict(
  { code, out }: { readonly code: number; readonly out: string },
  keep: RegExp,
  needsProof: boolean,
  block?: Block,
): Omit<StepResult, 'name' | 'seconds'> {
  if (code !== 0) return { outcome: code === 1 ? 'FAIL' : 'OUT OF STEP', lines: tail(out) };
  // A check that runs in every style proves each one, and prints one PROVED line per style.
  const tried = [...out.matchAll(/PROVED (\d+)\/(\d+)/g)].reduce((sum, match) => sum + Number(match[2]), 0);
  if (needsProof && tried === 0)
    return { outcome: 'FAIL', lines: [...tail(out, 5), 'No break was tried, so this rule kind has no fail proof for the component.'] };
  return { outcome: 'PASS', lines: keptLines(out, keep, block) };
}

/** Which styles a run checks, for the first lines of its output. */
const IN_STYLES = `K1 and K2 run in every style: ${STYLES.join(', ')}. The specs run in ${DOCS_STYLE}, and the other rules read the source, which is one for every style.`;

const check = (script: string, args: readonly string[], keep: RegExp, needsProof: boolean, block?: Block) =>
  checkVerdict(exec('tsx', [script, ...args]), keep, needsProof, block);

/** The styles K1 and K2 run in: every style the registry ships. Each check prints one verdict per style. */
export const EVERY_STYLE = ['--style', 'all'] as const;
export const K1_LINES = /^(text-contrast|UNCHANGED|PROVED|ALL STYLES|Every covered source)/;
/**
 * A model whose sources changed since someone last read it against them. verify-text-contrast says
 * this line is about sync and does not change the exit code: the class strings and the palettes are
 * read fresh on every run. So the step passes, and it shows which hand-written models to re-read.
 */
export const K1_STALE: Block = {
  heading: /^SOURCES CHANGED/,
  note: 'Not a failure: the colors above were read from the sources as they are now. Re-read each model listed against its sources, as the sync point of the verify-text-contrast skill says, then move its `confirmed` forward.',
};
const K2_LINES = /^\s*(PASS|Scope|Not covered|PROVED|ALL STYLES)/;
/** K6 prints one RECORDED line for each failure its record lists, which `conclude` counts. */
export const K6_LINES = /^\s*(PASS|RECORDED|NOT COMPARED|Scope|Not covered|PROVED)/;

interface TestRun {
  readonly code: number;
  readonly out: string;
  readonly tests: Reported[] | undefined;
}

/** Runs `ng test <project>` or vitest on the packages, and reads the JSON report. A whole `ng test`
 * project holds the machine-wide test lock of scripts/test-lock.ts. A run of a few spec files does
 * not: three `pnpm verify button` at once took 14 to 15 seconds each, against 13 alone.
 */
function runTests(runner: 'registry' | 'docs' | 'packages', args: readonly string[], env: Readonly<Record<string, string>> = {}): TestRun {
  const dir = mkdtempSync(join(tmpdir(), 't0-verify-'));
  const report = join(dir, 'report.json');
  try {
    const ng = () => exec('ng', ['test', runner, '--watch=false', '--reporters', 'default', '--reporters', 'json', '--output-file', report, ...args], env);
    const { code, out } =
      runner === 'packages'
        ? exec('vitest', ['run', '--config', 'vitest.packages.config.ts', '--reporter', 'default', '--reporter', 'json', '--outputFile', report, ...args], env)
        : args.includes('--include')
          ? ng()
          : withTestLock(`pnpm verify, ng test ${runner}`, ng);
    return { code, out, tests: existsSync(report) ? readReport(readFileSync(report, 'utf8')) : undefined };
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}

/** The verdict of a test run: a harness fault is OUT OF STEP, a failed test is FAIL. */
function testVerdict(run: TestRun, what: string): Omit<StepResult, 'name' | 'seconds'> | undefined {
  if (run.tests === undefined)
    return { outcome: 'OUT OF STEP', lines: [`${what} did not build or did not run, so nothing was checked:`, ...tail(run.out, 40)] };
  const failed = run.tests.filter((test) => test.status === 'failed');
  if (failed.length === 0 && run.code === 0) return undefined;
  if (failed.length === 0) return { outcome: 'OUT OF STEP', lines: [`${what} exited ${run.code} with no failed test:`, ...tail(run.out, 40)] };
  const harness = failed.every((test) => /HARNESS:|NONDETERMINISTIC/.test(test.failure));
  return {
    outcome: harness ? 'OUT OF STEP' : 'FAIL',
    lines: failed.flatMap((test) => [`${test.file.slice(ROOT.length + 1)} > ${test.title}`, ...tail(withoutStack(test.failure), 30).map((line) => `  ${line}`)]),
  };
}

/** A failure message without the stack frames under it. */
const withoutStack = (text: string) =>
  text
    .split('\n')
    .filter((line) => !/^\s+at .*(node_modules|node:|<anonymous>|:\d+:\d+\)?$)/.test(line))
    .join('\n');

/** The spec files a run was asked for that its report does not name. ng test says nothing about a file it does not find beside one it does. */
export function notRun(files: readonly string[], tests: readonly Reported[], root: string): string[] {
  const ran = new Set(tests.map((test) => resolve(root, test.file)));
  return files.filter((file) => !ran.has(resolve(root, file)));
}

const count = (tests: readonly Reported[]) => `${tests.filter((test) => test.status === 'passed').length} tests passed`;

function coverageStep(folders: readonly string[], map: ShadcnMap, locals: readonly LocalComponent[]): Omit<StepResult, 'name' | 'seconds'> {
  const lines: string[] = [];
  let missing = 0;
  for (const folder of folders) {
    const local = locals.find((entry) => entry.folder === folder)!;
    const ported = portedBy(folder, map, locals);
    if (ported.length === 0) lines.push(`${folder} is not one of the ${Object.keys(map.components).length} shadcn names in ${MAP_PATH}, so there is no part list to cover.`);
    for (const name of ported) {
      const coverage = cover(name, map.components[name]!, local);
      missing += coverage.missing.length;
      lines.push(coverLine(coverage));
    }
  }
  return { outcome: missing ? 'FAIL' : 'PASS', lines };
}

async function dryStep(name?: string): Promise<Omit<StepResult, 'name' | 'seconds'>> {
  try {
    const registry = dryBuild(ROOT);
    if (name !== undefined && !registry.items.some((item) => item.name === name))
      return { outcome: 'FAIL', lines: [`the registry builds, and it has no item named "${name}".`] };
    // The item as each style ships it: a name a style cannot write out fails here.
    if (name !== undefined) await dryShip(registry, name, ROOT);
    return { outcome: 'PASS', lines: [`the registry builds in memory with ${registry.items.length} items${name ? `, ${name} among them, in every style` : ''}. Nothing was written.`] };
  } catch (error) {
    return { outcome: 'FAIL', lines: [`the registry does not build: ${(error as Error).message}`] };
  }
}

function conclude(label: string, results: readonly StepResult[], start: number): number {
  const code = Math.max(...results.map((result) => EXIT[result.outcome]));
  const bad = results.filter((result) => EXIT[result.outcome] !== 0).map((result) => `${result.name} (${result.outcome})`);
  const skipped = results.filter((result) => result.outcome === 'SKIP').map((result) => result.name);
  const seconds = ((performance.now() - start) / 1000).toFixed(1);
  console.log('');
  const recorded = results.flatMap((result) => result.lines).filter((line) => line.startsWith('RECORDED')).length;
  if (code === 0)
    console.log(
      `VERIFIED ${label} in ${seconds}s: ${results.length - skipped.length} steps passed${skipped.length ? `, ${skipped.length} skipped (${skipped.join(', ')})` : ''}` +
        `${recorded ? `, with ${recorded} recorded ${recorded > 1 ? 'failures' : 'failure'} still to fix` : ''}.`,
    );
  else console.log(`${code === 1 ? 'FAILED' : 'OUT OF STEP'} ${label} in ${seconds}s: ${bad.join(', ')}.`);
  return code;
}

// ---- verify <name> ---------------------------------------------------------------------------

async function verifyOne(asked: string, prove: boolean): Promise<number> {
  const start = performance.now();
  const map = readMap(ROOT);
  const locals = readLocals(ROOT);
  const folder = folderFor(asked, locals);
  if (folder === undefined) {
    console.log(`OUT OF STEP: there is no ${UI_DIR}/${asked}/, and no meta.json there names ${asked} under shadcnNames.`);
    return 2;
  }
  const shared = process.env['T0_SHARED'] === '1';
  const ported = portedBy(folder, map, locals);
  const hasModel = existsSync(join(ROOT, 'verification/text-contrast/model', `${folder}.ts`));
  // A component outside the map still needs its classes to compile and its contract to hold.
  const required: Kind[] = ported.length ? [...new Set(ported.flatMap((name) => map.components[name]!.rules))].sort() : ['K2', 'K3'];
  console.log(
    `verify ${folder}${folder === asked ? '' : ` (asked as ${asked})`}${prove ? ' --prove' : ''}: ` +
      (ported.length ? `the port of shadcn ${ported.join(', ')}` : 'not a shadcn name') +
      `, rule kinds ${required.join(' ')}${shared ? ', T0_SHARED=1' : ''}\n${IN_STYLES}\n`,
  );
  const results: StepResult[] = [];
  const only = ['--only', folder];

  if (required.includes('K1') || hasModel) {
    results.push(await step('K1 text contrast', () => check(K1_CHECK, [...only, ...EVERY_STYLE], K1_LINES, false, K1_STALE)));
    if (prove) results.push(await step('K1 fail proofs', () => check(K1_CHECK, ['--prove', ...only, ...EVERY_STYLE], K1_LINES, true)));
  } else results.push(await skip('K1 text contrast', `the shadcn map asks ${folder} for ${required.join(', ')} only, and it has no model.`));

  results.push(await step('K2 class tokens', () => check(K2_CHECK, [...only, ...EVERY_STYLE], K2_LINES, false)));
  if (prove) results.push(await step('K2 fail proofs', () => check(K2_CHECK, ['--prove', ...only, ...EVERY_STYLE], K2_LINES, true)));

  // A component with no class token has nothing to break, so the check's own exit code is the proof.
  results.push(await step('K6 class fidelity', () => check(K6_CHECK, only, K6_LINES, false)));
  if (prove) results.push(await step('K6 fail proofs', () => check(K6_CHECK, ['--prove', ...only], K6_LINES, false)));

  results.push(
    await step(`K3 and K4 rules, and the specs of ${folder}`, () => {
      if (!readdirSync(join(ROOT, UI_DIR, folder)).some((file) => file.endsWith('.spec.ts')))
        return { outcome: 'FAIL', lines: [`${UI_DIR}/${folder}/ has no .spec.ts file. The rules go in ${folder}.verify.spec.ts.`] };
      // The specs run from the nova tree, which is outside the project's source root, so the path is whole.
      const run = runTests('registry', ['--include', join(ROOT, TREE_UI_DIR, folder, '**/*.spec.ts')]);
      const verdict = testVerdict(run, `the specs under ${UI_DIR}/${folder}/`);
      if (verdict) return verdict;
      const judgement = judge(run.tests!, required, prove);
      return {
        outcome: judgement.problems.length ? 'FAIL' : 'PASS',
        lines: [`${count(run.tests!)} in ${new Set(run.tests!.map((test) => test.file)).size} spec files.`, ...judgement.lines, ...judgement.problems],
      };
    }),
  );

  if (shared) {
    results.push(await skip('demo render', 'T0_SHARED=1: the docs test build compiles every component.'));
    results.push(await skip('K5 agent-ready', 'T0_SHARED=1: the docs test build compiles every component.'));
  } else {
    // One docs test run serves both steps: the build is most of its time.
    let docs: TestRun | undefined;
    const fromSpec = (spec: string): TestRun => {
      const tests = docs!.tests!.filter((test) => test.file.split('\\').join('/').endsWith(spec));
      return { out: docs!.out, tests, code: tests.some((test) => test.status === 'failed') ? 1 : 0 };
    };
    results.push(
      await step('demo render', () => {
        if (!existsSync(join(ROOT, EXAMPLES_DIR, `${folder}-demo.ts`)))
          return { outcome: 'FAIL', lines: [`there is no ${EXAMPLES_DIR}/${folder}-demo.ts.`] };
        const gen = exec('tsx', ['scripts/gen-examples.ts']);
        if (gen.code !== 0) return { outcome: 'OUT OF STEP', lines: tail(gen.out) };
        const filter = `( ${folder} demo | ${folder} is agent-ready|K5 fail proofs )`;
        docs = runTests('docs', ['--include', `${EXAMPLES_DIR}/examples.spec.ts`, '--include', K5_SPEC, '--filter', filter]);
        if (docs.tests === undefined) return testVerdict(docs, 'the docs tests')!;
        const run = fromSpec('/examples.spec.ts');
        const verdict = testVerdict(run, 'the demo test');
        if (verdict) return verdict;
        const ran = run.tests!.filter((test) => test.status === 'passed' && test.title.startsWith(`${folder} demo `));
        return ran.some((test) => test.title.startsWith(`${folder} demo renders`))
          ? { outcome: 'PASS', lines: [`${ran.length} tests passed: the demo renders, every control has a name, and its source follows the file contract.`] }
          : { outcome: 'OUT OF STEP', lines: [`no test named "${folder} demo renders ..." ran in ${EXAMPLES_DIR}/examples.spec.ts.`] };
      }),
    );
    results.push(
      await step('K5 agent-ready', () => {
        if (docs?.tests === undefined) return { outcome: 'OUT OF STEP', lines: ['the docs tests did not run, so K5 checked nothing. See the demo render step.'] };
        const run = fromSpec('/agent-ready.spec.ts');
        const verdict = testVerdict(run, 'the K5 spec');
        if (verdict) return verdict;
        const traits = componentTraits({ path: `${UI_DIR}/${folder}/${folder}.ts`, text: readFileSync(join(ROOT, UI_DIR, folder, `${folder}.ts`), 'utf8') });
        return judgeK5(folder, run.tests!, traits.interactive, traits.sdkAttributes, prove);
      }),
    );
  }

  results.push(
    await step('conventions', () => {
      // The same call scripts/conventions.test.ts makes under T0_ONLY, in process so each violation prints whole.
      const violations = checkRepo(ROOT, folder);
      const recorded = violations
        .filter((violation) => violation.recorded)
        .map((violation) => `RECORDED in scripts/conventions.ts, still to fix: ${violation.file}: ${violation.message}`);
      const fresh = violations.filter((violation) => !violation.recorded);
      return fresh.length
        ? { outcome: 'FAIL', lines: [...fresh.map((violation) => `${violation.file}: ${violation.message}`), ...recorded] }
        : { outcome: 'PASS', lines: [`every ${recorded.length ? 'other ' : ''}convention of scripts/conventions.ts holds in ${folder}.`, ...recorded] };
    }),
  );

  if (shared) results.push(await skip('registry dry build', 'T0_SHARED=1: the registry build reads every component.'));
  else results.push(await step('registry dry build', () => dryStep(folder)));

  results.push(await step('part coverage', () => coverageStep([folder], map, locals)));
  return conclude(`${folder}${prove ? ' --prove' : ''}`, results, start);
}

// ---- verify --paths --------------------------------------------------------------------------

async function verifyPaths(paths: readonly string[], prove: boolean): Promise<number> {
  const start = performance.now();
  console.log(`verify --paths ${paths.join(' ')}${prove ? ' --prove' : ''}\n`);
  const results: StepResult[] = [];
  // K2 reads class tokens from sources: .ts files that are not specs, and .html files.
  const sources = pathFiles(paths);
  const specs = pathFiles(paths, (path) => path.endsWith('.spec.ts') || path.endsWith('.test.ts'));
  if (sources.length === 0 && specs.length === 0) {
    console.log(`OUT OF STEP: --paths ${paths.join(' ')} matches no source file and no spec, so nothing was checked.`);
    return EXIT['OUT OF STEP'];
  }
  if (sources.length === 0) {
    results.push(await skip('K2 class tokens', 'no .ts or .html source file is under these paths, so there is no class token to check.'));
  } else {
    results.push(await step('K2 class tokens', () => check(K2_CHECK, ['--paths', ...paths], K2_LINES, false)));
    if (prove) results.push(await step('K2 fail proofs', () => check(K2_CHECK, ['--prove', '--paths', ...paths], K2_LINES, false)));
  }

  const groups: [string, 'registry' | 'docs' | 'packages', string[]][] = [
    ['registry', 'registry', specs.filter((path) => path.startsWith('projects/registry/'))],
    ['docs', 'docs', specs.filter((path) => path.startsWith('projects/docs/'))],
    ['packages and scripts', 'packages', specs.filter((path) => !path.startsWith('projects/'))],
  ];
  if (specs.length === 0) results.push(await skip('specs', 'no .spec.ts or .test.ts file is under these paths.'));
  for (const [label, runner, files] of groups) {
    if (files.length === 0) continue;
    results.push(
      await step(`specs (${label})`, () => {
        if (runner === 'docs') {
          const gen = exec('tsx', ['scripts/gen-examples.ts']);
          if (gen.code !== 0) return { outcome: 'OUT OF STEP', lines: tail(gen.out) };
        }
        // ng test reads a relative path from the source root of the project, and the trees are outside it.
        const run = runTests(runner, runner === 'packages' ? files : files.flatMap((file) => ['--include', join(ROOT, file)]));
        const verdict = testVerdict(run, `the specs (${label})`);
        if (verdict) return verdict;
        const left = notRun(files, run.tests!, ROOT);
        if (left.length) return { outcome: 'OUT OF STEP', lines: [`${left.length} of ${files.length} files did not run: ${left.join(', ')}.`] };
        const judgement = judge(run.tests!, [], prove);
        return {
          outcome: judgement.problems.length ? 'FAIL' : 'PASS',
          lines: [`${count(run.tests!)} in ${files.length} files: ${files.join(', ')}.`, ...judgement.lines, ...judgement.problems],
        };
      }),
    );
  }
  return conclude(`--paths ${paths.join(' ')}`, results, start);
}

// ---- verify (everything) ----------------------------------------------------------------------

async function verifyAll(prove: boolean, expectAll: boolean): Promise<number> {
  const start = performance.now();
  const map = readMap(ROOT);
  const locals = readLocals(ROOT);
  const shared = process.env['T0_SHARED'] === '1';
  const names = Object.keys(map.components);
  console.log(`verify everything${prove ? ' --prove' : ''}${expectAll ? ' --expect-all' : ''}: ${locals.length} components under ${UI_DIR}, ${names.length} shadcn names\n${IN_STYLES}\n`);
  const results: StepResult[] = [];

  results.push(await step('K1 text contrast', () => check(K1_CHECK, EVERY_STYLE, K1_LINES, false, K1_STALE)));
  if (prove) results.push(await step('K1 fail proofs', () => check(K1_CHECK, ['--prove', ...EVERY_STYLE], K1_LINES, true)));
  results.push(await step('K2 class tokens', () => check(K2_CHECK, EVERY_STYLE, K2_LINES, false)));
  if (prove) results.push(await step('K2 fail proofs', () => check(K2_CHECK, ['--prove', ...EVERY_STYLE], K2_LINES, true)));
  results.push(await step('K6 class fidelity', () => check(K6_CHECK, [], K6_LINES, false)));
  if (prove) results.push(await step('K6 fail proofs', () => check(K6_CHECK, ['--prove'], K6_LINES, true)));

  results.push(
    await step('K3 and K4 rules, and every registry spec', () => {
      const run = runTests('registry', []);
      const verdict = testVerdict(run, 'ng test registry');
      if (verdict) return verdict;
      const lines = [`${count(run.tests!)}.`];
      let problems = 0;
      for (const local of locals) {
        const ported = portedBy(local.folder, map, locals);
        const required: Kind[] = ported.length ? [...new Set(ported.flatMap((name) => map.components[name]!.rules))] : ['K2', 'K3'];
        const judgement = judge(
          run.tests!.filter((test) => test.file.split('\\').join('/').includes(`/${TREE_UI_DIR}/${local.folder}/`)),
          required,
          prove,
        );
        problems += judgement.problems.length;
        lines.push(...judgement.lines, ...judgement.problems.map((problem) => `${local.folder}: ${problem}`));
      }
      return { outcome: problems ? 'FAIL' : 'PASS', lines };
    }),
  );

  results.push(
    await step('packages and scripts tests, conventions among them', () => {
      const run = runTests('packages', []);
      return testVerdict(run, 'the packages tests') ?? { outcome: 'PASS', lines: [`${count(run.tests!)}.`] };
    }),
  );

  if (shared) {
    results.push(await skip('docs tests, every demo render among them', 'T0_SHARED=1.'));
    results.push(await skip('registry dry build', 'T0_SHARED=1.'));
  } else {
    results.push(
      await step('docs tests, every demo render among them', () => {
        const gen = exec('tsx', ['scripts/gen-examples.ts']);
        if (gen.code !== 0) return { outcome: 'OUT OF STEP', lines: tail(gen.out) };
        const run = runTests('docs', []);
        return testVerdict(run, 'ng test docs') ?? { outcome: 'PASS', lines: [`${count(run.tests!)}.`] };
      }),
    );
    results.push(await step('registry dry build', () => dryStep()));
  }

  results.push(await step('part coverage', () => coverageStep(locals.map((local) => local.folder), map, locals)));
  results.push(
    await step('shadcn names', () => {
      const missing = names.filter((name) => folderFor(name, locals) === undefined);
      const line = `${names.length - missing.length} of the ${names.length} shadcn names have a folder under ${UI_DIR}.`;
      if (missing.length === 0) return { outcome: 'PASS', lines: [line] };
      return {
        outcome: expectAll ? 'FAIL' : 'PASS',
        lines: [line, `${missing.length} missing: ${missing.join(', ')}.`, ...(expectAll ? [] : ['Not a failure without --expect-all.'])],
      };
    }),
  );
  return conclude('everything', results, start);
}

// ---- verify --changed -------------------------------------------------------------------------

const PREVIEW_TEST = 'verification/layout/component-preview.test.ts';
const OUTCOME_OF: Readonly<Record<number, Outcome>> = { 0: 'PASS', 1: 'FAIL' };

async function verifyChanged(base: string): Promise<number> {
  const start = performance.now();
  const { files: changed, plan: affected } = planSince(base, true, ROOT);
  console.log(`verify --changed --base ${base}, uncommitted and untracked files included\n\n${summary(affected, changed.length, base)}\n`);
  const motion = [...affected.motion.ci, ...affected.motion.agent];
  const { components, previews } = affected;
  if (components.length === 0 && motion.length === 0 && previews !== 'all' && previews.length === 0) {
    console.log('Nothing to verify: the change reaches no component, no motion test and no preview page.');
    return 0;
  }
  const results: StepResult[] = [];
  for (const name of components) {
    if (!existsSync(join(ROOT, UI_DIR, name))) results.push(await skip(`verify ${name} --prove`, `${UI_DIR}/${name}/ is gone, so there is no component to verify.`));
    else results.push(await step(`verify ${name} --prove`, async () => ({ outcome: OUTCOME_OF[await verifyOne(name, true)] ?? 'OUT OF STEP', lines: [] })));
  }
  if (motion.length === 0) results.push(await skip('motion tests', 'no motion test reaches a changed file.'));
  else
    results.push(
      await step(`motion tests, ${affected.motion.ci.length} that CI runs and ${affected.motion.agent.length} it leaves to the agent`, () => {
        const run = runTests('packages', motion);
        const verdict = testVerdict(run, 'the motion tests');
        if (verdict) return verdict;
        const left = notRun(motion, run.tests!, ROOT);
        if (left.length) return { outcome: 'OUT OF STEP', lines: [`${left.length} of ${motion.length} files did not run: ${left.join(', ')}.`] };
        return { outcome: 'PASS', lines: [`${count(run.tests!)} in ${motion.length} files.`] };
      }),
    );
  if (previews !== 'all' && previews.length === 0) results.push(await skip('preview pages', 'no preview page draws a changed file.'));
  else
    results.push(
      await step(`preview pages: ${previews === 'all' ? 'all' : previews.join(', ')}`, () => {
        const run = runTests('packages', [PREVIEW_TEST], previews === 'all' ? {} : { T0_PREVIEW_NAMES: previews.join(',') });
        return testVerdict(run, PREVIEW_TEST) ?? { outcome: 'PASS', lines: [`${count(run.tests!)}.`] };
      }),
    );
  return conclude(`--changed --base ${base}`, results, start);
}

// ---- Command line -----------------------------------------------------------------------------

function usage(wrong: string): number {
  console.log(`${wrong}\nSee the commands at the top of scripts/verify.ts.`);
  return 2;
}

async function main(): Promise<number> {
  const args = process.argv.slice(2);
  const flags = new Set<string>();
  const names: string[] = [];
  let paths: string[] | undefined;
  let base: string | undefined;
  for (let i = 0; i < args.length; i++) {
    const arg = args[i]!;
    if (arg === '--base') {
      base = args[++i];
      if (base === undefined || base.startsWith('--')) return usage('--base needs a git ref');
    } else if (arg === '--changed') flags.add(arg);
    else if (arg === '--paths') {
      paths = [];
      while (args[i + 1] !== undefined && !args[i + 1]!.startsWith('--')) paths.push(args[++i]!);
    } else if (arg === '--prove' || arg === '--expect-all') flags.add(arg);
    else if (arg.startsWith('--')) return usage(`unknown argument ${arg}`);
    else names.push(arg);
  }
  const prove = flags.has('--prove');
  if (flags.has('--changed')) {
    if (paths !== undefined || names.length > 0 || flags.size > 1) return usage('--changed takes only --base: it proves each changed component already');
    return verifyChanged(base ?? DEFAULT_BASE);
  }
  if (base !== undefined) return usage('--base goes with --changed');
  if (paths !== undefined) {
    if (paths.length === 0) return usage('--paths needs one or more files, folders or globs');
    if (names.length > 0 || flags.has('--expect-all')) return usage('--paths takes no component name and no --expect-all');
    return verifyPaths(paths, prove);
  }
  if (names.length > 1) return usage(`one component at a time: got ${names.join(', ')}`);
  if (names.length === 1) {
    if (flags.has('--expect-all')) return usage('--expect-all goes with no component name');
    return verifyOne(names[0]!, prove);
  }
  return verifyAll(prove, flags.has('--expect-all'));
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  Promise.resolve()
    .then(ensureTrees)
    .then(main)
    .then(
    (code) => process.exit(code),
    (error: Error) => {
      console.log(`OUT OF STEP: scripts/verify.ts could not run:\n  ${error.message}`);
      process.exit(2);
    },
  );
}
