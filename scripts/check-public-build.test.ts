import { readdirSync, readFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { LOCAL, LOCAL_EXAMPLES, findProblems, type BuildOutput } from './check-public-build';
import { slugOfFile } from './gen-docs';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const CONTENT = join(ROOT, 'projects/docs/content');
const URL = 'https://t0.example';

function build(overrides: Partial<BuildOutput> = {}): BuildOutput {
  return {
    registry: new Map([['registry.json', JSON.stringify({ homepage: URL })], ['button.json', `{"registryDependencies":["${URL}/r/utils.json"]}`]]),
    llms: `The registry is served from ${URL}.`,
    pages: new Map([['installation/angular', { markdown: `npx shadcn add ${URL}/r/init.json`, text: '' }]]),
    scripts: new Map([['main.js', 'console.log(1)']]),
    ...overrides,
  };
}

describe('the check of a public build', () => {
  it('passes a build made for the address', () => {
    expect(findProblems(URL, build())).toEqual([]);
  });

  it('fails a build made for another address, or one that names a local server or says it is not deployed', () => {
    const local = build({
      registry: new Map([['registry.json', JSON.stringify({ homepage: 'http://localhost:4200' })]]),
      llms: 'The registry is served from http://localhost:4200.',
      pages: new Map([
        ['installation/angular', { markdown: 'The registry is not deployed yet. Use http://localhost:4200.', text: 'The registry is not deployed yet.' }],
      ]),
    });
    expect(findProblems(URL, local)).toEqual([
      `r/registry.json was built for http://localhost:4200, not ${URL}: run T0_REGISTRY_URL=${URL} pnpm registry:build.`,
      'r/registry.json names a local server 1 time(s).',
      'llms.txt names a local server 1 time(s).',
      `llms.txt does not name ${URL}.`,
      'docs page installation/angular names a local server 1 time(s), where LOCAL_EXAMPLES allows 0.',
      'docs page installation/angular says the registry is not deployed.',
      `docs page installation/angular does not name ${URL}.`,
    ]);
  });

  it('allows each page exactly the local servers its source describes, so a new one needs a reason', () => {
    const files = (readdirSync(CONTENT, { recursive: true }) as string[]).filter((path) => path.endsWith('.md'));
    const found = Object.fromEntries(
      files
        .map((path) => [slugOfFile(path), readFileSync(join(CONTENT, path), 'utf8').match(LOCAL)?.length ?? 0] as const)
        .filter(([, n]) => n > 0),
    );
    expect(found).toEqual(Object.fromEntries(Object.entries(LOCAL_EXAMPLES).map(([slug, { count }]) => [slug, count])));
  });
});
