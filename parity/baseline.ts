// Captures the baseline from the upstream site, once, and seals it. See parity/README.md.
//
//   pnpm parity:baseline --check            the baseline is the sealed one: exit 0, or BASELINE MODIFIED and exit 3
//   pnpm parity:baseline --probe [route...] load each route once and say what every region and mask matches. Writes nothing
//   pnpm parity:baseline                    capture every shot that is missing, measure the noise floor, then seal
//   pnpm parity:baseline --add <route...>   capture routes a sealed baseline does not have, and append their sums
//
//   --dir <folder>     the baseline folder, parity/baseline by default
//   --routes <file>    the routes file, parity/routes.json by default
//
// A sealed baseline is never captured again: the command refuses. An unsealed one is resumed.
// --add only adds. It changes no file the baseline holds and no line of its sums.
import { chmodSync, cpSync, existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, renameSync, rmSync, statSync, truncateSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { platform, release, tmpdir } from 'node:os';

import type { Browser } from '@playwright/test';

import { capture, launch, userAgent } from './lib/capture';
import { judgeRegion, judgeShot, percent } from './lib/judge';
import { BASELINE_DIR, ROUTES_PATH, TOKENS_REGION, loadConfig, shotFiles, shotId, shotsOf, type Capture, type Config, type DomCapture, type Route, type Shot } from './lib/model';
import { SUMS_FILE, appendSums, baselineFiles, isSealed, listedFiles, seal, verifySums } from './lib/sums';
import { readCapture, writeCapture } from './lib/store';

const PAUSE_MS = 1200;
const CAPTURE_FILE = 'capture.json';
/** The record of one --add run is `capture.added.<start time>.json`, beside the record of the first capture. */
const ADDED_PREFIX = 'capture.added.';
const pause = (ms: number) => new Promise((done) => setTimeout(done, ms));

export const EXIT_MODIFIED = 3;

/** Prints the verdict on the seal. Returns the exit code. */
export function checkSeal(dir: string): number {
  const report = verifySums(dir);
  if (report.problems.length > 0) {
    console.error(`BASELINE MODIFIED: ${dir} is not the sealed baseline.`);
    for (const problem of report.problems.slice(0, 20)) console.error(`  ${problem}`);
    if (report.problems.length > 20) console.error(`  and ${report.problems.length - 20} more`);
    console.error('Nobody edits the baseline. Restore it with: git checkout -- parity/baseline');
    return EXIT_MODIFIED;
  }
  return 0;
}

interface NoiseSample {
  readonly route: string;
  readonly shot: string;
  readonly shotRatio: number;
  readonly worstRegion: string | null;
  readonly worstRegionRatio: number;
  readonly rectFailures: readonly string[];
}

/** The shots captured a second time: every main route at two widths, and every eighth component page. */
function noiseShots(config: Config, routes: readonly Route[]): [Route, Shot][] {
  const samples: [Route, Shot][] = [];
  let components = 0;
  for (const route of routes) {
    if (route.shots === 'main') {
      samples.push([route, { viewport: 1440, scheme: 'light' }], [route, { viewport: 390, scheme: 'light' }]);
    } else if (components++ % 8 === 0) {
      samples.push([route, { viewport: 1440, scheme: 'light' }]);
    }
  }
  return samples.filter(([route, shot]) => shotsOf(config, route).some((s) => shotId(s) === shotId(shot)));
}

function noiseSample(config: Config, route: Route, shot: Shot, first: Capture, again: Capture): NoiseSample {
  const regions = route.regions.map((name) => judgeRegion(config, name, first, again));
  // A region that lies under a mask whole has no pixel to compare, and that is not noise.
  const worst = regions.filter((verdict) => verdict.pixels && verdict.pixels.comparedPixels > 0).sort((a, b) => b.pixels!.ratio - a.pixels!.ratio)[0];
  const sample: NoiseSample = {
    route: route.id,
    shot: shotId(shot),
    shotRatio: judgeShot(config, first, again).ratio,
    worstRegion: worst?.region ?? null,
    worstRegionRatio: worst?.pixels?.ratio ?? 0,
    rectFailures: regions.flatMap((verdict) => verdict.failures.filter((failure) => failure.includes(' rect.'))),
  };
  console.log(`noise ${sample.route} ${sample.shot}: shot ${percent(sample.shotRatio)}, worst region ${sample.worstRegion} ${percent(sample.worstRegionRatio)}`);
  return sample;
}

interface ShotRecord {
  readonly route: string;
  readonly shot: string;
  readonly url: string;
  readonly capturedAt: string;
  readonly stable: boolean;
}

/** One record per shot of `routes` as `dir` holds them, and the regions that match nothing at any shot of their route. */
function shotRecords(config: Config, dir: string, routes: readonly Route[]): { shots: ShotRecord[]; neverMatched: string[] } {
  const shots: ShotRecord[] = [];
  const neverMatched: string[] = [];
  for (const route of routes) {
    const doms = shotsOf(config, route).map((shot) => [shot, JSON.parse(readFileSync(shotFiles(dir, route.id, shot).dom, 'utf8')) as DomCapture] as const);
    for (const [shot, dom] of doms) shots.push({ route: route.id, shot: shotId(shot), url: dom.url, capturedAt: dom.capturedAt, stable: dom.stable });
    for (const name of route.regions) {
      if (name !== TOKENS_REGION && doms.every(([, dom]) => dom.regions[name]!.count === 0)) neverMatched.push(`${route.id}: ${name} (${config.regions[name]!.selector})`);
    }
  }
  return { shots, neverMatched };
}

/** What a capture record says of one run: when, from where, with which browser, and how much two captures of a page differ. */
function captureRecord(config: Config, browser: Browser, started: string, shots: readonly ShotRecord[], samples: readonly NoiseSample[]) {
  const maxOf = (values: number[]) => values.reduce((max, value) => Math.max(max, value), 0);
  return {
    capturedOn: started.slice(0, 10),
    startedAt: shots.map((shot) => shot.capturedAt).sort()[0] ?? started,
    finishedAt: new Date().toISOString(),
    upstreamOrigin: config.upstreamOrigin,
    chromium: browser.version(),
    userAgent: userAgent(browser),
    platform: `${platform()} ${release()}`,
    deviceScaleFactor: config.deviceScaleFactor,
    shotCount: shots.length,
    unstable: shots.filter((shot) => !shot.stable).map((shot) => `${shot.route} ${shot.shot}`),
    noiseFloor: {
      how: 'Each sample is a second capture of the same upstream URL, judged against the first like a local page.',
      maxShotRatio: maxOf(samples.map((sample) => sample.shotRatio)),
      maxRegionRatio: maxOf(samples.map((sample) => sample.worstRegionRatio)),
      samples,
    },
    shots,
  };
}

async function probe(config: Config, ids: readonly string[]): Promise<number> {
  const routes = config.routes.filter((route) => route.upstream !== null && (ids.length === 0 ? route.shots === 'main' : ids.includes(route.id)));
  const browser = await launch();
  let empty = 0;
  try {
    for (const route of routes) {
      for (const shot of [{ viewport: 1440, scheme: 'light' }, { viewport: 390, scheme: 'light' }] as Shot[]) {
        const url = config.upstreamOrigin + route.upstream;
        const result = await capture(browser, { config, url, path: route.upstream!, route: route.id, shot, regions: route.regions });
        await pause(PAUSE_MS);
        if (result.kind === 'absent') {
          console.log(`${route.id} ${shotId(shot)}: ABSENT, ${result.reason}`);
          continue;
        }
        const { dom } = result.capture;
        console.log(`${route.id} ${shotId(shot)}: page ${dom.page.width}x${dom.page.height}, stable ${dom.stable}`);
        for (const [name, region] of Object.entries(dom.regions)) {
          const box = region.rect ? `${region.rect.x},${region.rect.y} ${region.rect.width}x${region.rect.height}` : '';
          console.log(`  region ${name}: ${region.count} match, ${region.visible ? 'shown' : 'hidden'} ${box}`);
          if (region.count === 0 && shot.viewport === 1440) empty++;
        }
        console.log(`  masks ${Object.entries(dom.masks).filter(([, rects]) => rects.length).map(([name, rects]) => `${name} x${rects.length}`).join(', ') || 'none'}`);
      }
    }
  } finally {
    await browser.close();
  }
  return empty === 0 ? 0 : 1;
}

async function captureAll(config: Config, dir: string, only: readonly string[], sealAfter: boolean): Promise<number> {
  if (isSealed(dir)) {
    console.error(`${dir} is sealed. The baseline is written once and never captured again.`);
    console.error('Check it with: pnpm parity:baseline --check');
    return 1;
  }
  mkdirSync(dir, { recursive: true });
  const routes = config.routes.filter((route) => only.length === 0 || only.includes(route.id));
  const started = new Date().toISOString();
  const browser = await launch();
  const noUpstream: { route: string; upstream: string | null; reason: string }[] = [];
  try {
    let done = 0;
    const total = routes.reduce((sum, route) => sum + shotsOf(config, route).length, 0);
    for (const route of routes) {
      if (route.upstream === null) {
        noUpstream.push({ route: route.id, upstream: null, reason: 'routes.json names no upstream page' });
        continue;
      }
      for (const shot of shotsOf(config, route)) {
        done++;
        if (existsSync(shotFiles(dir, route.id, shot).dom)) continue;
        const url = config.upstreamOrigin + route.upstream;
        const result = await capture(browser, { config, url, path: route.upstream, route: route.id, shot, regions: route.regions });
        await pause(PAUSE_MS);
        if (result.kind === 'absent') {
          noUpstream.push({ route: route.id, upstream: route.upstream, reason: result.reason });
          console.log(`[${done}/${total}] ${route.id}: no upstream page, ${result.reason}. Skipped.`);
          break;
        }
        writeCapture(dir, route.id, shot, result.capture);
        console.log(`[${done}/${total}] ${route.id} ${shotId(shot)} ${result.capture.dom.stable ? '' : 'UNSTABLE'}`);
      }
    }

    // The noise floor: the same upstream page captured a second time and judged like a local page.
    const samples: NoiseSample[] = [];
    const captured = routes.filter((route) => !noUpstream.some((entry) => entry.route === route.id));
    for (const [route, shot] of noiseShots(config, captured)) {
      const first = readCapture(dir, route.id, shot);
      if (!first) continue;
      const again = await capture(browser, { config, url: config.upstreamOrigin + route.upstream, path: route.upstream!, route: route.id, shot, regions: route.regions });
      await pause(PAUSE_MS);
      if (again.kind === 'absent') continue;
      samples.push(noiseSample(config, route, shot, first, again.capture));
    }

    const { shots, neverMatched } = shotRecords(config, dir, captured);
    const record = { ...captureRecord(config, browser, started, shots, samples), noUpstream };
    if (neverMatched.length > 0) {
      console.error('These regions match nothing upstream at any shot. Fix routes.json, delete the unsealed baseline and capture again:');
      for (const line of neverMatched) console.error(`  ${line}`);
      return 1;
    }
    if (!sealAfter) {
      writeFileSync(join(dir, `${CAPTURE_FILE}.draft`), `${JSON.stringify(record, null, 1)}\n`);
      console.log(`Not sealed. ${shots.length} shots in ${dir}. The capture record is ${CAPTURE_FILE}.draft.`);
      return 0;
    }
    writeFileSync(join(dir, CAPTURE_FILE), `${JSON.stringify(record, null, 1)}\n`);
    const files = seal(dir);
    console.log(`Sealed ${files} files, ${shots.length} shots of ${captured.length} routes. ${noUpstream.length} routes have no upstream page.`);
    return 0;
  } finally {
    await browser.close();
  }
}

/** The upstream site gets a pause between two pages. A server on this machine, in a test, does not need one. */
const pauseFor = (origin: string) => (/^https?:\/\/(127\.0\.0\.1|localhost|\[::1\])(:|\/|$)/.test(origin) ? 0 : PAUSE_MS);

/** Moves a staged file or folder into the baseline, also from another volume. */
function moveInto(from: string, to: string): void {
  try {
    renameSync(from, to);
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code !== 'EXDEV') throw error;
    cpSync(from, to, { recursive: true, errorOnExist: true, force: false });
  }
}

/**
 * Captures routes that a sealed baseline does not have and seals them beside the rest. It captures
 * into a temp folder, and only a capture of every named route is moved in. A refusal, a failure or
 * a kill leaves the baseline as it was.
 */
async function addRoutes(config: Config, dir: string, ids: readonly string[]): Promise<number> {
  const sealed = checkSeal(dir);
  if (sealed !== 0) return sealed;
  const refuse = (message: string) => {
    console.error(`--add refused: ${message}`);
    console.error(`Nothing was written to ${dir}.`);
    return 1;
  };
  if (new Set(ids).size !== ids.length) return refuse('a route is named twice.');
  const routes = ids.map((id) => config.routes.find((route) => route.id === id)!);
  const listed = listedFiles(dir);
  for (const route of routes) {
    if (existsSync(join(dir, route.id)) || listed.some((file) => file.startsWith(`${route.id}/`))) {
      return refuse(`${route.id} already has a baseline. A route is captured once and never again.`);
    }
    if (route.upstream === null) return refuse(`${route.id} names no upstream page in routes.json.`);
  }

  const started = new Date().toISOString();
  const recordFile = `${ADDED_PREFIX}${started.slice(0, 19).replaceAll(':', '')}Z.json`;
  const sumsPath = join(dir, SUMS_FILE);
  const stage = mkdtempSync(join(tmpdir(), 'parity-add-'));
  const browser = await launch();
  const wait = pauseFor(config.upstreamOrigin);
  try {
    const shoot = (route: Route, shot: Shot) =>
      capture(browser, { config, url: config.upstreamOrigin + route.upstream, path: route.upstream!, route: route.id, shot, regions: route.regions, everyCrop: true });
    const total = routes.reduce((sum, route) => sum + shotsOf(config, route).length, 0);
    let done = 0;
    for (const route of routes) {
      for (const shot of shotsOf(config, route)) {
        const result = await shoot(route, shot);
        await pause(wait);
        if (result.kind === 'absent') {
          return refuse(`upstream has no page for ${route.id} at ${config.upstreamOrigin}${route.upstream}: ${result.reason}. No other page is captured in its place.`);
        }
        writeCapture(stage, route.id, shot, result.capture);
        console.log(`[${++done}/${total}] ${route.id} ${shotId(shot)} ${result.capture.dom.stable ? '' : 'UNSTABLE'}`);
      }
    }
    const { shots, neverMatched } = shotRecords(config, stage, routes);
    if (neverMatched.length > 0) {
      return refuse(`these regions match nothing upstream at any shot, so the page is not the one routes.json describes:\n${neverMatched.map((line) => `  ${line}`).join('\n')}`);
    }
    // The noise floor of the new pages: the first shot of each, captured a second time.
    const samples: NoiseSample[] = [];
    for (const route of routes) {
      const shot = shotsOf(config, route)[0]!;
      const again = await shoot(route, shot);
      await pause(wait);
      if (again.kind === 'captured') samples.push(noiseSample(config, route, shot, readCapture(stage, route.id, shot)!, again.capture));
    }
    writeFileSync(join(stage, recordFile), `${JSON.stringify({ addedTo: CAPTURE_FILE, routes: ids, ...captureRecord(config, browser, started, shots, samples) }, null, 1)}\n`);

    // From here to the end nothing is awaited, and a signal that has a handler waits for the end.
    const hold = () => undefined;
    const signals = ['SIGINT', 'SIGTERM', 'SIGHUP'] as const;
    for (const signal of signals) process.on(signal, hold);
    const added = baselineFiles(stage);
    const moved: string[] = [];
    const sumsSize = statSync(sumsPath).size;
    try {
      const again = checkSeal(dir);
      if (again !== 0) return again;
      const taken = readdirSync(stage).filter((name) => existsSync(join(dir, name)));
      if (taken.length > 0) return refuse(`${taken.join(', ')} appeared in the baseline while the capture ran.`);
      for (const name of readdirSync(stage)) {
        moved.push(name);
        moveInto(join(stage, name), join(dir, name));
      }
      appendSums(dir, added);
      const problems = verifySums(dir).problems;
      if (problems.length > 0) throw new Error(`the baseline does not match its sums after the add: ${problems.slice(0, 5).join(', ')}`);
    } catch (error) {
      for (const name of moved) rmSync(join(dir, name), { recursive: true, force: true });
      if (statSync(sumsPath).size !== sumsSize) {
        const mode = statSync(sumsPath).mode & 0o777;
        chmodSync(sumsPath, mode | 0o200);
        truncateSync(sumsPath, sumsSize);
        chmodSync(sumsPath, mode);
      }
      console.error(`The add was undone. ${dir} is as it was.`);
      throw error;
    } finally {
      for (const signal of signals) process.off(signal, hold);
    }
    console.log(`Added ${shots.length} shots of ${ids.join(', ')} to ${dir}: ${added.length} files, each with a new line at the end of ${SUMS_FILE}.`);
    console.log(`The capture is recorded in ${recordFile}.`);
    return 0;
  } finally {
    await browser.close();
    rmSync(stage, { recursive: true, force: true });
  }
}

function usage(message: string): number {
  console.error(message);
  console.error('Usage: pnpm parity:baseline --check | --probe [route...] | --add <route...> | [route...] [--no-seal], each with [--dir <folder>] [--routes <file>]');
  return 2;
}

async function main(args: readonly string[]): Promise<number> {
  const VALUED = ['--dir', '--routes'];
  const BARE = ['--check', '--probe', '--add', '--no-seal'];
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
  const dir = values.get('--dir') ?? BASELINE_DIR;
  const routesPath = values.get('--routes') ?? ROUTES_PATH;
  const config = loadConfig(routesPath);
  const unknown = names.filter((name) => !config.routes.some((route) => route.id === name));
  if (unknown.length > 0) return usage(`No route named ${unknown.join(', ')} in ${routesPath}.`);
  if (flags.has('--check')) {
    const code = checkSeal(dir);
    if (code === 0) {
      const files = baselineFiles(dir);
      const shots = files.filter((file) => file.endsWith('.dom.json')).length;
      console.log(`The baseline is the sealed one: ${files.length} files, ${shots} shots of ${new Set(files.filter((file) => file.includes('/')).map((file) => file.split('/')[0])).size} routes.`);
    }
    return code;
  }
  if (flags.has('--probe')) return probe(config, names);
  if (flags.has('--add')) return names.length === 0 ? usage('--add names at least one route.') : addRoutes(config, dir, names);
  return captureAll(config, dir, names, !flags.has('--no-seal'));
}

if (process.argv[1]?.endsWith('baseline.ts')) {
  main(process.argv.slice(2)).then(
    (code) => process.exit(code),
    (error) => {
      console.error(error);
      process.exit(2);
    },
  );
}
