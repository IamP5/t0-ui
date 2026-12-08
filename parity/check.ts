// Judges the local docs site against the sealed baseline of the upstream site. See parity/README.md.
//
//   pnpm parity <route...> [--region a,b] [--viewport n] [--scheme light|dark]
//   pnpm parity --all
//   pnpm parity <route> --self-test      prove the harness can pass and can fail
//
//   --base-url <url>   judge a site that is already running (a dev server) and build nothing
//   --no-build         serve dist/docs/browser as it is
//   --jobs <n>         pages captured at once, 4 by default
//   --verbose          print every failure, also in a long run
//
// Exit 0: every shot passed. 1: a shot failed or its page is missing. 2: the command or the
// harness is wrong. 3: BASELINE MODIFIED.
import { spawnSync } from 'node:child_process';
import { cpSync, existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, relative } from 'node:path';
import type { Browser } from '@playwright/test';
import { PNG } from 'pngjs';

import { checkSeal } from './baseline';
import { capture, launch, userAgent } from './lib/capture';
import { comparePixels, judgeRegion, judgeShot, percent, type RegionVerdict } from './lib/judge';
import { BASELINE_DIR, OUT_DIR, ROOT, claimLabel, claimOf, claimsViewportImage, loadConfig, shotFiles, shotId, shotsOf, type Capture, type Config, type Route, type Shot } from './lib/model';
import { serve, type Served } from './lib/serve';
import { readCapture } from './lib/store';

const DIST = join(ROOT, 'dist/docs/browser');

type Status = 'PASS' | 'FAIL' | 'MISSING' | 'NO BASELINE';

interface ShotReport {
  readonly route: string;
  readonly shot: string;
  readonly status: Status;
  /** One word per check, such as `shot 0.412%` or `header FAIL`. */
  readonly checks: readonly string[];
  /** Why it failed, and where the images are. */
  readonly lines: readonly string[];
}

interface Options {
  readonly routes: readonly Route[];
  /** Undefined checks the whole route: the viewport shot and every region. */
  readonly regions?: readonly string[];
  readonly viewport?: number;
  readonly scheme?: string;
  readonly baselineDir: string;
  readonly jobs: number;
  readonly verbose: boolean;
}

const rel = (path: string) => relative(ROOT, path);

function build(): void {
  console.log('Building the docs app (pnpm build). Pass --no-build to serve dist/docs/browser as it is, or --base-url for a running site.');
  const run = spawnSync('pnpm', ['build'], { cwd: ROOT, encoding: 'utf8' });
  if (run.status !== 0) {
    console.error(`${run.stdout}\n${run.stderr}`.split('\n').slice(-40).join('\n'));
    throw new Error('pnpm build failed, so there is no local site to judge.');
  }
}

/** Captures one shot of the local site and judges it. Writes the local and diff images under parity/out. */
async function checkShot(browser: Browser, config: Config, origin: string, route: Route, shot: Shot, options: Options): Promise<ShotReport> {
  const id = shotId(shot);
  const baseline = readCapture(options.baselineDir, route.id, shot);
  if (!baseline) {
    return { route: route.id, shot: id, status: 'NO BASELINE', checks: [], lines: [`upstream has no page for ${route.id}, so there is nothing to judge it against`] };
  }
  const regions = options.regions ?? route.regions;
  const result = await capture(browser, { config, url: origin + route.local, path: route.local, route: route.id, shot, regions });
  if (result.kind === 'absent') {
    return { route: route.id, shot: id, status: 'MISSING', checks: [], lines: [`the local site has no page at ${route.local}: ${result.reason}`] };
  }
  const local = result.capture;
  const out = shotFiles(OUT_DIR, route.id, shot);
  mkdirSync(join(OUT_DIR, route.id), { recursive: true });
  writeFileSync(out.dom.replace('.dom.json', '.local.dom.json'), `${JSON.stringify(local.dom, null, 1)}\n`);

  const checks: string[] = [];
  const lines: string[] = [];
  const images = (name: string, base: string, localPng: Buffer, diff: Buffer) => {
    const localPath = name.replace(/\.png$/, '.local.png');
    const diffPath = name.replace(/\.png$/, '.diff.png');
    writeFileSync(localPath, localPng);
    writeFileSync(diffPath, diff);
    lines.push(`    upstream ${rel(base)}`, `    local    ${rel(localPath)}`, `    diff     ${rel(diffPath)}`);
  };

  if (!options.regions && !claimsViewportImage(route, shot.viewport)) checks.push('shot not claimed');
  else if (!options.regions) {
    const verdict = judgeShot(config, baseline, local);
    checks.push(`shot ${percent(verdict.ratio)}${verdict.pass ? '' : ' FAIL'}`);
    if (!verdict.pass) {
      lines.push(`  shot: ${verdict.reason} ${percent(verdict.maskedPixels / (verdict.maskedPixels + verdict.comparedPixels))} of the shot is masked.`);
      images(out.png, shotFiles(options.baselineDir, route.id, shot).png, local.shot, verdict.diff);
    }
  }
  for (const name of regions) {
    const claim = claimOf(config, route, name, shot.viewport);
    const verdict: RegionVerdict = judgeRegion(config, name, baseline, local, claim);
    checks.push(`${claimLabel(name, claim)}${verdict.pass ? '' : ' FAIL'}`);
    if (verdict.pass) continue;
    for (const failure of verdict.failures) lines.push(`  ${failure}`);
    for (const hint of verdict.hints.slice(0, 12)) lines.push(`    hint: ${hint}`);
    if (verdict.pixels && !verdict.pixels.pass) {
      images(out.crop(name), shotFiles(options.baselineDir, route.id, shot).crop(name), local.crops[name]!, verdict.pixels.diff);
    }
  }
  if (!local.dom.stable) lines.push('  note: the local page never stopped changing between two screenshots. Something on it animates.');
  const failed = checks.some((check) => check.endsWith('FAIL'));
  return { route: route.id, shot: id, status: failed ? 'FAIL' : 'PASS', checks, lines: failed ? lines : [] };
}

async function pool<T, R>(items: readonly T[], jobs: number, work: (item: T) => Promise<R>, done: (result: R) => void): Promise<R[]> {
  const results: R[] = new Array(items.length);
  let next = 0;
  await Promise.all(
    Array.from({ length: Math.min(jobs, items.length) }, async () => {
      while (next < items.length) {
        const index = next++;
        results[index] = await work(items[index]!);
        done(results[index]!);
      }
    }),
  );
  return results;
}

const headline = (report: ShotReport) => `${report.status.padEnd(11)} ${report.route} ${report.shot}${report.checks.length ? `  ${report.checks.join(', ')}` : ''}`;

async function run(config: Config, origin: string, options: Options, command: string): Promise<number> {
  const work: [Route, Shot][] = options.routes.flatMap((route) =>
    shotsOf(config, route)
      .filter((shot) => (options.viewport === undefined || shot.viewport === options.viewport) && (options.scheme === undefined || shot.scheme === options.scheme))
      .map((shot): [Route, Shot] => [route, shot]),
  );
  if (work.length === 0) {
    console.error('No shot matches. A component page has the shots 1440-light, 1440-dark and 390-light. A main route has 390, 768, 1024, 1440 and 1920 in light and dark.');
    return 2;
  }
  const showAll = options.verbose || work.length <= 12;
  const browser = await launch();
  let reports: ShotReport[];
  try {
    reports = await pool(
      work,
      options.jobs,
      ([route, shot]) => checkShot(browser, config, origin, route, shot, options),
      (report) => {
        console.log(headline(report));
        if (showAll) for (const line of report.lines) console.log(line);
      },
    );
  } finally {
    await browser.close();
  }

  const count = (status: Status) => reports.filter((report) => report.status === status).length;
  const routeIds = [...new Set(reports.map((report) => report.route))];
  const routeStatus = (id: string): Status => {
    const statuses = reports.filter((report) => report.route === id).map((report) => report.status);
    return statuses.includes('FAIL') ? 'FAIL' : statuses.includes('MISSING') ? 'MISSING' : statuses.includes('NO BASELINE') ? 'NO BASELINE' : 'PASS';
  };
  const routeCount = (status: Status) => routeIds.filter((id) => routeStatus(id) === status).length;
  const foreign = options.baselineDir === BASELINE_DIR ? '' : `\nNOT THE COMMITTED BASELINE: judged against ${options.baselineDir}. This result proves nothing about parity.`;
  const total =
    `parity: ${count('PASS')} PASS, ${count('FAIL')} FAIL, ${count('MISSING')} MISSING, ${count('NO BASELINE')} NO BASELINE of ${reports.length} shots. ` +
    `Routes: ${routeCount('PASS')} PASS, ${routeCount('FAIL')} FAIL, ${routeCount('MISSING')} MISSING, ${routeCount('NO BASELINE')} NO BASELINE of ${routeIds.length}.${foreign}`;

  mkdirSync(OUT_DIR, { recursive: true });
  const text = [`$ ${command}`, `local site: ${origin}`, '', ...reports.flatMap((report) => [headline(report), ...report.lines]), '', total, ''].join('\n');
  writeFileSync(join(OUT_DIR, 'summary.txt'), text);
  writeFileSync(join(OUT_DIR, 'summary.json'), `${JSON.stringify({ command, origin, total, reports }, null, 1)}\n`);
  console.log(`\n${total}`);
  if (!showAll && count('PASS') !== reports.length) console.log(`Every failure and its images are listed in ${rel(join(OUT_DIR, 'summary.txt'))}.`);
  return count('FAIL') + count('MISSING') === 0 ? 0 : 1;
}

// ---- The self-test ------------------------------------------------------------------------------

/** A copy of a PNG with its first `pixels` pixels moved half the color range away. */
function withInvertedBlock(png: Buffer, pixels: number): Buffer {
  const image = PNG.sync.read(png);
  for (let i = 0; i < pixels; i++) {
    for (let channel = 0; channel < 3; channel++) image.data[i * 4 + channel] = (image.data[i * 4 + channel]! + 128) % 256;
  }
  return PNG.sync.write(image);
}

interface ClassChange {
  /** Every class of the element, in order. */
  readonly classes: readonly string[];
  readonly token: string;
}

/**
 * The header classes whose removal moves the header box by more than the rect tolerance, found in
 * the running page. The self-test then changes one of them in the files of a copy of the build.
 */
async function headerClasses(browser: Browser, url: string, selector: string, tolerance: number): Promise<ClassChange[]> {
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 }, userAgent: userAgent(browser) });
  try {
    await context.addInitScript('globalThis.__name = globalThis.__name || ((value) => value);');
    const page = await context.newPage();
    await page.goto(url, { waitUntil: 'networkidle' });
    return await page.evaluate(
      ({ selector, tolerance }) => {
        const header = document.querySelector(selector);
        if (!header) return [];
        const box = () => header.getBoundingClientRect();
        const found: { classes: string[]; token: string }[] = [];
        for (const element of [header, ...header.querySelectorAll('*')]) {
          const classes = [...element.classList];
          for (const token of classes) {
            const before = box();
            element.classList.remove(token);
            const after = box();
            element.className = classes.join(' ');
            if (Math.abs(before.height - after.height) > tolerance || Math.abs(before.width - after.width) > tolerance) found.push({ classes, token });
          }
        }
        return found;
      },
      { selector, tolerance },
    );
  } finally {
    await context.close();
  }
}

const escape = (text: string) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/** Renames one class of one element in the script files under `dir`. Returns the file it changed. */
function changeClass(dir: string, change: ClassChange): string | undefined {
  const quote = '[`"\']';
  // Angular compiles a static class list to an array of quoted names. Other code keeps one string.
  const forms: [RegExp, (match: string) => string][] = [
    [new RegExp(change.classes.map((name) => `${quote}${escape(name)}${quote}`).join(','), 'g'), (match) => match.replace(new RegExp(`(${quote})${escape(change.token)}(${quote})`), `$1${change.token}-parity-self-test$2`)],
    [new RegExp(`(?<=${quote})${change.classes.map(escape).join(' ')}(?=${quote})`, 'g'), (match) => match.split(' ').map((name) => (name === change.token ? `${name}-parity-self-test` : name)).join(' ')],
  ];
  for (const file of readdirSync(dir).filter((name) => name.endsWith('.js'))) {
    const text = readFileSync(join(dir, file), 'utf8');
    for (const [pattern, replace] of forms) {
      if (!pattern.test(text)) continue;
      pattern.lastIndex = 0;
      writeFileSync(join(dir, file), text.replace(pattern, replace));
      return file;
    }
  }
  return undefined;
}

async function selfTest(config: Config, route: Route, baselineDir: string, buildFirst: boolean): Promise<number> {
  const shot: Shot = { viewport: 1440, scheme: 'light' };
  const results: boolean[] = [];
  const expect = (ok: boolean, what: string, detail = '') => {
    results.push(ok);
    console.log(`${ok ? 'ok  ' : 'NOT OK'} ${what}${detail ? `\n       ${detail}` : ''}`);
  };
  console.log(`self-test on ${route.id} ${shotId(shot)}\n`);

  // 1. The judge alone, on the baseline image.
  const baseline = readCapture(baselineDir, route.id, shot);
  if (!baseline) {
    console.error(`The baseline has no ${route.id} ${shotId(shot)}.`);
    return 2;
  }
  const self = judgeShot(config, baseline, baseline);
  expect(self.pass && self.diffPixels === 0, 'an image against itself passes', `${self.diffPixels} pixels differ`);
  const regionsSelf = route.regions.map((name) => judgeRegion(config, name, baseline, baseline, claimOf(config, route, name, shot.viewport)));
  expect(regionsSelf.every((verdict) => verdict.pass), `every region of the baseline against itself passes (${route.regions.join(', ')})`);

  const { width, height } = PNG.sync.read(baseline.shot);
  const limit = config.thresholds.maxDiffPixelRatio;
  const over = comparePixels(baseline.shot, withInvertedBlock(baseline.shot, Math.ceil(width * height * limit * 2)), [], config.thresholds);
  expect(!over.pass, `an image with ${percent(limit * 2)} of its pixels changed fails`, over.reason);
  const under = comparePixels(baseline.shot, withInvertedBlock(baseline.shot, Math.floor(width * height * limit * 0.5)), [], config.thresholds);
  expect(under.pass, `an image with ${percent(limit * 0.5)} of its pixels changed passes`, `${percent(under.ratio)} differ`);
  const rows = Math.ceil((width * height * limit * 2) / width);
  const hidden = comparePixels(baseline.shot, withInvertedBlock(baseline.shot, Math.ceil(width * height * limit * 2)), [{ x: 0, y: 0, width, height: rows }], config.thresholds);
  expect(hidden.pass && hidden.diffPixels === 0, 'the same changed pixels under a mask pass, and the masked pixels leave the count', `${hidden.maskedPixels} masked, ${hidden.comparedPixels} compared`);

  const header = baseline.dom.regions['header']!;
  const moved = (by: number): Capture => ({
    ...baseline,
    dom: { ...baseline.dom, regions: { ...baseline.dom.regions, header: { ...header, rect: { ...header.rect!, height: header.rect!.height + by } } } },
  });
  const tolerance = config.thresholds.rectTolerancePx;
  expect(judgeRegion(config, 'header', baseline, moved(tolerance)).pass, `a header ${tolerance}px taller passes`);
  const tall = judgeRegion(config, 'header', baseline, moved(tolerance + 1));
  expect(!tall.pass, `a header ${tolerance + 1}px taller fails`, tall.failures[0]);

  // 2. The whole pipeline, on a scratch copy of the local build with one header class changed.
  if (buildFirst) build();
  const scratch = mkdtempSync(join(tmpdir(), 'parity-self-test-'));
  const browser = await launch();
  const servers: Served[] = [];
  try {
    const pristine = join(scratch, 'pristine');
    const changed = join(scratch, 'changed');
    cpSync(DIST, pristine, { recursive: true });
    cpSync(DIST, changed, { recursive: true });
    const first = await serve(pristine);
    servers.push(first);
    const shoot = async (origin: string) => {
      const result = await capture(browser, { config, url: origin + route.local, path: route.local, route: route.id, shot, regions: ['header'] });
      if (result.kind === 'absent') throw new Error(`the local build has no page at ${route.local}: ${result.reason}`);
      return result.capture;
    };
    const one = await shoot(first.url);
    const two = await shoot(first.url);
    const again = judgeRegion(config, 'header', one, two);
    const againShot = judgeShot(config, one, two);
    expect(again.pass && againShot.pass, 'two captures of the unchanged local build agree', `shot ${percent(againShot.ratio)}, header ${percent(again.pixels?.ratio ?? 0)}`);

    const candidates = await headerClasses(browser, first.url + route.local, config.regions['header']!.selector, tolerance);
    let done: { change: ClassChange; file: string } | undefined;
    for (const change of candidates) {
      const file = changeClass(changed, change);
      if (file) {
        done = { change, file };
        break;
      }
    }
    if (!done) {
      console.error(`HARNESS: no header class whose removal moves the header was found as text in the build (${candidates.length} candidates). The self-test cannot run.`);
      return 2;
    }
    console.log(`     changed in a scratch copy of the build: class "${done.change.token}" of the element with class "${done.change.classes.join(' ')}", in ${done.file}`);
    const second = await serve(changed);
    servers.push(second);
    const broken = await shoot(second.url);
    const verdict = judgeRegion(config, 'header', one, broken);
    const reason = verdict.failures.find((failure) => failure.startsWith('header rect.') || failure.startsWith('header pixels'));
    expect(!verdict.pass && reason !== undefined, 'the build with one header class changed fails the header region', verdict.failures.join('\n       '));
  } finally {
    await browser.close();
    for (const server of servers) await server.close();
    rmSync(scratch, { recursive: true, force: true });
  }

  const failed = results.filter((ok) => !ok).length;
  console.log(`\nself-test: ${failed === 0 ? 'PASS' : 'FAIL'}. ${results.length - failed} of ${results.length} expectations hold.`);
  return failed === 0 ? 0 : 1;
}

// ---- The command line ---------------------------------------------------------------------------

function usage(message: string): number {
  console.error(message);
  console.error('Usage: pnpm parity <route...> [--region a,b] [--viewport n] [--scheme light|dark] | pnpm parity --all | pnpm parity <route> --self-test');
  console.error('Route ids, regions and masks are in parity/routes.json. How to read the output is in parity/README.md.');
  return 2;
}

async function main(args: readonly string[]): Promise<number> {
  const VALUED = ['--region', '--viewport', '--scheme', '--base-url', '--jobs', '--baseline-dir'];
  const BARE = ['--all', '--self-test', '--no-build', '--verbose'];
  const values = new Map<string, string>();
  const flags = new Set<string>();
  const names: string[] = [];
  for (let i = 0; i < args.length; i++) {
    const arg = args[i]!;
    if (VALUED.includes(arg)) {
      if (args[i + 1] === undefined) return usage(`${arg} needs a value.`);
      values.set(arg, args[++i]!);
    } else if (BARE.includes(arg)) flags.add(arg);
    else if (arg.startsWith('--')) return usage(`Unknown option ${arg}.`);
    else names.push(arg);
  }

  const config = loadConfig();
  const baselineDir = values.get('--baseline-dir') ?? BASELINE_DIR;
  const sealed = checkSeal(baselineDir);
  if (sealed !== 0) return sealed;

  const unknown = names.filter((name) => !config.routes.some((route) => route.id === name));
  if (unknown.length > 0) return usage(`No route named ${unknown.join(', ')}.`);
  const routes = flags.has('--all') ? config.routes : config.routes.filter((route) => names.includes(route.id));
  if (flags.has('--all') && names.length > 0) return usage('--all takes no route.');
  if (routes.length === 0) return usage('Name a route, or pass --all.');

  if (flags.has('--self-test')) {
    if (routes.length !== 1 || !routes[0]!.regions.includes('header')) return usage('--self-test takes one route that has a header region.');
    return selfTest(config, routes[0]!, baselineDir, !flags.has('--no-build'));
  }

  const regions = values.get('--region')?.split(',').filter(Boolean);
  for (const region of regions ?? []) {
    if (!config.regions[region]) return usage(`No region named ${region}. The regions are ${Object.keys(config.regions).join(', ')}.`);
    const without = routes.filter((route) => !route.regions.includes(region));
    if (without.length > 0) return usage(`The route ${without[0]!.id} has no ${region} region. Its regions are ${without[0]!.regions.join(', ')}.`);
  }
  const viewport = values.has('--viewport') ? Number(values.get('--viewport')) : undefined;
  if (viewport !== undefined && !config.viewports[String(viewport)]) return usage(`No viewport ${values.get('--viewport')}. The viewports are ${Object.keys(config.viewports).join(', ')}.`);
  const scheme = values.get('--scheme');
  if (scheme !== undefined && scheme !== 'light' && scheme !== 'dark') return usage('--scheme is light or dark.');
  const jobs = Number(values.get('--jobs') ?? 4);
  if (!Number.isInteger(jobs) || jobs < 1) return usage('--jobs is a whole number, 1 or more.');

  const options: Options = { routes, regions, viewport, scheme, baselineDir, jobs, verbose: flags.has('--verbose') };
  const command = `pnpm parity ${args.join(' ')}`;
  const baseUrl = values.get('--base-url');
  if (baseUrl) return run(config, baseUrl.replace(/\/+$/, ''), options, command);

  if (!flags.has('--no-build')) build();
  else if (!existsSync(DIST)) return usage(`${rel(DIST)} does not exist, so --no-build has nothing to serve.`);
  const server = await serve(DIST);
  try {
    return await run(config, server.url, options, command);
  } finally {
    await server.close();
  }
}

main(process.argv.slice(2)).then(
  (code) => process.exit(code),
  (error) => {
    console.error(error);
    process.exit(2);
  },
);
