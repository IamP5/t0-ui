// Which tests a change reaches, so CI runs those and an agent runs the widest browser tests itself.
//
//   pnpm exec tsx scripts/affected.ts --base <ref>    what the commits since <ref> reach (default origin/main)
//   pnpm exec tsx scripts/affected.ts --working-tree  also count uncommitted and untracked files
//   pnpm exec tsx scripts/affected.ts --all           plan everything
//   pnpm exec tsx scripts/affected.ts --github        also write the plan to $GITHUB_OUTPUT and $GITHUB_STEP_SUMMARY
//
// Each changed path goes through RULES, first match wins, and a path no rule knows runs everything.
// A path that a rule sends to the import graph selects every test whose imports reach it. The graph
// is read with regular expressions from the files git knows, through the aliases of tsconfig.json,
// with the trees of scripts/style-trees.ts read as the source they are written from. A motion test
// names its page in `buildPage('<name>')` or `describeMotion(<title>, '<name>')`, not by an import.
//
// The `scripts` job of CI runs whole on every change: its tests read the repo from disk, so no import
// graph describes them. That is why a script no browser or Angular test imports selects nothing here.
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { appendFileSync, existsSync, readFileSync } from 'node:fs';
import { dirname, posix, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import postcss, { type AtRule } from 'postcss';

import { SOURCE_UI_DIR, TREES_DIR, UI_DIR as TREE_UI_DIR } from '../verification/ui-dir';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');

export interface Plan {
  /** Why every test runs, or undefined. When set, every other field already says "all". */
  readonly everything: string | undefined;
  readonly motion: {
    /** Motion tests that draw a changed file: the test, its page, or a file either imports directly. */
    readonly ci: readonly string[];
    /** Motion tests that reach a changed file only through other files. Disjoint from `ci`. */
    readonly agent: readonly string[];
  };
  /** The registry specs to run, as repo paths `ng test registry --include` takes once made absolute. */
  readonly registrySpecs: readonly string[];
  readonly docs: boolean;
  readonly layout: boolean;
  readonly build: boolean;
  /** The names of /docs/components/<name> whose preview frames draw a changed file. */
  readonly previews: 'all' | readonly string[];
  /** The folders under src/ui with a changed file. */
  readonly components: readonly string[];
}

export interface Repo {
  /** Every file git knows, tracked or untracked and not ignored. */
  readonly files: ReadonlySet<string>;
  /** For each file, the files that import it, each edge marked dynamic or not. A deleted file keeps the importers that still name it. */
  readonly importers: ReadonlyMap<string, readonly Edge[]>;
  /** The files a file imports, static or dynamic, and the pages a motion test builds. */
  readonly imports: (file: string) => readonly string[];
  /** Each motion test and the pages it builds. */
  readonly motion: ReadonlyMap<string, readonly string[]>;
  /** Each spec of the registry project, by its source path. */
  readonly registrySpecs: readonly string[];
  readonly docsSpecs: readonly string[];
  readonly layoutTests: readonly string[];
  /** Each name of /docs/components/<name> and the example files its preview frames draw. */
  readonly previews: ReadonlyMap<string, readonly string[]>;
  /** The files of the docs app that draw around every preview frame: a change there reaches every name. */
  readonly frame: ReadonlySet<string>;
  /** What `pnpm gen` runs, every file it imports, and the JSON files they name. */
  readonly generators: ReadonlySet<string>;
}

// ---- Rules -------------------------------------------------------------------------------------

interface Rule {
  readonly match: (path: string, repo: Repo) => boolean;
  /** everything: all tests run. graph: the tests whose imports reach it. nothing: no test reads it. */
  readonly effect: 'everything' | 'graph' | 'nothing';
  readonly why: string;
  /** Sets docs, layout and build. */
  readonly app?: true;
  readonly layout?: true;
  /** Sets build, the job that type-checks, builds, and runs K1, K2, K6 and the gate. */
  readonly build?: true;
  /** The page of a written component page. */
  readonly page?: true;
}

const re = (pattern: RegExp) => (path: string) => pattern.test(path);

export const RULES: readonly Rule[] = [
  {
    match: re(/^projects\/registry\/((icon|style)-additions\/|(style-patches|style-report|shadcn-classes|shadcn-map)\.json$)/),
    effect: 'nothing',
    build: true,
    why: 'what a generator that is run by hand reads or reports: it reaches the parts through icon-map.json and the style files alone, and K6 reads it',
  },
  { match: (path, repo) => repo.generators.has(path), effect: 'everything', why: '`pnpm gen` reads it and writes what the tests read' },
  {
    match: re(/^(pnpm-lock\.yaml|pnpm-workspace\.yaml|angular\.json|\.npmrc|\.gitignore)$|(^|\/)package\.json$|(^|\/)tsconfig[^/]*\.json$|^vitest[^/]*\.config\.[cm]?ts$|(^|\/)test-setup\.ts$|^\.github\//),
    effect: 'everything',
    why: 'a dependency or the configuration of a build or a test run',
  },
  { match: re(/\.css$/), effect: 'everything', why: 'a stylesheet: every style tree and every page draws from it' },
  { match: re(/^[^/]+\.md$|^LICENSE|^(docs|\.agents|\.claude|\.vscode)\/|^(vercel|skills-lock)\.json$/), effect: 'nothing', why: 'prose or settings that nothing renders or tests' },
  { match: re(/^projects\/registry\/src\//), effect: 'graph', app: true, why: 'the registry source, which the docs app draws' },
  { match: re(/^projects\/registry\/testing\//), effect: 'graph', why: 'helpers of the registry specs' },
  { match: re(/^projects\/docs\/content\/components\/[^/]+\.md$/), effect: 'nothing', app: true, page: true, why: 'a written component page' },
  { match: re(/^projects\/docs\//), effect: 'graph', app: true, why: 'the docs app' },
  { match: re(/^packages\/theme\//), effect: 'graph', app: true, why: 'the theme package, which the docs app draws' },
  { match: re(/^verification\/motion\//), effect: 'graph', why: 'the motion tests' },
  { match: re(/^verification\/layout\//), effect: 'graph', layout: true, why: 'the layout tests' },
  { match: re(/^verification\/(text-contrast|class-tokens|class-fidelity)\//), effect: 'graph', build: true, why: 'K1, K2 or K6, or what it has recorded' },
  { match: re(/^(scripts|parity|verification)\//), effect: 'graph', why: 'a script or a check, which the scripts job runs whole' },
];

const ruleFor = (path: string, repo: Repo): Rule | undefined => RULES.find((rule) => rule.match(path, repo));

// ---- The graph ---------------------------------------------------------------------------------

const CODE = /\.[cm]?[jt]s$/;
const MOTION = 'verification/motion';
const EXAMPLES = 'projects/docs/src/app/examples';
/** The gate, which the build job runs on one component. */
const GATE = 'scripts/verify.ts';
const CONTENT = 'projects/docs/content/components';
/** A folder whose non-spec files count as one: a component or a block. */
const FOLDER = /^projects\/registry\/src\/(?:ui|blocks)\/[^/]+\//;
/** A tree of scripts/style-trees.ts, read as the source it is written from. */
const TREE = new RegExp(`^${TREES_DIR}/[^/]+/ui/`);

const unit = (path: string): string => (path.endsWith('.spec.ts') ? path : (FOLDER.exec(path)?.[0] ?? path));

export interface Edge {
  readonly to: string;
  readonly dynamic: boolean;
  /** A file a motion test compiles into its page's CSS, which it reads and does not import. */
  readonly read?: true;
}

/** Turns an import specifier into a repo path. A relative or aliased one that names no file gives the path it would have. */
function resolver(files: ReadonlySet<string>): (from: string, specifier: string) => string | undefined {
  const paths = (JSON.parse(readFileSync(resolve(ROOT, 'tsconfig.json'), 'utf8')) as { compilerOptions: { paths: Record<string, string[]> } }).compilerOptions.paths;
  const aliases = Object.entries(paths).map(([from, [to]]) => [from, posix.normalize(to!)] as const);
  return (from, specifier) => {
    const bare = specifier.replace(/\?.*$/, '');
    let base: string | undefined;
    if (bare.startsWith('.')) base = posix.join(posix.dirname(from), bare);
    else
      for (const [alias, to] of aliases) {
        if (alias.endsWith('*') ? bare.startsWith(alias.slice(0, -1)) : bare === alias) {
          base = alias.endsWith('*') ? to.slice(0, -1) + bare.slice(alias.length - 1) : to;
          break;
        }
      }
    if (base === undefined) return undefined;
    base = base.replace(TREE, `${SOURCE_UI_DIR}/`);
    const candidates = [base, `${base}.ts`, `${base}.mts`, `${base}/index.ts`, base.replace(/\.[cm]?js$/, '.ts')];
    return candidates.find((candidate) => files.has(candidate)) ?? (/\.\w+$/.test(base) ? base : `${base}.ts`);
  };
}

function edgesOf(file: string, text: string, resolveFrom: ReturnType<typeof resolver>): Edge[] {
  const edges: Edge[] = [];
  const add = (specifier: string, dynamic: boolean) => {
    const to = resolveFrom(file, specifier);
    if (to !== undefined && to !== file) edges.push({ to, dynamic });
  };
  for (const match of text.matchAll(/\bfrom\s*['"]([^'"\n]+)['"]|\bimport\s*['"]([^'"\n]+)['"]|\bimport\s*\(\s*['"`]([^'"`\n]+)['"`]/g))
    add(match[1] ?? match[2] ?? match[3]!, match[3] !== undefined);
  for (const match of text.matchAll(/\b(?:templateUrl|styleUrl)\s*:\s*['"]([^'"]+)['"]/g)) add(match[1]!.startsWith('.') ? match[1]! : `./${match[1]}`, false);
  for (const list of text.matchAll(/\bstyleUrls\s*:\s*\[([^\]]*)\]/g))
    for (const match of list[1]!.matchAll(/['"]([^'"]+)['"]/g)) add(match[1]!.startsWith('.') ? match[1]! : `./${match[1]}`, false);
  return edges;
}

/** The pages a motion test builds. Throws for a test that names none, or a page that is not there. */
function pagesOf(test: string, text: string, files: ReadonlySet<string>): string[] {
  const names = [
    ...[...text.matchAll(/\bbuildPage\(\s*['"]([^'"]+)['"]/g)].map((match) => match[1]!),
    ...[...text.matchAll(/\bdescribeMotion\(\s*(?:'[^']*'|"[^"]*"|`[^`]*`)\s*,\s*['"]([^'"]+)['"]/g)].map((match) => match[1]!),
  ];
  if (names.length === 0)
    throw new Error(`${test} builds no page this script can read. Name the page as a string in buildPage('<name>', ...) or describeMotion(<title>, '<name>', ...).`);
  const pages = [...new Set(names)].map((name) => `${MOTION}/pages/${name}.ts`);
  const missing = pages.filter((page) => !files.has(page));
  if (missing.length) throw new Error(`${test} builds ${missing.join(', ')}, which is not there.`);
  return pages;
}

/**
 * The files whose classes a motion test compiles into its page's CSS, the `sources` of buildPage: a
 * path in a string, or a list mapped onto a path, as `['button', 'card'].map((name) => `${UI}/${name}/${name}.ts`)`,
 * with the string constants of the file filled in. A folder stands for the code files in it.
 */
function sourcesOf(text: string, files: ReadonlySet<string>): string[] {
  // A constant is a string, or a path joined onto the root of the repo: `join(ROOT, 'projects/registry/src/lib')`.
  const constants = new Map([
    ...[...text.matchAll(/\bconst (\w+)\s*=\s*(['"`])([^'"`$\n]*)\2/g)].map((match) => [match[1]!, match[3]!] as const),
    ...[...text.matchAll(/\bconst (\w+)\s*=\s*join\(ROOT,\s*'([^']+)'\)/g)].map((match) => [match[1]!, match[2]!] as const),
  ]);
  const fill = (template: string) => template.replace(/\$\{(\w+)\}/g, (whole, name: string) => constants.get(name) ?? whole);
  const file = (path: string) => [path, `${path}.ts`].filter((candidate) => files.has(candidate));
  const found = [...text.matchAll(/['"`]((?:projects|packages|verification|\$\{\w+\})\/[^'"`\s]+)['"`]/g)].flatMap((match) => file(fill(match[1]!).replace(TREE, `${SOURCE_UI_DIR}/`)));
  // A mapped list may name folders, such as blocks: the folder stands for its code.
  for (const [, items, name, template] of text.matchAll(/\[([^\]]*)\]\s*\.map\(\s*\(?\s*(\w+)\s*\)?\s*=>\s*`([^`]*)`\s*\)/g))
    for (const [, item] of items!.matchAll(/['"]([^'"]+)['"]/g)) {
      const path = fill(template!.split(`\${${name}}`).join(item!)).replace(TREE, `${SOURCE_UI_DIR}/`);
      if (path.includes('${')) continue;
      const exact = file(path);
      found.push(...(exact.length ? exact : [...files].filter((code) => code.startsWith(`${path}/`) && CODE.test(code) && !code.endsWith('.spec.ts'))));
    }
  return found;
}

/** Each component name and the examples its frames draw: a written page's `::preview` nodes, or else the demo and the lab. */
function previewsOf(root: string, files: ReadonlySet<string>): Map<string, string[]> {
  const byKey = new Map<string, string>();
  for (const file of files) {
    const match = new RegExp(`^${EXAMPLES}/(?:([a-z0-9-]+)/)?([a-z0-9-]+)-demo\\.ts$`).exec(file);
    if (match) byKey.set(match[1] ? `${match[1]}-${match[2]}` : match[2]!, file);
  }
  const previews = new Map<string, string[]>();
  for (const file of files) {
    const demo = new RegExp(`^${EXAMPLES}/([a-z0-9-]+)-demo\\.ts$`).exec(file)?.[1];
    if (demo) previews.set(demo, [file, ...[`${EXAMPLES}/${demo}-lab.ts`].filter((lab) => files.has(lab))]);
  }
  for (const file of files) {
    const name = new RegExp(`^${CONTENT}/([^/]+)\\.md$`).exec(file)?.[1];
    if (!name) continue;
    const keys = [...readFileSync(resolve(root, file), 'utf8').matchAll(/^::preview\s+name="([^"]+)"/gm)].map((match) => match[1]!);
    const unknown = keys.filter((key) => !byKey.has(key));
    if (unknown.length) throw new Error(`${file} previews ${unknown.join(', ')}, which no file under ${EXAMPLES} is the demo of.`);
    previews.set(name, keys.map((key) => byKey.get(key)!));
  }
  return previews;
}

/** The files reached from `roots`, following the edges `follow` allows. */
function closure(roots: Iterable<string>, edges: (file: string) => readonly Edge[], follow: (edge: Edge) => boolean = () => true): Set<string> {
  const seen = new Set(roots);
  const queue = [...seen];
  while (queue.length)
    for (const edge of edges(queue.pop()!))
      if (follow(edge) && !seen.has(edge.to)) {
        seen.add(edge.to);
        queue.push(edge.to);
      }
  return seen;
}

/** The files of the docs app the component pages draw around every example: their own files and the shell, by static imports. */
const FRAME_ROOTS = ['projects/docs/src/main.ts', `${EXAMPLES}/example-page.ts`, 'projects/docs/src/app/docs/layout/docs-layout.ts', 'projects/docs/src/app/docs/layout/docs-frame.ts', 'projects/docs/src/app/docs/layout/docs-page.ts'];

function generatorsOf(root: string, files: ReadonlySet<string>, edges: (file: string) => readonly Edge[]): Set<string> {
  const gen = readFileSync(resolve(root, 'scripts/gen.ts'), 'utf8');
  const manual = /const MANUAL\b[^=]*=\s*new Set\(\[([^\]]*)\]/.exec(gen)?.[1];
  if (manual === undefined) throw new Error('scripts/gen.ts has no MANUAL set this script can read, so it cannot tell which generators `pnpm gen` runs.');
  const skipped = new Set([...manual.matchAll(/'([^']+)'/g)].map((match) => `scripts/${match[1]}`));
  const run = [...files].filter((file) => /^scripts\/gen(-[^/]+)?\.ts$/.test(file) && !file.endsWith('.test.ts') && !skipped.has(file));
  const code = closure(run, edges);
  const json = [...code].flatMap((file) =>
    files.has(file)
      ? [...readFileSync(resolve(root, file), 'utf8').matchAll(/['"`]([\w@./-]+\.json)['"`]/g)].flatMap((match) =>
          [match[1]!, posix.join(posix.dirname(file), match[1]!)].filter((path) => files.has(path)),
        )
      : [],
  );
  return new Set([...code, ...json].filter((file) => files.has(file)));
}

/** Reads the repo at `root`: the files git knows, their imports, and the tests each kind of run holds. */
export function loadRepo(root = ROOT): Repo {
  const listed = execFileSync('git', ['ls-files', '-z', '--cached', '--others', '--exclude-standard'], { cwd: root, encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 });
  // Git still lists a file that the working tree deleted and nobody committed.
  const files = new Set(listed.split('\0').filter((file) => file !== '' && existsSync(resolve(root, file))));
  const resolveFrom = resolver(files);
  const memo = new Map<string, Edge[]>();
  const edges = (file: string): readonly Edge[] => {
    let found = memo.get(file);
    if (found === undefined) {
      found = files.has(file) && CODE.test(file) ? edgesOf(file, readFileSync(resolve(root, file), 'utf8'), resolveFrom) : [];
      // A motion test and its harness also read files they do not import: the page it builds, and the sources of its CSS.
      if (new RegExp(`^${MOTION}/[^/]+\\.ts$`).test(file)) {
        const text = readFileSync(resolve(root, file), 'utf8');
        const pages = file.endsWith('.test.ts') ? pagesOf(file, text, files) : [];
        found = [...found, ...pages.map((to) => ({ to, dynamic: false })), ...sourcesOf(text, files).map((to) => ({ to, dynamic: false, read: true as const }))];
      }
      memo.set(file, found);
    }
    return found;
  };
  const importers = new Map<string, Edge[]>();
  for (const file of files) for (const edge of edges(file)) importers.set(edge.to, [...(importers.get(edge.to) ?? []), { to: file, dynamic: edge.dynamic }]);
  const all = [...files].sort();
  const docsApp = (path: string) => path.startsWith('projects/docs/src/') && !path.startsWith(`${EXAMPLES}/`) || path === `${EXAMPLES}/example-page.ts`;
  return {
    files,
    importers,
    imports: (file) => [...new Set(edges(file).filter((edge) => !edge.read).map((edge) => edge.to))],
    motion: new Map(all.filter((file) => new RegExp(`^${MOTION}/[^/]+\\.test\\.ts$`).test(file)).map((test) => [test, edges(test).filter((edge) => edge.to.startsWith(`${MOTION}/pages/`)).map((edge) => edge.to)])),
    registrySpecs: all.filter((file) => file.startsWith('projects/registry/src/') && file.endsWith('.spec.ts')),
    docsSpecs: all.filter((file) => file.startsWith('projects/docs/') && file.endsWith('.spec.ts')),
    layoutTests: all.filter((file) => file.startsWith('verification/layout/') && file.endsWith('.test.ts')),
    previews: previewsOf(root, files),
    frame: closure(FRAME_ROOTS.filter((file) => files.has(file)), edges, (edge) => !edge.dynamic && docsApp(edge.to)),
    generators: generatorsOf(root, files, edges),
  };
}

// ---- The plan ----------------------------------------------------------------------------------

/** The path `ng test registry --include` runs a spec from: a spec of src/ui runs from the nova tree. */
export const registryRunPath = (spec: string): string =>
  spec.startsWith(`${SOURCE_UI_DIR}/`) ? `${TREE_UI_DIR}/${spec.slice(SOURCE_UI_DIR.length + 1)}` : spec;

const componentOf = (path: string) => new RegExp(`^${SOURCE_UI_DIR}/([^/]+)/`).exec(path)?.[1];

function everythingPlan(reason: string, repo: Repo, components: readonly string[]): Plan {
  return {
    everything: reason,
    motion: { ci: [...repo.motion.keys()], agent: [] },
    registrySpecs: repo.registrySpecs.map(registryRunPath),
    docs: true,
    layout: true,
    build: true,
    previews: 'all',
    components,
  };
}

/** Everything, for `--all`. */
export const planAll = (repo: Repo, reason = 'asked for all'): Plan => everythingPlan(reason, repo, []);

export function plan(changed: readonly string[], repo: Repo): Plan {
  const paths = [...new Set(changed)].sort();
  const components = [...new Set(paths.map(componentOf).filter((name) => name !== undefined))].sort();
  const rules = paths.map((path) => [path, ruleFor(path, repo)] as const);
  const all = rules.find(([, rule]) => rule === undefined || rule.effect === 'everything');
  if (all) return everythingPlan(`${all[0]}: ${all[1]?.why ?? 'no rule says which tests read it'}`, repo, components);

  // A file of a component or a block that is not code, or is gone, counts as each code file of its folder.
  const seeds = rules.flatMap(([path, rule]) => {
    if (rule!.effect !== 'graph') return [];
    const folder = FOLDER.exec(path)?.[0];
    if (!folder || (CODE.test(path) && repo.files.has(path))) return [path];
    return [path, ...[...repo.files].filter((file) => file.startsWith(folder) && CODE.test(file) && !file.endsWith('.spec.ts'))];
  });
  const importers = (file: string) => repo.importers.get(file) ?? [];
  const reached = closure(seeds, importers);
  // The frame loads with the page, so a file reaches it only by static imports: a lazy page of the docs app does not.
  const allPreviews = [...closure(seeds, importers, (edge) => !edge.dynamic)].some((file) => repo.frame.has(file));
  const units = new Set(seeds.map(unit));

  const ci: string[] = [];
  const agent: string[] = [];
  for (const [test, pages] of repo.motion) {
    const direct = [test, ...pages, ...repo.imports(test), ...pages.flatMap(repo.imports)];
    if (direct.some((file) => units.has(unit(file)))) ci.push(test);
    else if (reached.has(test)) agent.push(test);
  }

  const touched = (files: readonly string[]) => files.some((file) => reached.has(file));
  const app = rules.some(([, rule]) => rule!.app) || [...reached].some((file) => file.startsWith('projects/docs/src/') && !file.endsWith('.spec.ts'));
  const pages = new Set(rules.filter(([, rule]) => rule!.page).map(([path]) => posix.basename(path, '.md')));
  return {
    everything: undefined,
    motion: { ci, agent },
    registrySpecs: repo.registrySpecs.filter((spec) => reached.has(spec)).map(registryRunPath),
    docs: app || touched(repo.docsSpecs),
    layout: app || rules.some(([, rule]) => rule!.layout) || touched(repo.layoutTests),
    build: app || rules.some(([, rule]) => rule!.build) || touched([GATE]),
    previews: allPreviews ? 'all' : [...repo.previews].filter(([name, examples]) => pages.has(name) || touched(examples)).map(([name]) => name),
    components,
  };
}

// ---- Shared files that name their parts --------------------------------------------------------

const REGISTRY_SRC = 'projects/registry/src';
const ICON_MAP = 'projects/registry/icon-map.json';
const STYLE_FILE = new RegExp(`^${REGISTRY_SRC}/styles/style-[a-z0-9]+\\.css$`);
/** The fields of icon-map.json that follow from `uses`, the rows of each file. */
const DERIVED = new Set(['counts', 'icons', 'lucideOnly']);

/** The keys whose value differs between two records. */
const differing = (before: ReadonlyMap<string, string>, after: ReadonlyMap<string, string>) =>
  [...new Set([...before.keys(), ...after.keys()])].filter((key) => before.get(key) !== after.get(key));

const record = (value: object) => new Map(Object.entries(value).map(([key, entry]) => [key, JSON.stringify(entry)]));

/** The files whose rows of icon-map.json changed, or undefined when something else in it did. */
function iconFiles(before: string, after: string): string[] | undefined {
  const [from, to] = [before, after].map((text) => JSON.parse(text) as Record<string, object>) as [Record<string, object>, Record<string, object>];
  if (differing(record(from), record(to)).some((key) => key !== 'uses' && !DERIVED.has(key))) return undefined;
  return differing(record(from['uses'] ?? {}), record(to['uses'] ?? {})).map((file) => `${REGISTRY_SRC}/${file}`);
}

/**
 * The `cn-*` names whose rules changed in a style file, or undefined when anything else did. A rule
 * belongs to every name its selector holds, and a rule with no name to none.
 */
function styleNames(before: string, after: string): string[] | undefined {
  const read = (css: string) => {
    const names = new Map<string, string>();
    const root = postcss.parse(css);
    root.walkComments((comment) => void comment.remove());
    root.walkRules((rule) => {
      const held = new Set([...rule.selector.matchAll(/\.(cn-[\w-]+)/g)].map((match) => match[1]!));
      if (held.size === 0) return;
      // The rule with what it is nested in, such as a media query.
      let where = '';
      for (let parent = rule.parent; parent && parent.type !== 'root'; parent = parent.parent as typeof parent) where += parent.type === 'atrule' ? `@${(parent as AtRule).name} ${(parent as AtRule).params} ` : '';
      for (const name of held) names.set(name, `${names.get(name) ?? ''}${where}${rule.toString()}\n`);
    });
    root.walkRules((rule) => void (/\.cn-/.test(rule.selector) && rule.remove()));
    return { names, rest: root.toString().replace(/\s+/g, ' ') };
  };
  const [from, to] = [read(before), read(after)];
  return from.rest === to.rest ? differing(from.names, to.names) : undefined;
}

/**
 * Puts the parts a shared file names in place of that file, when its change is in rows or rules
 * that name one: icon-map.json has a row per file, and a style file a rule per `cn-*` name, which
 * stands for each file that writes the name. Any other change leaves the path, which runs everything.
 * `read` gives a file's text before and after the change.
 */
export function narrow(changed: readonly string[], repo: Repo, read: (path: string) => readonly [string | undefined, string | undefined], root = ROOT): string[] {
  let writers: (readonly [string, string])[] | undefined;
  return changed.flatMap((path) => {
    if (path !== ICON_MAP && !STYLE_FILE.test(path)) return [path];
    const [before, after] = read(path);
    if (before === undefined || after === undefined) return [path];
    if (path === ICON_MAP) return iconFiles(before, after) ?? [path];
    const names = styleNames(before, after);
    if (names === undefined) return [path];
    writers ??= [...repo.files]
      .filter((file) => /^projects\/(registry|docs)\/src\//.test(file) && /\.(ts|html)$/.test(file) && !file.endsWith('.spec.ts'))
      .map((file) => [file, readFileSync(resolve(root, file), 'utf8')] as const);
    return names.flatMap((name) => {
      const written = new RegExp(`(?<![\\w-])${name}(?![\\w-])`);
      return writers!.filter(([, text]) => written.test(text)).map(([file]) => file);
    });
  });
}

// ---- What changed --------------------------------------------------------------------------------

export interface Change {
  /** The paths changed since the merge base of the base and HEAD, both sides of a rename. */
  readonly files: readonly string[];
  readonly plan: Plan;
}

/** What changed since the merge base of `base` and HEAD, with `workingTree` the uncommitted and untracked files too, and the plan for it. */
export function planSince(base: string, workingTree: boolean, root = ROOT): Change {
  const git = (...args: string[]) => execFileSync('git', args, { cwd: root, encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 });
  const mergeBase = git('merge-base', base, 'HEAD').trim();
  const diff = git('diff', '--name-status', '-z', '--no-renames', workingTree ? mergeBase : `${mergeBase}...HEAD`).split('\0');
  // With -z each entry is a status, then its path.
  const paths = diff.filter((_, index) => index % 2 === 1).filter((path) => path !== '');
  if (workingTree) paths.push(...git('ls-files', '-z', '--others', '--exclude-standard').split('\0').filter((path) => path !== ''));
  const files = [...new Set(paths)].sort();
  const repo = loadRepo(root);
  const at = new Set(git('ls-tree', '-r', '-z', '--name-only', mergeBase).split('\0'));
  const read = (path: string) =>
    [at.has(path) ? git('show', `${mergeBase}:${path}`) : undefined, existsSync(resolve(root, path)) ? readFileSync(resolve(root, path), 'utf8') : undefined] as const;
  return { files, plan: plan(narrow(files, repo, read, root), repo) };
}

// ---- Command line --------------------------------------------------------------------------------

export const DEFAULT_BASE = 'origin/main';
const MOTION_SHARD_SIZE = 30;
const REGISTRY_SHARD_SIZE = 100;
const MAX_SHARDS = 4;

/** One shard per `size` files, at least one and at most MAX_SHARDS, and none when there is no file. */
export const shards = (count: number, size: number): number[] =>
  count === 0 ? [] : Array.from({ length: Math.min(MAX_SHARDS, Math.ceil(count / size)) }, (_, index) => index + 1);

/**
 * The files in an order that has nothing to do with their names. CI gives shard k of n every nth
 * file, and in name order each slow `<name>.verify.spec.ts` follows its quick `<name>.spec.ts`, so
 * two of four shards would get all the slow ones.
 */
const mixed = (files: readonly string[]): string[] => {
  const hash = (file: string) => createHash('sha1').update(file).digest('hex');
  return [...files].sort((a, b) => hash(a).localeCompare(hash(b)));
};

/** The command an agent runs for the motion tests CI leaves to it. */
export const agentCommand = (base: string) => `pnpm verify --changed${base === DEFAULT_BASE ? '' : ` --base ${base}`}`;

const list = (items: readonly string[] | 'all', none = 'none') => (items === 'all' ? 'all' : items.length ? items.join(', ') : none);

export function summary(result: Plan, changed: number, base: string, markdown = false): string {
  const head = (text: string) => (markdown ? `### ${text}` : text);
  const files = (items: readonly string[]) => items.map((item) => (markdown ? `- \`${item}\`` : `  ${item}`));
  const yes = (value: boolean) => (value ? 'yes' : 'no');
  return [
    head(`Affected by ${changed} changed files since ${base}`),
    ...(result.everything ? ['', `Everything runs: ${result.everything}.`] : []),
    '',
    `Components: ${list(result.components)}`,
    `Registry specs: ${result.registrySpecs.length}`,
    `Docs tests: ${yes(result.docs)}. Layout tests: ${yes(result.layout)}. Build: ${yes(result.build)}.`,
    `Preview pages: ${list(result.previews)}`,
    '',
    head(`Motion tests in CI (${result.motion.ci.length})`),
    ...(result.everything ? ['all of them'] : files(result.motion.ci)),
    '',
    head(`Motion tests for an agent (${result.motion.agent.length})`),
    ...(result.motion.agent.length
      ? ['These reach a changed file only through other files. CI does not run them. The agent that made the change runs them with:', markdown ? `\`${agentCommand(base)}\`` : `  ${agentCommand(base)}`, ...files(result.motion.agent)]
      : ['none']),
  ].join('\n');
}

/** The `key=value` lines of $GITHUB_OUTPUT. Throws on a selected path with a space, which a space-separated list cannot carry. */
export function githubOutput(result: Plan): string {
  const spaced = [...result.motion.ci, ...result.registrySpecs].filter((path) => /\s/.test(path));
  if (spaced.length) throw new Error(`these selected paths hold a space, which the outputs cannot carry: ${spaced.join(', ')}`);
  return [
    `motion=${result.motion.ci.join(' ')}`,
    `motion-shards=${JSON.stringify(shards(result.motion.ci.length, MOTION_SHARD_SIZE))}`,
    `registry=${mixed(result.registrySpecs).join(' ')}`,
    `registry-shards=${JSON.stringify(shards(result.registrySpecs.length, REGISTRY_SHARD_SIZE))}`,
    `docs=${result.docs}`,
    `layout=${result.layout}`,
    `build=${result.build}`,
    `previews=${result.previews === 'all' ? 'all' : result.previews.join(',')}`,
  ].join('\n');
}

function main(): number {
  const args = process.argv.slice(2);
  let base = DEFAULT_BASE;
  const flags = new Set<string>();
  for (let index = 0; index < args.length; index++) {
    const arg = args[index]!;
    if (arg === '--base' && args[index + 1] !== undefined) base = args[++index]!;
    else if (['--working-tree', '--all', '--github'].includes(arg)) flags.add(arg);
    else {
      console.error(`unknown argument ${arg}. See the commands at the top of scripts/affected.ts.`);
      return 2;
    }
  }
  const { files: changed, plan: result } = flags.has('--all') ? { files: [], plan: planAll(loadRepo(), 'asked with --all') } : planSince(base, flags.has('--working-tree'));
  console.log(summary(result, changed.length, base));
  if (flags.has('--github')) {
    const output = process.env['GITHUB_OUTPUT'];
    const stepSummary = process.env['GITHUB_STEP_SUMMARY'];
    if (!output || !stepSummary) throw new Error('--github needs GITHUB_OUTPUT and GITHUB_STEP_SUMMARY, which GitHub Actions sets.');
    appendFileSync(output, `${githubOutput(result)}\n`);
    appendFileSync(stepSummary, `${summary(result, changed.length, base, true)}\n`);
  }
  return 0;
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  try {
    process.exit(main());
  } catch (error) {
    console.error((error as Error).message);
    process.exit(2);
  }
}
