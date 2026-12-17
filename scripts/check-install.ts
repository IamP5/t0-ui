// Installs t0 into a fresh Angular app the way a user would, then builds it.
// Usage: pnpm registry:check [--url https://<host>] [--style <name> | --preset <code>]. Needs network access for
// `ng new`, npm packages and `npx shadcn`. With no option it builds the registry and serves it from
// this process. With --url it installs from the registry that host serves under /r/, and builds and
// serves nothing.
//
// The app is set up from the flat `r/init.json`, which is the default style, or with --style from
// the folder of that style, `r/styles/ui-sdk-<name>/init.json`, or with --preset from
// `r/init?preset=<code>`, the address the create page gives, which the bundled function answers.
// Such an app has its theme already, so no theme item is installed over it. Every run then changes `style` in
// components.json to a second style, adds the components again and builds again, as the agent
// guide tells a person to. So one run installs and builds two styles.
import { spawn } from 'node:child_process';
import { copyFileSync, existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { createServer, type Server } from 'node:http';
import type { IconLibrary } from './icon-libraries';
import { createServer as createNetServer } from 'node:net';
import { tmpdir } from 'node:os';
import { dirname, join, normalize, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import postcss, { type AtRule, type Root, type Rule } from 'postcss';

import { COLOR_TOKENS, compileTheme, type ThemePreset } from '../packages/theme/src';
import { buildInitFunction, initSource } from './build-init-function';
import { registryBuilds, writeRegistries } from './build-registry';
import { parseOptions, type CheckOptions } from './check-install-options';
import { fontPackages } from './init-files';
import { dryBuild } from './registry-dry';
import {
  APP_LAYOUT,
  DEFAULT_ICON_LIBRARY,
  DEFAULT_STYLE,
  SHADCN_VERSION,
  UI_DIR,
  namespaceUrl,
  shippedText,
  styleFolder,
  styleId,
  type themeCss,
  themeItems,
  type CssTree,
  type Registry,
  type StyleName,
} from './registry-manifest';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const WORK = process.env['T0_CHECK_DIR'] ?? join(tmpdir(), 't0-install-check');
const SHADCN = `shadcn@${SHADCN_VERSION}`;
const ANGULAR_CLI = '@angular/cli@22.3.0';
const COMPONENTS = ['button', 'dialog', 'tabs', 'accordion'] as const;
const THEME = 'theme-blue';
/** The style a run changes the app to after its first build. */
const secondStyle = (first: StyleName): StyleName => (first === 'nova' ? DEFAULT_STYLE : 'nova');
/** Motion utilities the four components use, plus classes from their variants. */
const BUILT_CSS_MUST_CONTAIN = [
  '.motion-press',
  '.motion-presence',
  '.motion-collapse',
  '.motion-indicator',
  '.bg-primary',
  '.typeset',
  '@layer ui-sdk',
];

interface Step {
  readonly label: string;
  readonly command: string;
  readonly exit: number;
  readonly manual: boolean;
}
const steps: Step[] = [];
const failures: string[] = [];

function check(ok: boolean, message: string): void {
  console.log(`${ok ? 'ok  ' : 'FAIL'} ${message}`);
  if (!ok) failures.push(message);
}

async function run(label: string, cmd: string, args: string[], cwd: string, manual = false): Promise<void> {
  const command = [cmd, ...args].join(' ');
  console.log(`\n$ ${command}   (in ${cwd})`);
  // stdin is closed so any prompt fails fast instead of hanging the check.
  const child = spawn(cmd, args, { cwd, stdio: ['ignore', 'inherit', 'inherit'], env: { ...process.env, CI: '1' } });
  const exit = await new Promise<number>((done) => child.on('close', (code) => done(code ?? 1)));
  steps.push({ label, command, exit, manual });
  if (exit !== 0) throw new Error(`${label} exited ${exit}`);
}

function edit(label: string, path: string, change: (text: string) => string): void {
  writeFileSync(path, change(readFileSync(path, 'utf8')));
  steps.push({ label, command: `edit ${path}`, exit: 0, manual: true });
  console.log(`\n# manual edit: ${label}`);
}

async function freePort(): Promise<number> {
  const server = createNetServer();
  await new Promise<void>((done) => server.listen(0, '127.0.0.1', done));
  const address = server.address();
  await new Promise((done) => server.close(done));
  if (!address || typeof address === 'string' || address.port === 4200) return freePort();
  return address.port;
}

type Answer = (request: Request) => Response;

/** Serves the files of `dir` under /r/, and /r/init by the function, as vercel.json does. */
function serve(dir: string, port: number, init: Answer): Promise<Server> {
  const server = createServer((req, res) => {
    if (/^\/r\/init(\?|$)/.test(req.url ?? '')) {
      const answer = init(new Request(`http://127.0.0.1:${port}${req.url}`));
      void answer.text().then((text) => res.writeHead(answer.status, { 'content-type': 'application/json' }).end(text));
      return;
    }
    const path = normalize(decodeURIComponent((req.url ?? '/').split('?')[0]));
    const file = join(dir, path.replace(/^\/r\//, ''));
    if (!path.startsWith('/r/') || !file.startsWith(dir) || !existsSync(file)) {
      res.writeHead(404).end();
      return;
    }
    res.writeHead(200, { 'content-type': 'application/json' }).end(readFileSync(file));
  });
  return new Promise((done) => server.listen(port, '127.0.0.1', () => done(server)));
}

function declsOf(sheet: Root, selector: string): Map<string, string> {
  const out = new Map<string, string>();
  // An inverted menu shares the dark tokens: `.dark, .cn-menu-target`.
  sheet.walkRules((rule) => {
    if (rule.selectors.includes(selector)) rule.walkDecls((d) => void out.set(d.prop, d.value));
  });
  return out;
}

function themeDecls(sheet: Root): Map<string, string> {
  const out = new Map<string, string>();
  sheet.walkAtRules('theme', (rule) => rule.walkDecls((d) => void out.set(d.prop, d.value)));
  return out;
}

function compareVars(label: string, actual: Map<string, string>, expected: Readonly<Record<string, string>>): void {
  const wrong = Object.entries(expected).filter(([name, value]) => actual.get(`--${name}`) !== value);
  check(
    wrong.length === 0,
    `${label}: ${Object.keys(expected).length} variables installed with the theme's values` +
      (wrong.length ? `. Missing or different: ${wrong.map(([n]) => n).join(', ')}` : ''),
  );
}

/** Every declaration of `tree` appears in the installed sheet, under the same selector path. */
function compareCss(sheet: Root, tree: CssTree, path: string[] = []): void {
  for (const [key, value] of Object.entries(tree)) {
    if (typeof value !== 'string') {
      compareCss(sheet, value, [...path, key]);
      continue;
    }
    let found = false;
    sheet.walkDecls(key, (d) => {
      const chain: string[] = [];
      for (let n = d.parent; n && n.type !== 'root'; n = n.parent as typeof n) {
        chain.unshift(n.type === 'rule' ? (n as Rule).selector : `@${(n as AtRule).name} ${(n as AtRule).params}`);
      }
      if (d.value === value && chain.join(' > ') === path.join(' > ')) found = true;
    });
    check(found, `css ${[...path, key].join(' > ')}: ${value}`);
  }
}

/** The theme item a run installs, read from the manifest itself. */
function installedTheme(style: StyleName): ReturnType<typeof themeCss> {
  const item = themeItems(style).find(({ name }) => name === THEME);
  if (!item?.cssVars || !item.css) throw new Error(`the manifest has no ${THEME} item with variables and css`);
  return { cssVars: item.cssVars, css: item.css };
}

function checkStylesheet(app: string, style: StyleName, preset?: ThemePreset): void {
  const text = readFileSync(join(app, APP_LAYOUT.css), 'utf8');
  const sheet = postcss.parse(text);
  const imports = sheet.nodes.filter((n) => n.type === 'atrule' && n.name === 'import').map((n) => (n as AtRule).params);
  check(imports[0] === '"@ui-sdk/core/layer.css"' && imports[1] === '"tailwindcss"', `imports start with layer.css then tailwindcss: ${imports.join(', ')}`);
  check(new Set(imports).size === imports.length, 'no stylesheet is imported twice');
  for (const name of ['motion', 'typeset']) {
    check(imports.includes(`"./styles/${name}.css"`), `${name}.css is imported`);
    check(existsSync(join(app, APP_LAYOUT.stylesDir, `${name}.css`)), `${name}.css is installed`);
  }
  if (preset) for (const font of fontPackages(preset)) check(imports.includes(`"${font}"`), `${font} is imported`);
  // `compileTheme` is what /r/init writes for a preset. Without one, the app has the theme item installed over the default.
  const compiled = preset && compileTheme(preset);
  const expected = compiled ? { cssVars: compiled, css: {} } : installedTheme(style);
  compareVars(':root', declsOf(sheet, ':root'), expected.cssVars.light);
  compareVars('.dark', declsOf(sheet, '.dark'), expected.cssVars.dark);
  compareVars('@theme inline', themeDecls(sheet), expected.cssVars.theme);
  const mapped = themeDecls(sheet);
  const unmapped = COLOR_TOKENS.filter((t) => mapped.get(`--color-${t}`) !== `var(--${t})`);
  check(unmapped.length === 0, `every color token maps to a Tailwind color${unmapped.length ? `. Missing: ${unmapped.join(', ')}` : ''}`);
  compareCss(sheet, expected.css);
}

/**
 * The files of a component's folder that its registry item ships, read from the manifest itself.
 * The manifest decides what is shipped, so this check cannot disagree with it: a spec and a
 * `.meta.json` are in neither.
 */
function shippedFiles(registry: Registry, name: string): string[] {
  const item = registry.items.find((entry) => entry.name === name && entry.type === 'registry:ui');
  if (!item?.files?.length) throw new Error(`the registry has no ui item named "${name}" with files.`);
  const dir = `${UI_DIR}/${name}/`;
  return item.files.map((file) => {
    if (!file.path.startsWith(dir)) throw new Error(`${name} ships ${file.path}, which is outside ${dir}.`);
    return file.path.slice(dir.length);
  });
}

/** components.json names the style, and `@t0` follows it into the folder of that style. */
function checkConfig(app: string, url: string, style: StyleName, library: IconLibrary): void {
  const config = JSON.parse(readFileSync(join(app, 'components.json'), 'utf8')) as { style?: string; registries?: Record<string, unknown> };
  check(config.style === styleId(style), `components.json has style ${styleId(style)}: ${config.style}`);
  check(config.registries?.['@t0'] === namespaceUrl(url, library), `components.json sends @t0 to ${namespaceUrl(url, library)}: ${String(config.registries?.['@t0'])}`);
}

async function checkComponentFiles(app: string, style: StyleName, iconLibrary: IconLibrary): Promise<void> {
  const registry = dryBuild(ROOT);
  const tree = { root: ROOT, url: '', versions: {}, style, iconLibrary };
  for (const name of COMPONENTS) {
    const shipped = shippedFiles(registry, name);
    const installedDir = join(app, 'src/app/components/ui', name);
    const extra = existsSync(installedDir) ? readdirSync(installedDir).filter((file) => !shipped.includes(file)) : [];
    check(extra.length === 0, `${name}/ holds only the files its registry item ships${extra.length ? `. Extra: ${extra.join(', ')}` : ''}`);
    for (const file of shipped) {
      const installed = join(installedDir, file);
      if (!existsSync(installed)) {
        check(false, `${name}/${file} is installed`);
        continue;
      }
      const expected = (await shippedText(`${UI_DIR}/${name}/${file}`, tree, []))
        .replaceAll(`'@/lib/`, `'${APP_LAYOUT.aliases.lib}/`)
        .replaceAll(`'@/components/ui/`, `'${APP_LAYOUT.aliases.ui}/`);
      const actual = readFileSync(installed, 'utf8');
      check(actual.trimEnd() === expected.trimEnd(), `${name}/${file} equals the ${style} file with imports rewritten to the app's aliases`);
      check(!/from '@\/(lib|components)\//.test(actual), `${name}/${file} has no registry-form imports left`);
      check(!/\bcn-[a-z]/.test(actual), `${name}/${file} has no cn-* name left`);
    }
  }
  const pkg = JSON.parse(readFileSync(join(app, 'package.json'), 'utf8'));
  for (const dep of ['@ui-sdk/angular', '@ui-sdk/core', 'class-variance-authority', 'clsx', 'tailwind-merge']) {
    check(dep in (pkg.dependencies ?? {}), `${dep} is in the app's dependencies`);
  }
}

function checkBuiltCss(app: string): void {
  const dir = join(app, 'dist/consumer/browser');
  const file = readdirSync(dir).find((f) => /^styles-.*\.css$/.test(f));
  if (!file) return check(false, 'the build emitted a stylesheet');
  const css = readFileSync(join(dir, file), 'utf8');
  for (const needle of BUILT_CSS_MUST_CONTAIN) check(css.includes(needle), `built CSS contains ${needle}`);
}

/** Serves a freshly built registry from this process, unless the options name a site that serves one. */
async function registry(options: CheckOptions, work: string, init: string): Promise<{ url: string; server: Server | null }> {
  if (options.registryUrl) {
    const url = options.registryUrl;
    // A host that answers a missing file with its app shell would fail later, inside the shadcn CLI.
    const response = await fetch(`${url}/r/${init}`);
    const type = response.headers.get('content-type') ?? '';
    if (!response.ok || !type.includes('json')) throw new Error(`${url}/r/${init} answered ${response.status} ${type}, not a registry item.`);
    console.log(`installing from ${url}, which serves the registry`);
    return { url, server: null };
  }
  const port = await freePort();
  const url = `http://127.0.0.1:${port}`;
  const registryDir = join(work, 'r');
  // Staged in the work folder too, so the check writes nothing in the repo and can run beside `pnpm registry:build`.
  await writeRegistries(registryBuilds(url), registryDir, join(work, 'stages'));
  const { GET } = (await import(pathToFileURL(await buildInitFunction(initSource(work), join(work, 'api'))).href)) as { GET: Answer };
  console.log(`built the registry of every style for ${url} into ${registryDir}`);
  return { url, server: await serve(registryDir, port, GET) };
}

async function main(options: CheckOptions): Promise<void> {
  mkdirSync(WORK, { recursive: true });
  for (const old of readdirSync(WORK).filter((d) => d.startsWith('run-'))) rmSync(join(WORK, old), { recursive: true, force: true });
  const work = mkdtempSync(join(WORK, 'run-'));
  const preset = options.preset?.value;
  const style = preset?.style ?? options.style ?? DEFAULT_STYLE;
  const library = preset?.iconLibrary ?? DEFAULT_ICON_LIBRARY;
  const second = secondStyle(style);
  // The flat registry is the default style. A style named on the command line is set up from its own folder.
  const init = options.preset ? `init?preset=${options.preset.code}` : `${options.style ? `${styleFolder(style)}/` : ''}init.json`;
  const { url, server } = await registry(options, work, init);
  try {
    await run('create the app', 'npx', ['-y', ANGULAR_CLI, 'new', 'consumer', '--style=tailwind', '--ssr=false', '--ai-config=none', '--package-manager=pnpm', '--skip-git', '--defaults'], work, true);
    const app = join(work, 'consumer');

    edit('add the @/* path alias to tsconfig.json', join(app, 'tsconfig.json'), (text) =>
      text.replace('"compilerOptions": {', '"compilerOptions": {\n    "paths": { "@/*": ["./src/*"] },'),
    );
    // --overwrite replaces the stylesheet ng new wrote. Run by hand, the CLI asks instead.
    await run('install init', 'npx', ['-y', SHADCN, 'add', `${url}/r/${init}`, '--yes', '--overwrite'], app, true);
    if (!preset) await run('install a theme', 'npx', ['-y', SHADCN, 'add', `@t0/${THEME}`, '--yes'], app, true);
    await run('install components', 'npx', ['-y', SHADCN, 'add', ...COMPONENTS.map((c) => `@t0/${c}`), '--yes'], app, true);
    await run('re-add motion (idempotence)', 'npx', ['-y', SHADCN, 'add', '@t0/motion', '--yes', '--overwrite'], app);
    await run('install the agent skill', 'npx', ['-y', SHADCN, 'add', '@t0/skill', '--yes'], app, true);
    const skill = join(app, '.agents/skills/t0-ui/SKILL.md');
    check(existsSync(skill) && readFileSync(skill, 'utf8').includes('button[t0Button]'), 'the agent skill lists the button selector');

    copyFileSync(join(ROOT, 'scripts/install-check/app.ts'), join(app, 'src/app/app.ts'));
    for (const stale of ['app.html', 'app.css', 'app.spec.ts']) rmSync(join(app, 'src/app', stale), { force: true });
    steps.push({ label: 'write a page that uses the components', command: 'write src/app/app.ts', exit: 0, manual: true });

    await run('build the app', 'pnpm', ['exec', 'ng', 'build'], app);

    console.log(`\nChecks, ${style}`);
    checkConfig(app, url, style, library);
    checkStylesheet(app, style, preset);
    await checkComponentFiles(app, style, library);
    checkBuiltCss(app);

    edit(`change style in components.json to ${styleId(second)}`, join(app, 'components.json'), (text) => text.replace(`"style": "${styleId(style)}"`, `"style": "${styleId(second)}"`));
    await run(`add the components again, in ${second}`, 'npx', ['-y', SHADCN, 'add', ...COMPONENTS.map((c) => `@t0/${c}`), '--yes', '--overwrite'], app, true);
    await run(`build the app in ${second}`, 'pnpm', ['exec', 'ng', 'build'], app);

    console.log(`\nChecks, ${second}`);
    checkConfig(app, url, second, library);
    await checkComponentFiles(app, second, library);
    checkBuiltCss(app);
  } finally {
    server?.close();
    console.log('\nSteps');
    for (const s of steps) console.log(`${s.manual ? 'user ' : 'check'}  exit ${s.exit}  ${s.label}: ${s.command}`);
  }
  if (failures.length > 0) {
    console.log(`\nFAIL: ${failures.length} check(s) failed`);
    process.exit(1);
  }
  console.log(`\nPASS (${work})`);
}

let options: CheckOptions;
try {
  options = parseOptions(process.argv.slice(2));
} catch (error) {
  console.error((error as Error).message);
  process.exit(2);
}

main(options).catch((error: unknown) => {
  console.error(`\nFAIL: ${error instanceof Error ? error.message : String(error)}`);
  process.exit(1);
});
