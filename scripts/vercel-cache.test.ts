// Checks the header and rewrite rules of vercel.json against the files a deploy serves.
// The cache rule must give a one-year immutable cache to exactly the files `isContentHashed` accepts,
// and no rewrite may turn a request for a missing hashed file into index.html.
// Set T0_STAGED to staging folders, separated by `:`, to check them instead of a new build.
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { beforeAll, describe, expect, it } from 'vitest';

import { scaled } from '../projects/registry/testing/timeouts';
import { buildDocs } from './initial-chunk';
import { isContentHashed, readFiles, stage } from './stage-public-build';

interface Header {
  readonly key: string;
  readonly value: string;
}
interface VercelConfig {
  readonly headers: readonly { readonly source: string; readonly headers: readonly Header[] }[];
  readonly rewrites: readonly { readonly source: string; readonly destination: string }[];
}

const config = JSON.parse(readFileSync(fileURLToPath(new URL('../vercel.json', import.meta.url)), 'utf8')) as VercelConfig;
const IMMUTABLE = 'public, max-age=31536000, immutable';

/**
 * The RegExp Vercel tests a request path against for a `source`. Vercel compiles a source with
 * path-to-regexp, strict and case-sensitive. This takes the subset whose translation is plain: a literal
 * path, then at most one `(...)` group of regex with no capturing group inside. Anything else throws.
 */
function compileSource(source: string): RegExp {
  const parts = /^(\/[A-Za-z0-9._/-]*)(?:\((.*)\))?$/.exec(source);
  const inner = parts?.[2];
  const literal = parts?.[1];
  if (!literal || (inner !== undefined && (inner.startsWith('?') || /\((?!\?)/.test(inner.replace(/\\./g, '')))))
    throw new Error(`${source} is outside the subset of path-to-regexp this test compiles.`);
  return new RegExp(`^${literal.replace(/[.]/g, '\\.')}${inner === undefined ? '' : `(${inner})`}$`);
}

const headerRules = config.headers.map((rule) => ({ test: compileSource(rule.source), headers: rule.headers }));
const rewriteRules = config.rewrites.map((rule) => ({ source: rule.source, test: compileSource(rule.source) }));

/** Every header Vercel adds to a response for the path: each rule whose source matches adds its own. */
const headersFor = (path: string): Header[] => headerRules.filter((rule) => rule.test.test(`/${path}`)).flatMap((rule) => rule.headers);
const cacheOf = (path: string) => headersFor(path).filter((header) => header.key.toLowerCase() === 'cache-control').map((header) => header.value);

/** What is wrong with the rules for these paths, one line each: the paths are relative to the deployed folder. */
function problems(paths: readonly string[]): string[] {
  const found: string[] = [];
  for (const path of paths) {
    const cache = cacheOf(path);
    if (isContentHashed(path) && (cache.length !== 1 || cache[0] !== IMMUTABLE)) found.push(`${path} is hashed and gets ${JSON.stringify(cache)}`);
    if (!isContentHashed(path) && cache.length) found.push(`${path} has no hash and gets ${JSON.stringify(cache)}`);
    if (!headersFor(path).some((header) => header.key === 'X-Robots-Tag' && header.value === 'noindex')) found.push(`${path} lacks X-Robots-Tag: noindex`);
  }
  return found;
}

/** The rewrite sources that match the path, which must be none for a file that should 404. */
const rewrittenBy = (path: string) => rewriteRules.filter((rule) => rule.test.test(path)).map((rule) => rule.source);

describe('the rules of vercel.json', () => {
  it('compiles each source as Vercel does', () => {
    expect(compileSource('/(.*)').source).toBe('^\\/(.*)$');
    expect(compileSource('/media/([^/]+)').test('/media/a.woff2')).toBe(true);
    expect(compileSource('/media/([^/]+)').test('/media/a.woff2/')).toBe(false);
    expect(compileSource('/(chunk-x)').test('/CHUNK-x')).toBe(false);
    expect(() => compileSource('/:path*')).toThrow();
    expect(() => compileSource('/(a(b))')).toThrow();
  });

  it('caches the names the build hashes for a year, and no other name', () => {
    const hashed = ['main-MZYKCPVI.js', 'styles-VOYNQZBI.css', 'content-4K2N0QXZ.css', 'chunk-DmVgvWZ8.js', 'chunk-woXpYk--.js', 'chunk-yi_LIUJX.js', 'media/geist-latin-wght-normal-T72VVCUW.woff2'];
    const plain = ['index.html', 'llms.txt', 'favicon.ico', 'content.css', 'styles.css', 'main.js', 'chunk-DmVgvWZ8.js.map', 'r/registry.json', 'r/main-MZYKCPVI.js', 'r/chunk-DmVgvWZ8.js', 'images/landing-dark.png', 'media/font.woff2', 'media/sub/geist-T72VVCUW.woff2'];
    expect(hashed.filter((path) => !isContentHashed(path))).toEqual([]);
    expect(problems([...hashed, ...plain])).toEqual([]);
  });

  it('leaves a missing hashed file a 404, and sends a page address to index.html', () => {
    // A missing file of each name shape: a rewrite to index.html would answer it with HTML and status 200.
    for (const path of ['/main-ZZZZZZZZ.js', '/styles-ZZZZZZZZ.css', '/chunk-Zz_Zz-Zz.js', '/media/geist-ZZZZZZZZ.woff2']) expect(rewrittenBy(path), path).toEqual([]);
    expect(rewrittenBy('/docs/components/button')).not.toEqual([]);
  });
});

describe('the rules over a staging folder', () => {
  const given = process.env['T0_STAGED']?.split(':').filter(Boolean);
  const folders: { name: string; paths: string[] }[] = [];

  // One docs build, listed before and after staging: content.css has no hash until the staging step gives it one.
  beforeAll(() => {
    if (given) {
      for (const dir of given) folders.push({ name: dir, paths: [...readFiles(resolve(dir)).keys()] });
      return;
    }
    buildDocs((out) => {
      const browser = join(out, 'browser');
      folders.push({ name: 'build', paths: [...readFiles(browser).keys()] });
      const staged = mkdtempSync(join(tmpdir(), 't0-vercel-cache-'));
      try {
        stage(browser, [], join(staged, 'out'));
        folders.push({ name: 'staged', paths: [...readFiles(join(staged, 'out')).keys()] });
      } finally {
        rmSync(staged, { recursive: true, force: true });
      }
    });
  }, scaled(300_000));

  it('caches every hashed file for a year, no unhashed file, and marks every file noindex', () => {
    for (const { name, paths } of folders) {
      const hashed = paths.filter(isContentHashed);
      // Each shape of hashed name is in a build, so a shape left out of vercel.json fails here too.
      expect(hashed.some((path) => /^chunk-/.test(path)) && hashed.some((path) => path.startsWith('media/')) && hashed.some((path) => /^main-.*\.js$/.test(path))).toBe(true);
      expect(paths.filter((path) => !isContentHashed(path)).length).toBeGreaterThan(3);
      expect(problems(paths), name).toEqual([]);
    }
  });
});
