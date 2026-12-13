// Checks that every class token a source file writes produces CSS under the real stylesheet.
// A token that compiles to nothing, such as a typo `text-brand` or `itmes-center`, draws nothing
// and no test fails.
//
//   pnpm exec tsx verification/class-tokens/check.ts                    every component, and lib
//   pnpm exec tsx verification/class-tokens/check.ts --only <name>      one component, its demo and lab
//   pnpm exec tsx verification/class-tokens/check.ts --paths <glob>...  any .ts and .html files
//   pnpm exec tsx verification/class-tokens/check.ts --tokens           also list every token read
//   pnpm exec tsx verification/class-tokens/check.ts --style <style>    the components as that style
//                                                                       writes them, not as nova does
//   pnpm exec tsx verification/class-tokens/check.ts --style all        every style, one after the other
//   pnpm exec tsx verification/class-tokens/check.ts --prove            break every token in turn, in
//                                                                       memory, and require each to be caught
//
// Exit 0: every token compiles. Exit 1: a token compiles to nothing, or `--prove` missed a break.
// Exit 2: the check does not describe the code, so no result is valid.
//
// A component names its look with `cn-*` names, and each style gives a name its own utilities:
// see scripts/style-trees.ts. So a token is checked in the tree of a style. With no `--style` that
// is the tree of the style the docs app draws, with the demos, the labs and lib. Another style is
// its tree alone: the files outside the trees are the same for every style. An entry of allow/
// that names a file of the docs style's tree excuses the same token in the same file of another
// tree, and is not asked to be needed there, because a style may not write that token. The
// mutations of allow/ are text of the docs style's tree, so `--prove` applies them there only.
// In every style it breaks each token in turn. With `--style all`, the exit is the worst.
import { ensureTrees } from '../../scripts/style-trees';
import { existsSync, globSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

import { extract, ownerOf, type Extracted, type Read, type Token, type Via } from './extract';
import type { Allow, AllowFile, Mutation, NotClasses, Unfollowed } from './model';
import { styledByTheme, themeRuled } from './preview-themes';
import { docsSheet, registrySheet, sheetFor, type Sheet } from './stylesheet';
import { UI_DIR } from '../ui-dir';
import { DOCS_STYLE, STYLES, isStyle, treeUiDir, type StyleName } from '../../scripts/styles';

const HERE = dirname(fileURLToPath(import.meta.url));
const ROOT = resolve(HERE, '../..');
const ALLOW_DIR = join(HERE, 'allow');
const LIB_DIR = 'projects/registry/src/lib';
const EXAMPLES_DIR = 'projects/docs/src/app/examples';

export type Outcome = 'PASS' | 'FAIL' | 'OUT OF STEP';
export const EXIT: Readonly<Record<Outcome, number>> = { PASS: 0, FAIL: 1, 'OUT OF STEP': 2 };

export interface Dead {
  readonly file: string;
  readonly line: number;
  readonly token: string;
  readonly start: number;
  readonly where: string;
  /** Set when the token is written in another file than the one that was checked, and an import reached it. */
  readonly via?: Via;
}

export interface Result {
  readonly outcome: Outcome;
  readonly files: readonly string[];
  /**
   * Every token each file reaches. A token of a const that an import reached is listed once per
   * importing file, with `via`, and once more without it when its own file is checked too.
   */
  readonly tokens: readonly Token[];
  /** How many different tokens `tokens` holds, each place in a file counted once. */
  readonly distinct: number;
  readonly positions: number;
  readonly dead: readonly Dead[];
  readonly problems: readonly string[];
}

export interface Sheets {
  readonly registry: Sheet;
  readonly docs: Sheet;
  /** The classes the stylesheet of ThemeClasses styles on a preview frame: `themeRuled` of preview-themes.ts. */
  readonly themes: ReadonlySet<string>;
}

const fromDisk: Read = (path) => {
  const full = join(ROOT, path);
  return existsSync(full) && statSync(full).isFile() ? readFileSync(full, 'utf8') : undefined;
};

/**
 * scripts/gen-docs.ts and scripts/gen-examples.ts write their .ts modules here: pages and highlighted code as JSON
 * that the app renders, with no class position in them. gen-docs.ts also writes every class those pages draw,
 * the `class` of each tag and each `previewClass`, to tailwind/markup.html in this folder, and that file is read
 * here as a template. The modules are left out, because a `previewClass` of two or more tokens in their JSON reads
 * as a loose class list that no class position reaches, and the place to fix a token is the markdown, not them.
 */
const GENERATED_DOCS = 'projects/docs/src/app/docs/generated/';

/**
 * scripts/create-preview.ts copies the authored components, blocks and examples here for the preview of the create
 * page, with their `cn-*` names, which the stylesheet of the chosen style draws and neither stylesheet of the app
 * holds. Each file is read where it is written, under projects/registry/src.
 */
const GENERATED_PREVIEW = 'projects/docs/src/app/create/generated/';

/** Every `previewClass` is written here and nowhere else the check reads, so a theme class is styled only in this file. */
const PREVIEW_CLASSES = `${GENERATED_DOCS}tailwind/markup.html`;

/** What styles a token in a file: the stylesheet of the file, or for a theme class of a preview the one its frame loads. */
const kindOf = (sheets: Sheets, token: string, file: string): ReturnType<Sheet['kind']> | 'theme' =>
  sheets[sheetFor(file)].kind(token) ?? (file === PREVIEW_CLASSES && styledByTheme(token, sheets.themes) ? 'theme' : undefined);

const isSource = (path: string) =>
  (path.endsWith('.ts') &&
    !path.endsWith('.spec.ts') &&
    !path.endsWith('.test.ts') &&
    !path.endsWith('.d.ts') &&
    !path.startsWith(GENERATED_DOCS) &&
    !path.startsWith(GENERATED_PREVIEW)) ||
  path.endsWith('.html');

function walk(dir: string): string[] {
  if (!existsSync(join(ROOT, dir))) return [];
  return readdirSync(join(ROOT, dir), { withFileTypes: true })
    .flatMap((entry) => (entry.isDirectory() ? walk(`${dir}/${entry.name}`) : [`${dir}/${entry.name}`]))
    .sort();
}

const componentNames = (uiDir: string) =>
  readdirSync(join(ROOT, uiDir), { withFileTypes: true })
    .filter((entry) => entry.isDirectory())
    .map((entry) => entry.name)
    .sort();

/** One component: its folder in the tree of `style`, and for the docs style the demo and lab the same unit writes. */
function componentFiles(name: string, style: StyleName): string[] {
  const docs = style === DOCS_STYLE ? [`${EXAMPLES_DIR}/${name}-demo.ts`, `${EXAMPLES_DIR}/${name}-lab.ts`] : [];
  return [...walk(`${treeUiDir(style)}/${name}`), ...docs.filter((path) => existsSync(join(ROOT, path)))].filter(isSource);
}

/**
 * The allow files as the tree of `style` needs them. An entry that names a file of the docs
 * style's tree names the same file of that tree. The mutations are text of the docs style's tree
 * and stay behind.
 */
export function allowFor(style: StyleName, allowFiles: readonly AllowFile[]): AllowFile[] {
  if (style === DOCS_STYLE) return [...allowFiles];
  const there = <T extends { file: string }>(entry: T): T =>
    entry.file.startsWith(`${UI_DIR}/`) ? { ...entry, file: `${treeUiDir(style)}${entry.file.slice(UI_DIR.length)}` } : entry;
  return allowFiles.map((file) => ({
    ...file,
    allow: file.allow.map(there),
    notClasses: file.notClasses.map(there),
    unfollowed: file.unfollowed.map(there),
    mutations: [],
  }));
}

/** The files that paths, folders and globs name, kept when `keep` says so. Paths are relative to the repo root. */
export function pathFiles(patterns: readonly string[], keep: (path: string) => boolean = isSource): string[] {
  const found = new Set<string>();
  for (const pattern of patterns) {
    const relative = resolve(ROOT, pattern).slice(ROOT.length + 1);
    const full = join(ROOT, relative);
    const hits =
      existsSync(full) && statSync(full).isDirectory()
        ? walk(relative)
        : existsSync(full)
          ? [relative]
          : globSync(relative, { cwd: ROOT }).flatMap((hit) =>
              statSync(join(ROOT, hit)).isDirectory() ? walk(hit) : [hit],
            );
    for (const hit of hits) if (keep(hit)) found.add(hit.split('\\').join('/'));
  }
  return [...found].sort();
}

export async function loadAllowFiles(): Promise<AllowFile[]> {
  if (!existsSync(ALLOW_DIR)) return [];
  const files: AllowFile[] = [];
  for (const entry of readdirSync(ALLOW_DIR).sort()) {
    if (!entry.endsWith('.ts')) continue;
    const at = `verification/class-tokens/allow/${entry}`;
    const exported: Record<string, unknown> = await import(pathToFileURL(join(ALLOW_DIR, entry)).href);
    const list = <T>(key: string, fields: readonly string[]): readonly T[] => {
      const value = exported[key];
      if (value === undefined) return [];
      const shaped =
        Array.isArray(value) &&
        value.every((item) => fields.every((field) => typeof (item as Record<string, unknown>)[field] === 'string'));
      if (!shaped) throw new Error(`${at}: ${key} must be an array of { ${fields.join(', ')} }, all strings.`);
      return value as readonly T[];
    };
    files.push({
      name: entry.slice(0, -'.ts'.length),
      allow: list<Allow>('allow', ['file', 'token', 'why']),
      notClasses: list<NotClasses>('notClasses', ['file', 'text', 'why']),
      unfollowed: list<Unfollowed>('unfollowed', ['file', 'text', 'why']),
      mutations: list<Mutation>('mutations', ['name', 'file', 'find', 'replace']),
    });
  }
  return files;
}

/** Whether a string no class position reached reads as a class list: two or more tokens, all compiling. */
function readsAsClasses(text: string, sheet: Sheet): boolean {
  const tokens = text.split(/\s+/).filter(Boolean);
  return tokens.length >= 2 && tokens.every((token) => sheet.kind(token) !== undefined);
}

/**
 * `stale` false leaves out the problem of an allow entry that excuses nothing. It is for the tree
 * of a style other than the docs style, where an entry written for the docs style may have nothing
 * to excuse.
 */
export function run(files: readonly string[], sheets: Sheets, allowFiles: readonly AllowFile[], read: Read = fromDisk, stale = true): Result {
  const scope = new Set(files);
  const tokens: Token[] = [];
  const dead: Dead[] = [];
  const problems: string[] = [];
  const used = new Set<object>();
  const excuse = <T extends { file: string }>(list: readonly T[], match: (entry: T) => boolean) => {
    const found = list.find(match);
    if (found) used.add(found);
    return found !== undefined;
  };
  const allow = allowFiles.flatMap((file) => file.allow);
  const notClasses = allowFiles.flatMap((file) => file.notClasses);
  const unfollowed = allowFiles.flatMap((file) => file.unfollowed);

  const read1: Extracted[] = [];
  for (const path of files) {
    // An .html template is read through the .ts that names it, where its bindings can be followed.
    const owner = ownerOf(path, read);
    if (owner && scope.has(owner)) continue;
    read1.push(extract(owner ?? path, read));
  }
  // A string that an importing file passes to cn() is in a class position, whichever file reads it.
  const reached = new Set(read1.flatMap((found) => found.reached));
  const place = (token: Token) => `${token.file}:${token.start >= 0 ? token.start : `${token.line}:${token.token}`}`;
  const missed = new Set<string>();
  const compiles = (token: Token, file: string) => kindOf(sheets, token.token, file) !== undefined;

  for (const found of read1) {
    for (const token of found.tokens) {
      // A const that a docs file imports from the copy is the const of projects/registry/src, which is read there.
      if (token.file.startsWith(GENERATED_PREVIEW)) continue;
      tokens.push(token);
      // It must compile where it is written and where it is used: a docs file that imports a
      // registry const draws it with the docs stylesheet.
      if (compiles(token, token.file) && (!token.via || compiles(token, token.via.file))) continue;
      if (excuse(allow, (entry) => entry.file === token.file && entry.token === token.token)) continue;
      // One place is reported once, however many files import it.
      if (token.start >= 0 && dead.some((entry) => entry.file === token.file && entry.start === token.start)) continue;
      dead.push({ file: token.file, line: token.line, token: token.token, start: token.start, where: token.where, ...(token.via ? { via: token.via } : {}) });
    }
    for (const miss of found.unread) {
      const line = `${miss.file}:${miss.line}: \`${miss.text}\` ${miss.why}. Write it in a shape the check reads, or excuse it in verification/class-tokens/allow/<name>.ts under \`unfollowed\` with this exact text.`;
      if (missed.has(line)) continue;
      missed.add(line);
      if (excuse(unfollowed, (entry) => entry.file === miss.file && entry.text === miss.text)) continue;
      problems.push(line);
    }
    for (const loose of found.loose) {
      if (reached.has(loose.key)) continue;
      if (!readsAsClasses(loose.text, sheets[sheetFor(loose.file)])) continue;
      if (excuse(notClasses, (entry) => entry.file === loose.file && entry.text === loose.text)) continue;
      problems.push(
        `${loose.file}:${loose.line}: the string '${loose.text}' reads as a list of classes and is in no place the check reads. Pass it through cn(), or excuse it in verification/class-tokens/allow/<name>.ts under \`notClasses\`.`,
      );
    }
  }

  for (const file of stale ? allowFiles : []) {
    for (const entry of [...file.allow, ...file.notClasses, ...file.unfollowed]) {
      if (!scope.has(entry.file) || used.has(entry)) continue;
      const what = 'token' in entry ? `the token ${entry.token}` : `'${entry.text}'`;
      problems.push(
        `verification/class-tokens/allow/${file.name}.ts excuses ${what} in ${entry.file}, and the check no longer reports it. Delete the entry.`,
      );
    }
  }

  const outcome: Outcome = problems.length > 0 ? 'OUT OF STEP' : dead.length > 0 ? 'FAIL' : 'PASS';
  return { outcome, files, tokens, distinct: new Set(tokens.map(place)).size, positions: reached.size, dead, problems };
}

const SCOPE =
  'Scope: every string in cn(), clsx(), twMerge() and cva(), every class, [class], [class.x] and [ngClass] in a host binding or template, and every const, member and table they name, in the file or in the file of this repo it is imported from. The generated docs pages are read through their tailwind/markup.html, not their .ts modules. Bound: none, every token is compiled.';
const LEFT_OUT =
  'Not covered: classes an app passes in at run time, whether the CSS a token compiles to is the CSS meant, and a single class token written outside those places.';

const reachedBy = (via: Via | undefined) => (via ? `, which ${via.file}:${via.line} imports as ${via.name}` : '');

function report(result: Result, label: string, sheets: Sheets, listTokens: boolean): number {
  if (listTokens) {
    for (const token of result.tokens) {
      const kind = kindOf(sheets, token.token, token.file) ?? 'DEAD';
      console.log(`  ${kind.padEnd(8)} ${token.file}:${token.line}  ${token.token}  (${token.where}${reachedBy(token.via)})`);
    }
    console.log('');
  }
  if (result.problems.length > 0) {
    console.log(`OUT OF STEP: the check does not describe the code (${result.problems.length}):`);
    for (const problem of result.problems) console.log(`  ${problem}`);
    console.log('');
  }
  if (result.dead.length > 0) {
    console.log(`DEAD (${result.dead.length}): these class tokens compile to no CSS.`);
    for (const dead of result.dead) {
      console.log(`  ${dead.file}:${dead.line}  ${dead.token}`);
      console.log(`    in ${dead.where}${reachedBy(dead.via)}, under ${sheets[sheetFor(dead.via && kindOf(sheets, dead.token, dead.file) !== undefined ? dead.via.file : dead.file)].describe}`);
    }
    console.log('');
  }
  const used = [...new Set(result.files.map(sheetFor))].map((kind) => sheets[kind].describe);
  const themed = new Set(result.tokens.filter((token) => kindOf(sheets, token.token, token.file) === 'theme').map((token) => token.token));
  if (themed.size > 0) used.push(`the stylesheet of ThemeClasses for ${[...themed].sort().join(', ')}, which a preview frame loads`);
  const count = `${result.distinct} class tokens in ${result.positions} class positions of ${result.files.length} files (${label})`;
  if (result.outcome === 'PASS') {
    console.log(`PASS: ${count} all compile under ${used.join(' and ')}.`);
    console.log(`  ${SCOPE}`);
    console.log(`  ${LEFT_OUT}`);
  } else if (result.outcome === 'FAIL') {
    console.log(`FAIL: ${result.dead.length} of ${count} compile to nothing.`);
  } else {
    console.log('OUT OF STEP: no result is valid until the lines above are fixed.');
  }
  return EXIT[result.outcome];
}

// ---- Prove -------------------------------------------------------------------------------

const BREAK = 'zz-';

function prove(files: readonly string[], label: string, sheets: Sheets, allowFiles: readonly AllowFile[], stale: boolean): number {
  console.log(
    `class-tokens --prove: each break is made in a copy of the source in memory. No file changes.\n` +
      `Every token the check reads is broken in turn by writing ${BREAK} before it, and the check must report that token.\n` +
      `A token that an import reached is broken in the file that declares it, and the check of the importing file must report it.`,
  );
  const base = run(files, sheets, allowFiles, fromDisk, stale);
  if (base.outcome === 'OUT OF STEP') {
    console.log(`NOT PROVED: the check is OUT OF STEP on the unbroken source. Run it without --prove.`);
    return 2;
  }
  const baseDead = new Set(base.dead.map((dead) => `${dead.file}:${dead.start}:${dead.token}`));
  const baseProblems = new Set(base.problems);
  let caught = 0;
  let total = 0;
  let unplaced = 0;
  const missed: string[] = [];
  const texts = new Map<string, string>();
  const textOf = (path: string) => {
    if (!texts.has(path)) texts.set(path, fromDisk(path) ?? '');
    return texts.get(path)!;
  };

  const perFile = new Map<string, { caught: number; total: number }>();
  for (const token of base.tokens) {
    if (token.start < 0) {
      unplaced++;
      continue;
    }
    total++;
    const group = token.via ? `${token.file}, through the import in ${token.via.file}` : token.file;
    const tally = perFile.get(group) ?? { caught: 0, total: 0 };
    perFile.set(group, tally);
    tally.total++;
    const text = textOf(token.file);
    const broken = text.slice(0, token.start) + BREAK + text.slice(token.start);
    const read: Read = (path) => (path === token.file ? broken : fromDisk(path));
    const owner = ownerOf(token.file, fromDisk);
    const scope = token.via ? [token.via.file] : owner && files.includes(owner) ? [owner] : [token.file];
    const result = run(scope, sheets, [], read);
    const hit = result.dead.some((dead) => dead.file === token.file && dead.start === token.start && dead.token === BREAK + token.token);
    if (hit) {
      caught++;
      tally.caught++;
    } else {
      missed.push(`${token.file}:${token.line}: ${BREAK}${token.token} in ${token.where}${reachedBy(token.via)} was not reported`);
    }
  }
  for (const [file, tally] of [...perFile].sort()) {
    console.log(`  ${tally.caught === tally.total ? 'caught    ' : 'NOT CAUGHT'}  ${file}: ${tally.caught}/${tally.total} broken tokens reported`);
  }
  if (unplaced > 0)
    console.log(`  ${unplaced} tokens sit in strings with escapes or in class maps, where the break cannot be placed. They are checked, not broken.`);

  const scope = new Set(files);
  for (const file of allowFiles) {
    for (const mutation of file.mutations) {
      if (!scope.has(mutation.file)) continue;
      total++;
      const label = `${file.name}: ${mutation.name}`;
      const text = textOf(mutation.file);
      const count = mutation.find === '' ? 0 : text.split(mutation.find).length - 1;
      if (count !== 1) {
        missed.push(`${label}: its find text occurs ${count} times in ${mutation.file}, not once`);
        console.log(`  NOT CAUGHT  ${label}`);
        continue;
      }
      const broken = text.replace(mutation.find, () => mutation.replace);
      const result = run(files, sheets, allowFiles, (path) => (path === mutation.file ? broken : fromDisk(path)), stale);
      const dead = result.dead.find((entry) => !baseDead.has(`${entry.file}:${entry.start}:${entry.token}`));
      const problem = result.problems.find((entry) => !baseProblems.has(entry));
      if (dead || problem) {
        caught++;
        console.log(`  caught      ${label} -> ${dead ? `DEAD ${dead.token} at ${dead.file}:${dead.line}` : `OUT OF STEP: ${problem}`}`);
      } else {
        missed.push(`${label}: the broken copy has no dead token and no problem the source does not have`);
        console.log(`  NOT CAUGHT  ${label}`);
      }
    }
  }

  if (total === 0) {
    console.log(`\nPROVED 0/0: ${label} writes no class token, so there is nothing to break.`);
    return 0;
  }
  if (caught === total) {
    console.log(`\nPROVED ${caught}/${total} (${label})`);
    return 0;
  }
  console.log(`\nNOT PROVED: ${caught}/${total} caught. Not caught:`);
  for (const line of missed) console.log(`  ${line}`);
  return 1;
}

// ---- Command line ------------------------------------------------------------------------

function usage(wrong: string): number {
  console.log(`${wrong}\nSee the commands at the top of verification/class-tokens/check.ts.`);
  return 2;
}

async function main(): Promise<number> {
  const args = process.argv.slice(2);
  const flags = new Set<string>();
  let only: string | undefined;
  let paths: string[] | undefined;
  let style: string = DOCS_STYLE;
  for (let i = 0; i < args.length; i++) {
    const arg = args[i]!;
    if (arg === '--only') only = args[++i];
    else if (arg === '--style') style = args[++i] ?? '';
    else if (arg === '--paths') {
      paths = [];
      while (args[i + 1] !== undefined && !args[i + 1]!.startsWith('--')) paths.push(args[++i]!);
    } else if (['--tokens', '--prove'].includes(arg)) flags.add(arg);
    else return usage(`unknown argument ${arg}`);
  }
  if (args.includes('--only') && (only === undefined || only.startsWith('--')))
    return usage('--only needs a component name, such as --only badge');
  if (paths !== undefined && paths.length === 0) return usage('--paths needs one or more files, folders or globs');
  if (only !== undefined && paths !== undefined) return usage('--only and --paths do not combine');
  if (style !== 'all' && !isStyle(style)) return usage(`--style needs one of ${STYLES.join(', ')}, or all, not "${style}"`);
  if (paths !== undefined && args.includes('--style')) return usage('--paths names its own files, which no style rewrites, so --style does not combine with it');

  const sheets: Sheets = { registry: await registrySheet(ROOT), docs: await docsSheet(ROOT), themes: themeRuled(ROOT) };
  const allowFiles = await loadAllowFiles();
  const one = (files: string[], label: string, allow: readonly AllowFile[], stale: boolean) =>
    flags.has('--prove') ? prove(files, label, sheets, allow, stale) : report(run(files, sheets, allow, fromDisk, stale), label, sheets, flags.has('--tokens'));

  if (paths !== undefined) {
    const files = pathFiles(paths);
    const label = paths.join(' ');
    if (files.length === 0) {
      console.log(`OUT OF STEP: --paths ${label} matches no .ts or .html source file.`);
      return 2;
    }
    return one(files, label, allowFiles, true);
  }

  const styles: readonly StyleName[] = style === 'all' ? STYLES : [style as StyleName];
  let worst = 0;
  for (const name of styles) {
    if (styles.length > 1) console.log(`\n---- style ${name} ----`);
    const uiDir = treeUiDir(name);
    const docs = name === DOCS_STYLE;
    let files: string[];
    let label: string;
    if (only !== undefined) {
      if (!existsSync(join(ROOT, uiDir, only))) {
        console.log(`OUT OF STEP: --only ${only}: there is no ${uiDir}/${only}/.`);
        worst = 2;
        continue;
      }
      files = componentFiles(only, name);
      label = `${only}, style ${name}`;
    } else {
      files = [...componentNames(uiDir).flatMap((folder) => componentFiles(folder, name)), ...(docs ? walk(LIB_DIR).filter(isSource) : [])];
      label = docs ? `every component in style ${name} and ${LIB_DIR}` : `every component in style ${name}`;
    }
    worst = Math.max(worst, one(files, label, allowFor(name, allowFiles), docs));
  }
  if (styles.length > 1)
    console.log(worst === 0 ? `\nALL STYLES: ${styles.length} of ${styles.length} ended with exit 0.` : `\nALL STYLES: at least one style did not end with exit 0. The worst exit is ${worst}.`);
  return worst;
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  Promise.resolve()
    .then(ensureTrees)
    .then(main)
    .then(
    (code) => process.exit(code),
    (error: Error) => {
      console.log(`OUT OF STEP: the check does not describe the code (1):\n  ${error.message}`);
      process.exit(2);
    },
  );
}
