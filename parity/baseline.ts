// Captures the baseline from the upstream site, once, and seals it. See parity/README.md.
//
//   pnpm parity:baseline --check            the baseline is the sealed one: exit 0, or BASELINE MODIFIED and exit 3
//   pnpm parity:baseline --probe [route...] load each route once and say what every region and mask matches. Writes nothing
//   pnpm parity:baseline                    capture every shot that is missing, measure the noise floor, then seal
//
// A sealed baseline is never captured again: the command refuses. An unsealed one is resumed.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { platform, release } from 'node:os';

import { capture, launch, userAgent } from './lib/capture';
import { judgeRegion, judgeShot, percent } from './lib/judge';
import { BASELINE_DIR, loadConfig, shotFiles, shotId, shotsOf, type Config, type DomCapture, type Route, type Shot } from './lib/model';
import { baselineFiles, isSealed, seal, verifySums } from './lib/sums';
import { readCapture, writeCapture } from './lib/store';

const PAUSE_MS = 1200;
const CAPTURE_FILE = 'capture.json';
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
      const regions = route.regions.map((name) => judgeRegion(config, name, first, again.capture));
      const worst = regions.filter((verdict) => verdict.pixels).sort((a, b) => b.pixels!.ratio - a.pixels!.ratio)[0];
      const sample: NoiseSample = {
        route: route.id,
        shot: shotId(shot),
        shotRatio: judgeShot(config, first, again.capture).ratio,
        worstRegion: worst?.region ?? null,
        worstRegionRatio: worst?.pixels?.ratio ?? 0,
        rectFailures: regions.flatMap((verdict) => verdict.failures.filter((failure) => failure.includes(' rect.'))),
      };
      samples.push(sample);
      console.log(`noise ${sample.route} ${sample.shot}: shot ${percent(sample.shotRatio)}, worst region ${sample.worstRegion} ${percent(sample.worstRegionRatio)}`);
    }

    const shots: { route: string; shot: string; url: string; capturedAt: string; stable: boolean }[] = [];
    const neverMatched: string[] = [];
    for (const route of captured) {
      const doms = shotsOf(config, route).map((shot) => [shot, JSON.parse(readFileSync(shotFiles(dir, route.id, shot).dom, 'utf8')) as DomCapture] as const);
      for (const [shot, dom] of doms) shots.push({ route: route.id, shot: shotId(shot), url: dom.url, capturedAt: dom.capturedAt, stable: dom.stable });
      for (const name of route.regions) {
        if (name !== 'tokens' && doms.every(([, dom]) => dom.regions[name]!.count === 0)) neverMatched.push(`${route.id}: ${name} (${config.regions[name]!.selector})`);
      }
    }
    const maxOf = (values: number[]) => values.reduce((max, value) => Math.max(max, value), 0);
    const record = {
      capturedOn: started.slice(0, 10),
      startedAt: shots.map((shot) => shot.capturedAt).sort()[0] ?? started,
      finishedAt: new Date().toISOString(),
      upstreamOrigin: config.upstreamOrigin,
      chromium: browser.version(),
      userAgent: userAgent(browser),
      platform: `${platform()} ${release()}`,
      deviceScaleFactor: config.deviceScaleFactor,
      shotCount: shots.length,
      noUpstream,
      unstable: shots.filter((shot) => !shot.stable).map((shot) => `${shot.route} ${shot.shot}`),
      noiseFloor: {
        how: 'Each sample is a second capture of the same upstream URL, judged against the first like a local page.',
        maxShotRatio: maxOf(samples.map((sample) => sample.shotRatio)),
        maxRegionRatio: maxOf(samples.map((sample) => sample.worstRegionRatio)),
        samples,
      },
      shots,
    };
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

async function main(args: readonly string[]): Promise<number> {
  const flags = new Set(args.filter((arg) => arg.startsWith('--')));
  const dirAt = args.indexOf('--dir');
  const dir = dirAt >= 0 ? args[dirAt + 1]! : BASELINE_DIR;
  const names = args.filter((arg, index) => !arg.startsWith('--') && index !== dirAt + 1);
  const config = loadConfig();
  const unknown = names.filter((name) => !config.routes.some((route) => route.id === name));
  if (unknown.length > 0) {
    console.error(`No route named ${unknown.join(', ')} in parity/routes.json.`);
    return 2;
  }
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
