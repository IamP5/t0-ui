import { readdirSync, readFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const OWNER = 'scripts/docs-build.ts';

/** Every test file of the packages run: the folders vitest.packages.config.ts includes. */
const tests = (): string[] =>
  ['packages', 'scripts', 'verification'].flatMap((folder) =>
    readdirSync(join(ROOT, folder), { recursive: true, encoding: 'utf8' })
      .filter((file) => file.endsWith('.test.ts') && !file.includes('node_modules'))
      .map((file) => join(folder, file).split('\\').join('/')),
  );

describe('the docs build of a packages run', () => {
  it('is started in one place, so the files of a run share one build', () => {
    // Ten builds at once left the maintainer's Mac no free memory. See scripts/docs-build.ts.
    const starts = new RegExp(["'ng'", "'build'"].join(', '));
    const builders = tests().filter((file) => starts.test(readFileSync(join(ROOT, file), 'utf8')));
    expect(builders, `These test files start \`ng build\` themselves. Call docsBuild() from ${OWNER} instead.`).toEqual([]);
    expect(readFileSync(join(ROOT, OWNER), 'utf8')).toMatch(starts);
  });
});
