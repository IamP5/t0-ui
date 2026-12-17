// vercel.json serves the prebuilt docs app through Vercel's `routes`, which run in phases. Routes
// before `{ "handle": "filesystem" }` run on every request. Routes between it and `{ "handle": "hit" }`
// run only when no file has the path, and routes after the hit handle run only when a file was served.
// So the one-year cache sits after the hit handle, where a 404 of a missing file can never get it.
// A `src` is a regular expression that Vercel anchors to the whole path: it is compiled here as `^src$`.
// A clause that a path must match compiles it case-sensitive, and a clause that a path must not match
// compiles it case-insensitive, so each clause holds whichever way Vercel treats case.
import { readFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const config = JSON.parse(readFileSync(join(ROOT, 'vercel.json'), 'utf8'));

interface Route {
  readonly src?: string;
  readonly dest?: string;
  readonly status?: number;
  readonly headers?: Readonly<Record<string, string>>;
  readonly continue?: boolean;
  readonly handle?: string;
}
const routes = config.routes as readonly Route[];

const regex = (route: Route, flags: '' | 'i') => new RegExp(`^${route.src}$`, flags);
const mustMatch = (route: Route, path: string) => regex(route, '').test(path);
const mayMatch = (route: Route, path: string) => regex(route, 'i').test(path);
const handleAt = (name: string) => routes.findIndex((route) => route.handle === name);
const header = (route: Route, key: string) => Object.entries(route.headers ?? {}).find(([name]) => name.toLowerCase() === key.toLowerCase())?.[1];

const FILESYSTEM = handleAt('filesystem');
const HIT = handleAt('hit');
const fallbacks = routes.filter((route) => route.dest === '/index.html');
const redirects = routes.filter((route) => route.status === 308);

/** Where the redirect sends the path, or undefined when no redirect route matches it. */
function redirected(path: string): string | undefined {
  const route = redirects.find((candidate) => mayMatch(candidate, path));
  return route && path.replace(regex(route, 'i'), header(route, 'Location') ?? '');
}

// App routes from projects/docs/src/app/app.routes.ts, and every docs slug of the sidebar.
const meta = JSON.parse(readFileSync(join(ROOT, 'projects/docs/content/meta.json'), 'utf8')) as { sections: { pages: string[] }[]; unlisted?: string[] };
const docs = [...meta.sections.flatMap((section) => section.pages), ...(meta.unlisted ?? [])].map((slug) => (slug === 'index' ? '/docs' : `/docs/${slug}`));
const APP = ['/', '/docs', '/blocks', '/charts', '/charts/area', '/colors', '/examples/dashboard', '/typeset', '/sink', '/create', '/motion', '/themes', '/preview/button-demo', '/view/login-01', '/r', ...docs];
const FILES = ['/r/button.json', '/r/missing.json', '/r/', '/r/styles/x', '/llms.txt', '/registry.json', '/favicon.ico', '/index.html', '/chunk-ZZZZ9999.js', '/main-QQQQ1111.js', '/content-ABCD1234.css', '/media/geist-ZZZZZZZZ.woff2', '/images/x.png'];

describe('vercel.json', () => {
  it('serves the prebuilt docs app and only checks that it is there', () => {
    expect(config.outputDirectory).toBe('dist/docs/browser');
    expect(config.framework).toBeNull();
    expect(config.installCommand).toBe('');
    for (const step of config.buildCommand.split('&&')) expect(step.trim()).toMatch(/^test -f (dist\/docs\/browser\/\S+|api\/init\.mjs)$/);
    // Without the function, every setup command of /create would answer 404.
    expect(config.buildCommand).toContain('test -f api/init.mjs');
  });

  it('uses routes alone, since Vercel refuses the newer keys beside it', () => {
    for (const key of ['rewrites', 'headers', 'cleanUrls', 'trailingSlash', 'redirects']) expect(config, key).not.toHaveProperty(key);
    expect(FILESYSTEM).toBeGreaterThan(0);
    expect(HIT).toBeGreaterThan(FILESYSTEM);
  });

  it('marks every path noindex first, and goes on to the other routes', () => {
    const [first] = routes;
    expect(header(first!, 'X-Robots-Tag')).toBe('noindex');
    expect(first!.continue).toBe(true);
    for (const path of [...APP, ...FILES, '/a/b/', '/x?y=1']) expect(mustMatch(first!, path), path).toBe(true);
  });

  it('sets Cache-Control only after the hit handle, so a 404 never gets it', () => {
    const caching = routes.flatMap((route, at) => (header(route, 'Cache-Control') === undefined ? [] : [at]));
    expect(caching.length).toBeGreaterThan(0);
    for (const at of caching) expect(at, JSON.stringify(routes[at])).toBeGreaterThan(HIT);
    // A later handle would start a phase that also runs on a miss or an error.
    expect(routes.slice(HIT + 1).some((route) => route.handle)).toBe(false);
  });

  it('sends an app route with no file to index.html and leaves every file name to a 404', () => {
    expect(fallbacks).toHaveLength(1);
    const [fallback] = fallbacks;
    // Between the filesystem and hit handles: it runs only when no file has the path.
    const at = routes.indexOf(fallback!);
    expect(at).toBeGreaterThan(FILESYSTEM);
    expect(at).toBeLessThan(HIT);
    expect(docs.length).toBeGreaterThan(50);
    for (const path of APP) expect(mustMatch(fallback!, path), path).toBe(true);
    for (const path of FILES) expect(mayMatch(fallback!, path), path).toBe(false);
  });

  it('sends /r/init, and nothing else, to the function of scripts/build-init-function.ts', () => {
    const functions = routes.filter((route) => route.dest?.startsWith('/api/'));
    expect(functions).toEqual([{ src: '/r/init', dest: '/api/init' }]);
    expect(routes.indexOf(functions[0]!)).toBeLessThan(FILESYSTEM);
    for (const path of [...APP, ...FILES, '/r/init.json']) expect(mayMatch(functions[0]!, path), path).toBe(false);
  });

  it('redirects a path with a trailing slash to the path without one, once, and never off the site', () => {
    expect(redirects).toHaveLength(1);
    expect(routes.indexOf(redirects[0]!)).toBeLessThan(FILESYSTEM);
    expect(redirected('/docs/')).toBe('/docs');
    expect(redirected('/docs/components/button/')).toBe('/docs/components/button');
    expect(redirected('/r/')).toBe('/r');
    // The root, a file, and a path with an empty segment stay put: `//evil.com/` must not answer `Location: //evil.com`.
    for (const path of ['/', '//', '//evil.com/', '/docs//', '/r/x.json', '/docs', ...APP.filter((path) => path !== '/')]) expect(redirected(path), path).toBeUndefined();
    for (const path of ['/docs/', '/a/b/c/', '/r/']) {
      const target = redirected(path)!;
      expect(target.startsWith('/') && !target.startsWith('//'), target).toBe(true);
      expect(redirected(target), target).toBeUndefined();
    }
  });
});
