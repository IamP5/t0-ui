// `pnpm parity:baseline --add` puts a route the sealed baseline does not have beside the ones it
// has, and changes nothing that was there. Every test runs the command on a small sealed baseline in
// a temp folder, with a server in this process standing in for the upstream site.
import { spawn } from 'node:child_process';
import { createHash } from 'node:crypto';
import { appendFileSync, chmodSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { createServer, type Server } from 'node:http';
import type { AddressInfo } from 'node:net';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { PNG } from 'pngjs';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import { capture, launch } from '../../parity/lib/capture';
import { judgeRegion, judgeShot } from '../../parity/lib/judge';
import { ROOT, ROUTES_PATH, claimOf, loadConfig, shotFiles, shotId, shotsOf, type Config, type DomCapture, type Route } from '../../parity/lib/model';
import { readCapture } from '../../parity/lib/store';
import { SUMS_FILE, baselineFiles, seal, verifySums } from '../../parity/lib/sums';

const LONG = 180_000;
const REGIONS = ['header', 'footer', 'prose'];
const route = (id: string, path: string): Route => ({ id, local: path, upstream: path, shots: 'component', regions: REGIONS });
const ROUTES = [
  route('page-one', '/docs/one'),
  route('page-two', '/docs/two'),
  route('page-three', '/docs/three'),
  route('page-gone', '/docs/gone'),
  route('page-moved', '/docs/moved'),
  route('page-blank', '/docs/blank'),
];

const page = (name: string) => `<!doctype html><html><head><meta charset="utf-8"><title>${name}</title>
<style>body{margin:0;font:16px/24px sans-serif}header{height:56px;background:#eee}.typeset{padding:24px;min-height:700px}footer{height:80px;background:#ddd}</style>
</head><body><header>Fake upstream</header><main class="typeset"><h1>${name}</h1><p>The page that stands for upstream in a test.</p></main><footer>Footer</footer></body></html>`;

let scratch: string;
let server: Server;
let origin: string;
let routesPath: string;
let config: Config;
/** Every path the fake upstream was asked for. */
const hits: string[] = [];

beforeAll(async () => {
  scratch = mkdtempSync(join(tmpdir(), 'parity-add-test-'));
  mkdirSync(join(scratch, 'tmp'));
  server = createServer((request, response) => {
    const path = new URL(request.url ?? '/', 'http://localhost').pathname;
    hits.push(path);
    if (path === '/docs/moved') return response.writeHead(302, { location: '/docs/one' }).end();
    if (path === '/docs/blank') return response.writeHead(200, { 'content-type': 'text/html' }).end('<!doctype html><title>blank</title><p>Nothing here.</p>');
    const name = /^\/docs\/(one|two|three)$/.exec(path)?.[1];
    response.writeHead(name ? 200 : 404, { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store' }).end(name ? page(name) : 'Not found');
  });
  await new Promise<void>((ready) => server.listen(0, '127.0.0.1', ready));
  origin = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
  routesPath = join(scratch, 'routes.json');
  writeFileSync(routesPath, JSON.stringify({ ...JSON.parse(readFileSync(ROUTES_PATH, 'utf8')), upstreamOrigin: origin, routes: ROUTES }));
  config = loadConfig(routesPath);
});

afterAll(async () => {
  server.closeAllConnections();
  await new Promise((done) => server.close(done));
  rmSync(scratch, { recursive: true, force: true });
});

function png(width: number, height: number, grey = 255): Buffer {
  const image = new PNG({ width, height });
  for (let i = 0; i < width * height; i++) image.data.set([grey, grey, grey, 255], i * 4);
  return PNG.sync.write(image);
}

/** A sealed baseline that holds page-one and its capture record, in a new folder. */
function sealedBaseline(): string {
  const dir = mkdtempSync(join(scratch, 'baseline-'));
  for (const shot of shotsOf(config, ROUTES[0]!)) {
    const files = shotFiles(dir, 'page-one', shot);
    mkdirSync(join(dir, 'page-one'), { recursive: true });
    const dom: DomCapture = {
      url: `${origin}/docs/one`,
      path: '/docs/one',
      capturedAt: '2026-12-07T00:30:00.000Z',
      viewport: config.viewports[String(shot.viewport)]!,
      scheme: shot.scheme,
      page: { width: shot.viewport, height: 900 },
      stable: true,
      regions: { header: { count: 1, visible: true, rect: { x: 0, y: 0, width: shot.viewport, height: 56 }, styles: {} } },
      masks: {},
      tokens: {},
    };
    writeFileSync(files.png, png(8, 8));
    writeFileSync(files.crop('header'), png(8, 2));
    writeFileSync(files.dom, `${JSON.stringify(dom, null, 1)}\n`);
  }
  writeFileSync(join(dir, 'capture.json'), `${JSON.stringify({ capturedOn: '2026-12-07', shotCount: 3 }, null, 1)}\n`);
  seal(dir);
  return dir;
}

/** Every file and folder under `dir` with its bytes, mode and time of last change. */
function tree(dir: string): Record<string, string> {
  const entries: Record<string, string> = {};
  for (const name of (readdirSync(dir, { recursive: true }) as string[]).sort()) {
    const stat = statSync(join(dir, name));
    entries[name] = stat.isDirectory() ? 'folder' : `${createHash('sha256').update(readFileSync(join(dir, name))).digest('hex')} ${(stat.mode & 0o777).toString(8)} ${stat.mtimeMs}`;
  }
  return entries;
}

interface Run {
  readonly code: number | null;
  readonly output: string;
}

/**
 * Runs the command as `pnpm parity:baseline` does. `whenAsked` is called on its first request to
 * the fake upstream, with a function that kills the command and every process it started.
 */
function baseline(args: readonly string[], whenAsked?: (kill: () => void) => void): Promise<Run> {
  return new Promise((done) => {
    const child = spawn(join(ROOT, 'node_modules/.bin/tsx'), ['parity/baseline.ts', ...args, '--routes', routesPath], { cwd: ROOT, env: { ...process.env, TMPDIR: join(scratch, 'tmp') }, detached: true });
    let output = '';
    child.stdout.on('data', (chunk) => (output += chunk));
    child.stderr.on('data', (chunk) => (output += chunk));
    const before = hits.length;
    const watch = whenAsked && setInterval(() => hits.length > before && (clearInterval(watch), whenAsked(() => process.kill(-child.pid!, 'SIGKILL'))), 20);
    child.on('close', (code) => (clearInterval(watch), done({ code, output })));
  });
}

const add = (dir: string, ...ids: string[]) => baseline(['--add', ...ids, '--dir', dir]);
const sums = (dir: string) => readFileSync(join(dir, SUMS_FILE), 'utf8');
const records = (dir: string) => readdirSync(dir).filter((name) => name.startsWith('capture.added.'));

describe('adding a route the sealed baseline does not have', () => {
  let dir: string;
  let before: Record<string, string>;
  let sumsBefore: string;
  let first: Run;
  let afterFirst: Record<string, string>;
  let sumsAfterFirst: string;
  let second: Run;

  beforeAll(async () => {
    dir = sealedBaseline();
    before = tree(dir);
    sumsBefore = sums(dir);
    first = await add(dir, 'page-two');
    afterFirst = tree(dir);
    sumsAfterFirst = sums(dir);
    second = await add(dir, 'page-three');
  }, LONG);

  const addedBy = (earlier: string, later: string) => later.slice(earlier.length).split('\n').filter(Boolean);

  it('writes every shot of the route, read-only, with the files a captured route has', () => {
    expect(first.output).toContain('Added');
    expect(first.code).toBe(0);
    const expected = ['1440-dark', '1440-light', '390-light'].flatMap((shot) => ['dom.json', 'footer.png', 'header.png', 'png', 'prose.png'].map((kind) => `${shot}.${kind}`)).sort();
    expect(readdirSync(join(dir, 'page-two')).sort()).toEqual(expected);
    for (const name of expected) expect(statSync(join(dir, 'page-two', name)).mode & 0o777).toBe(0o444);
    const dom = JSON.parse(readFileSync(join(dir, 'page-two', '1440-light.dom.json'), 'utf8')) as DomCapture;
    expect(dom.url).toBe(`${origin}/docs/two`);
    expect(dom.viewport).toEqual(config.viewports['1440']);
    expect(Object.keys(dom.regions)).toEqual(REGIONS);
  });

  it('appends a sum for each new file and leaves every line that was there as it was', () => {
    expect(sumsAfterFirst.startsWith(sumsBefore)).toBe(true);
    const added = addedBy(sumsBefore, sumsAfterFirst);
    const [record] = records(dir).sort();
    expect(added.map((line) => line.slice(66)).sort()).toEqual([record, ...readdirSync(join(dir, 'page-two')).map((name) => `page-two/${name}`)].sort());
    for (const line of added) expect(line.slice(0, 64)).toBe(createHash('sha256').update(readFileSync(join(dir, line.slice(66)))).digest('hex'));
  });

  it('leaves every file that was there with the same bytes, mode and time', () => {
    const { [SUMS_FILE]: sumsThen, ...rest } = before;
    const { [SUMS_FILE]: sumsNow, ...restNow } = afterFirst;
    expect(Object.fromEntries(Object.keys(rest).map((name) => [name, restNow[name]]))).toEqual(rest);
    expect(sumsNow!.split(' ')[1]).toBe(sumsThen!.split(' ')[1]);
  });

  it('records the date, URL, time and browser of the new shots in a file beside capture.json', () => {
    const [name] = records(dir).sort();
    const record = JSON.parse(readFileSync(join(dir, name!), 'utf8'));
    expect(record.routes).toEqual(['page-two']);
    expect(record.capturedOn).toBe(new Date().toISOString().slice(0, 10));
    expect(record.chromium).toMatch(/^\d+\./);
    expect(record.shots.map((shot: { route: string; shot: string; url: string }) => `${shot.route} ${shot.shot} ${shot.url}`)).toEqual(
      ['1440-light', '1440-dark', '390-light'].map((shot) => `page-two ${shot} ${origin}/docs/two`),
    );
    for (const shot of record.shots) expect(Date.parse(shot.capturedAt)).toBeGreaterThan(Date.parse('2026-12-07T00:30:00.000Z'));
    expect(record.noiseFloor.samples).toEqual([expect.objectContaining({ route: 'page-two', shot: '1440-light', shotRatio: 0, worstRegionRatio: 0 })]);
    expect(statSync(join(dir, name!)).mode & 0o777).toBe(0o444);
  });

  it('passes the ordinary sums check afterwards', async () => {
    expect(verifySums(dir).problems).toEqual([]);
    const check = await baseline(['--check', '--dir', dir]);
    expect(check.output).toContain('The baseline is the sealed one');
    expect(check.code).toBe(0);
  }, LONG);

  it('is read by the judge like any other route', async () => {
    const added = ROUTES[1]!;
    const browser = await launch();
    try {
      for (const shot of shotsOf(config, added)) {
        const upstream = readCapture(dir, added.id, shot);
        expect(upstream, shotId(shot)).toBeDefined();
        const local = await capture(browser, { config, url: origin + added.local, path: added.local, route: added.id, shot, regions: added.regions });
        if (local.kind !== 'captured') throw new Error(local.reason);
        expect(judgeShot(config, upstream!, local.capture).pass).toBe(true);
        for (const name of added.regions) expect(judgeRegion(config, name, upstream!, local.capture, claimOf(config, added, name, shot.viewport)).failures).toEqual([]);
        const darker = { ...local.capture, crops: { ...local.capture.crops, header: png(shot.viewport, 56, 0) } };
        expect(judgeRegion(config, 'header', upstream!, darker, claimOf(config, added, 'header', shot.viewport)).failures).toEqual([expect.stringContaining('header pixels')]);
      }
    } finally {
      await browser.close();
    }
  }, LONG);

  it('keeps every earlier line the same bytes when a second route is added later', () => {
    expect(second.code).toBe(0);
    const sumsNow = sums(dir);
    expect(sumsNow.startsWith(sumsAfterFirst)).toBe(true);
    expect(addedBy(sumsAfterFirst, sumsNow).filter((line) => !line.slice(66).startsWith('capture.added.')).every((line) => line.slice(66).startsWith('page-three/'))).toBe(true);
    const now = tree(dir);
    const { [SUMS_FILE]: _then, ...rest } = afterFirst;
    expect(Object.fromEntries(Object.keys(rest).map((name) => [name, now[name]]))).toEqual(rest);
    expect(records(dir)).toHaveLength(2);
    expect(verifySums(dir).problems).toEqual([]);
    expect(baselineFiles(dir).filter((file) => file.endsWith('.dom.json'))).toHaveLength(9);
  });

  it('leaves nothing behind in the temp folder', () => {
    expect(readdirSync(join(scratch, 'tmp')).filter((name) => name.startsWith('parity-add-'))).toEqual([]);
  });
});

describe('an add that is refused', () => {
  /** Runs the command on a new sealed baseline and expects the baseline and the upstream untouched. */
  async function refused(args: (dir: string) => string[], prepare: (dir: string) => void = () => undefined): Promise<Run> {
    const dir = sealedBaseline();
    prepare(dir);
    const before = tree(dir);
    const asked = hits.length;
    const run = await baseline([...args(dir), '--dir', dir]);
    expect(tree(dir)).toEqual(before);
    expect(hits.slice(asked)).toEqual([]);
    return run;
  }

  it('refuses a route that has a baseline folder, and changes nothing', async () => {
    const run = await refused(() => ['--add', 'page-one']);
    expect(run.output).toContain('page-one already has a baseline');
    expect(run.code).toBe(1);
  }, LONG);

  it('refuses a route whose folder exists and is empty', async () => {
    const run = await refused(() => ['--add', 'page-two'], (dir) => mkdirSync(join(dir, 'page-two')));
    expect(run.output).toContain('page-two already has a baseline');
    expect(run.code).toBe(1);
  }, LONG);

  it('exits 3 on a changed baseline file before anything is captured', async () => {
    const run = await refused(
      () => ['--add', 'page-two'],
      (dir) => {
        const file = join(dir, 'page-one', '1440-light.dom.json');
        chmodSync(file, 0o644);
        appendFileSync(file, ' ');
      },
    );
    expect(run.output).toContain('BASELINE MODIFIED');
    expect(run.output).toContain('changed: page-one/1440-light.dom.json');
    expect(run.code).toBe(3);
  }, LONG);

  it('refuses a route id that routes.json does not have', async () => {
    const run = await refused(() => ['--add', 'page-nine']);
    expect(run.output).toContain('No route named page-nine');
    expect(run.code).toBe(2);
  }, LONG);

  it('refuses when no route is named', async () => {
    const run = await refused(() => ['--add']);
    expect(run.code).toBe(2);
  }, LONG);

  it('still never captures over a sealed baseline without --add', async () => {
    const run = await refused(() => ['page-two']);
    expect(run.output).toContain('is sealed');
    expect(run.code).toBe(1);
  }, LONG);
});

describe('an add that fails after it has started', () => {
  async function failed(ids: string[], whenAsked?: (kill: () => void) => void): Promise<Run> {
    const dir = sealedBaseline();
    const before = tree(dir);
    const run = await baseline(['--add', ...ids, '--dir', dir], whenAsked);
    expect(tree(dir)).toEqual(before);
    return run;
  }

  it('writes nothing when upstream answers a named route with a not-found page, also for the route captured before it', async () => {
    const run = await failed(['page-two', 'page-gone']);
    expect(run.output).toContain('page-gone');
    expect(run.output).toContain('HTTP 404');
    expect(run.code).toBe(1);
  }, LONG);

  it('writes nothing when upstream sends a named route to another page', async () => {
    const run = await failed(['page-moved']);
    expect(run.output).toContain('page-moved');
    expect(run.output).toContain('/docs/one');
    expect(run.code).toBe(1);
  }, LONG);

  it('writes nothing when upstream answers 200 with a page that has none of the regions', async () => {
    const run = await failed(['page-blank']);
    expect(run.output).toContain('page-blank: header');
    expect(run.code).toBe(1);
  }, LONG);

  it('leaves the baseline as it was when the run is killed while it captures', async () => {
    let killed = false;
    const run = await failed(['page-two'], (kill) => ((killed = true), kill()));
    expect(killed).toBe(true);
    expect(run.code).toBeNull();
  }, LONG);
});
