// Checks the cache route of vercel.json against the files a deploy serves. A route after
// `{ "handle": "hit" }` runs only for a file that exists, and the cache rule must give a one-year
// immutable cache to exactly the files `isContentHashed` accepts. vercel-config.test.ts checks that
// no Cache-Control route runs before the hit handle, where a 404 would get it.
// Set T0_STAGED to staging folders, separated by `:`, to check them instead of a new build.
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { beforeAll, describe, expect, it } from 'vitest';

import { scaled } from '../projects/registry/testing/timeouts';
import { docsBuild } from './docs-build';
import { isContentHashed, readFiles, stage } from './stage-public-build';

interface Route {
  readonly src?: string;
  readonly headers?: Readonly<Record<string, string>>;
  readonly handle?: string;
}

const routes = (JSON.parse(readFileSync(fileURLToPath(new URL('../vercel.json', import.meta.url)), 'utf8')) as { routes: readonly Route[] }).routes;
const IMMUTABLE = 'public, max-age=31536000, immutable';

const cacheOf = (route: Route) => Object.entries(route.headers ?? {}).find(([name]) => name.toLowerCase() === 'cache-control')?.[1];
/** The routes Vercel runs once it has served a file: those after the hit handle. */
const hitPhase = routes.slice(routes.findIndex((route) => route.handle === 'hit') + 1);
const caching = routes.filter((route) => route.src !== undefined && cacheOf(route) !== undefined);

// Vercel anchors a `src` to the whole path. A path that must get the cache matches case-sensitive, and
// a path that must not get it fails to match even case-insensitive, so either reading of case passes.
const anchored = (route: Route, flags: '' | 'i') => new RegExp(`^${route.src}$`, flags);

/** What is wrong with the cache of these files, one line each: the paths are relative to the deployed folder. */
function problems(paths: readonly string[]): string[] {
  const found: string[] = [];
  for (const path of paths) {
    const url = `/${path}`;
    if (isContentHashed(path)) {
      const cache = hitPhase.filter((route) => cacheOf(route) !== undefined && anchored(route, '').test(url)).map(cacheOf);
      if (cache.length !== 1 || cache[0] !== IMMUTABLE) found.push(`${path} is hashed and gets ${JSON.stringify(cache)}`);
    } else {
      const cache = caching.filter((route) => anchored(route, 'i').test(url)).map(cacheOf);
      if (cache.length) found.push(`${path} has no hash and gets ${JSON.stringify(cache)}`);
    }
  }
  return found;
}

describe('the cache route of vercel.json', () => {
  it('caches the names the build hashes for a year, and no other name', () => {
    const hashed = ['main-MZYKCPVI.js', 'styles-VOYNQZBI.css', 'content-4K2N0QXZ.css', 'chunk-DmVgvWZ8.js', 'chunk-woXpYk--.js', 'chunk-yi_LIUJX.js', 'media/geist-latin-wght-normal-T72VVCUW.woff2'];
    const plain = ['index.html', 'llms.txt', 'favicon.ico', 'content.css', 'styles.css', 'main.js', 'chunk-DmVgvWZ8.js.map', 'r/registry.json', 'r/main-MZYKCPVI.js', 'r/chunk-DmVgvWZ8.js', 'images/landing-dark.png', 'media/font.woff2', 'media/sub/geist-T72VVCUW.woff2'];
    expect(hashed.filter((path) => !isContentHashed(path))).toEqual([]);
    expect(plain.filter(isContentHashed)).toEqual([]);
    expect(problems([...hashed, ...plain])).toEqual([]);
  });
});

describe('the cache route over a staging folder', () => {
  const given = process.env['T0_STAGED']?.split(':').filter(Boolean);
  const folders: { name: string; paths: string[] }[] = [];

  // One docs build, listed before and after staging: content.css has no hash until the staging step gives it one.
  beforeAll(() => {
    if (given) {
      for (const dir of given) folders.push({ name: dir, paths: [...readFiles(resolve(dir)).keys()] });
      return;
    }
    const build = docsBuild();
    const staged = mkdtempSync(join(tmpdir(), 't0-vercel-cache-'));
    try {
      const browser = join(build.out, 'browser');
      folders.push({ name: 'build', paths: [...readFiles(browser).keys()] });
      stage(browser, [], join(staged, 'out'));
      folders.push({ name: 'staged', paths: [...readFiles(join(staged, 'out')).keys()] });
    } finally {
      rmSync(staged, { recursive: true, force: true });
      build.done();
    }
  }, scaled(300_000));

  it('caches every hashed file for a year and no unhashed file', () => {
    expect(folders.length).toBeGreaterThan(0);
    for (const { name, paths } of folders) {
      const hashed = paths.filter(isContentHashed);
      // Each shape of hashed name is in a build, so a shape left out of vercel.json fails here too.
      expect(hashed.some((path) => /^chunk-/.test(path)) && hashed.some((path) => path.startsWith('media/')) && hashed.some((path) => /^main-.*\.js$/.test(path)), name).toBe(true);
      expect(paths.filter((path) => !isContentHashed(path)).length, name).toBeGreaterThan(3);
      expect(problems(paths), name).toEqual([]);
      if (given) console.log(`${name}: ${paths.length} files, ${hashed.length} hashed and cached, ${paths.length - hashed.length} unhashed and not`);
    }
  });
});
