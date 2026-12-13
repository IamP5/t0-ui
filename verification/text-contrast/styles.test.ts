// The contrast rule in the eight styles. A component ships in each, with the utilities that style
// gives its `cn-*` names, so `check.ts --style <style>` measures the tree of that style against
// findings/<style>/. These tests pin what a style may record, and that a look that fails in one
// style is found there.
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { afterAll, describe, expect, it } from 'vitest';

import { scaled } from '../../projects/registry/testing/timeouts';
import { DOCS_STYLE, STYLES, treeUiDir, type StyleName } from '../../scripts/styles';
import { load, run, useStyle } from './check';

const HERE = dirname(fileURLToPath(import.meta.url));
const ROOT = resolve(HERE, '../..');

interface Recorded {
  readonly where: string;
  readonly text: string;
  readonly on: string;
}
const recorded = (style: StyleName): Recorded[] => {
  const dir = join(HERE, 'findings', style);
  return existsSync(dir)
    ? readdirSync(dir).flatMap(
        (file) => JSON.parse(readFileSync(join(dir, file), 'utf8')) as Recorded[],
      )
    : [];
};
/** A finding without its states and without what lies under its surface: the part, the text color and the surface. */
const kind = (finding: Recorded) =>
  `${finding.where.replace(/ \[.*$/, '')} | ${finding.text} | ${finding.on.split(' over ')[0]}`;

describe('the recorded findings of a style', () => {
  // nova's record is the list of defects the project keeps on purpose: verify-text-contrast, "Findings
  // fixed". Another style draws the same parts, so it may keep the same defects and no other. A pair
  // that fails in one style alone is fixed with a look patch in projects/registry/style-patches.json.
  it('are, in every style but nova, of a part, a text color and a surface that nova records too', () => {
    const known = new Set(recorded(DOCS_STYLE).map(kind));
    expect(known.size).toBeGreaterThan(20);
    for (const style of STYLES) {
      const own = [...new Set(recorded(style).map(kind))].filter((entry) => !known.has(entry));
      expect(
        own,
        `${style} records a defect nova does not have. Fix it with a look patch, or record it in nova first`,
      ).toEqual([]);
    }
  });

  it('are in a folder of their style, and no file lies beside the folders', () => {
    expect(readdirSync(join(HERE, 'findings')).sort()).toEqual([...STYLES].sort());
  });
});

describe('a look that fails in one style', () => {
  afterAll(() => useStyle(DOCS_STYLE));

  // rhea fills its fields. shadcn's fill, `bg-input/50`, leaves the placeholder at 4.39:1, and a
  // look patch of rhea writes `bg-input/30`. nova has no fill in light mode, so only the run in
  // rhea can find it.
  it(
    'is found in the tree of that style: rhea with the field fill of shadcn back',
    async () => {
      const file = join(ROOT, treeUiDir('rhea'), 'input/input.ts');
      const text = readFileSync(file, 'utf8');
      expect(text.split('bg-input/30').length, 'the look patch of rhea is in its tree, once').toBe(
        2,
      );
      useStyle('rhea');
      const fragments = await load();
      expect(run(fragments, { only: 'input' }).outcome).toBe('PASS');
      const broken = run(fragments, {
        only: 'input',
        read: (path) =>
          path === file ? text.replace('bg-input/30', 'bg-input/50') : readFileSync(path, 'utf8'),
      });
      expect(broken.outcome).toBe('FAIL');
      expect(
        broken.found.map((finding) => `${finding.text} on ${finding.on.split(' over ')[0]}`),
      ).toContain('placeholder:text-muted-foreground on bg-input/50');
    },
    scaled(60_000),
  );
});
