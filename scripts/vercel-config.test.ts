// vercel.json serves the prebuilt docs app. Vercel serves a real file before it applies a rewrite, so
// the one rewrite only decides what a path with no file gets: an app route gets index.html, and a
// registry item or any other file name gets a 404, never the app shell. The source is matched here as
// Vercel matches it, anchored to the whole path.
import { readFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const config = JSON.parse(readFileSync(join(ROOT, 'vercel.json'), 'utf8'));

describe('vercel.json', () => {
  it('serves the prebuilt docs app and only checks that it is there', () => {
    expect(config.outputDirectory).toBe('dist/docs/browser');
    expect(config.framework).toBeNull();
    expect(config.installCommand).toBe('');
    for (const step of config.buildCommand.split('&&')) expect(step.trim()).toMatch(/^test -f dist\/docs\/browser\/\S+$/);
  });

  it('sends an app route with no file to index.html and leaves every file name to a 404', () => {
    expect(config.rewrites).toHaveLength(1);
    const [{ source, destination }] = config.rewrites;
    expect(destination).toBe('/index.html');
    const appShell = (path: string) => new RegExp(`^${source}$`).test(path);

    for (const path of ['/', '/docs', '/docs/known-issues', '/docs/components/button', '/charts/area', '/create', '/view/login-01', '/r'])
      expect(appShell(path), path).toBe(true);
    for (const path of ['/r/button.json', '/r/missing.json', '/r/', '/r/styles/x', '/llms.txt', '/registry.json', '/favicon.ico', '/chunk-ABC.js', '/media/geist.woff2'])
      expect(appShell(path), path).toBe(false);
  });

  it('asks search engines not to index any file, not only the pages', () => {
    expect(config.headers).toContainEqual({ source: '/(.*)', headers: [{ key: 'X-Robots-Tag', value: 'noindex' }] });
  });
});
