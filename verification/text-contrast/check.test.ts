// A background on a part's `::before` or `::after`: a hairline beside the text is accepted, an
// opaque surface inside the part is measured under the text, and anything else stops the check.
// Each case runs the whole check on a copy of table/table.ts with the classes on TableCaption.
import { UI_DIR } from '../ui-dir';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { beforeAll, describe, expect, it } from 'vitest';

import { load, run } from './check';
import { CALENDAR_DAY, CHART_INDICATOR, captionReads, type Fragment } from './model';

const TABLE = join(
  dirname(fileURLToPath(import.meta.url)),
  '../..',
  UI_DIR,
  'table/table.ts',
);
const WHERE = 'table/table.ts TableCaption';

let fragments: Fragment[];
beforeAll(async () => {
  fragments = await load();
}, 60_000);

/**
 * The check on the table, with `classes` in place of the caption's text color. `model` stands in
 * for the table's fragment.
 */
function caption(classes?: string, model: (table: Fragment) => Fragment = (table) => table) {
  const all = fragments.map((f) => (f.name === 'table' ? model(f) : f));
  const source = readFileSync(TABLE, 'utf8');
  if (classes === undefined) return run(all, { only: 'table' });
  const { find, replace } = captionReads('', classes, 'READ');
  expect(source.split(find).length - 1).toBe(1);
  const text = source.replace(find, () => replace);
  return run(all, { only: 'table', read: (p) => (p === TABLE ? text : readFileSync(p, 'utf8')) });
}
/** The table's fragment with the caption under `noText` and out of `roots`. */
const captionHoldsNoText = (table: Fragment): Fragment => ({
  ...table,
  roots: table.roots.map((root) => ({
    ...root,
    children: root.children?.filter((child) => child.cls !== 'TableCaption'),
  })),
  noText: [{ file: 'table/table.ts', cls: 'TableCaption', member: 'classes', why: 'a swatch' }],
});
const ons = (result: ReturnType<typeof run>, text: string) =>
  result.pairs.filter((p) => p.where === WHERE && p.text === text).map((p) => p.on);

describe('a background from a variable the theme does not define', () => {
  it('passes the swatch of a chart tooltip on a part listed under noText, and measures nothing', () => {
    const result = caption(CHART_INDICATOR, captionHoldsNoText);
    expect(result.problems).toEqual([]);
    expect(result.outcome).toBe('PASS');
    expect(result.pairs.filter((p) => p.where === WHERE)).toEqual([]);
  });

  it('stops for the same class on a part that holds text, and names the variable', () => {
    const result = caption(`text-muted-foreground ${CHART_INDICATOR}`);
    expect(result.outcome).toBe('OUT OF STEP');
    expect(result.problems).toEqual([
      expect.stringMatching(
        /^table\/table\.ts TableCaption\.classes: bg-\(--color-bg\) takes its color from var\(--color-bg\), which the theme does not define.* noText .* a color the theme defines\.$/,
      ),
    ]);
    expect(result.pairs.filter((p) => p.where === WHERE)).toEqual([]);
  });

  it('reads a variable the theme defines as that token', () => {
    const result = caption('text-muted-foreground bg-(--muted)');
    expect(result.problems).toEqual([]);
    expect(ons(result, 'text-muted-foreground')).toContain('bg-(--muted) over page');
  });

  it('stops for a text color from such a variable', () => {
    const result = caption('text-(--color-fg)');
    expect(result.outcome).toBe('OUT OF STEP');
    expect(result.problems.join('\n')).toContain('cannot tell whether text-(--color-fg) sets a color');
  });
});

describe('a background on a pseudo-element', () => {
  it('measures the day of a calendar on the strip its ::after draws at each end of a range', () => {
    const result = caption(`text-foreground ${CALENDAR_DAY}`);
    expect(result.problems).toEqual([]);
    expect(result.outcome).toBe(caption().outcome);
    const on = ons(result, 'text-foreground');
    for (const end of ['start', 'end'])
      expect(on).toContain(
        `data-range-${end}:after:bg-muted over data-range-${end}:bg-muted over page`,
      );
    // The strip paints only while its own state holds.
    expect(on).not.toContain('data-range-start:after:bg-muted over page');
  });

  it('measures the text on a surface in a color the part does not have', () => {
    const result = caption('relative text-foreground after:absolute after:inset-0 after:bg-muted');
    expect(result.problems).toEqual([]);
    expect(result.found).toEqual([]);
    expect(ons(result, 'text-foreground')).toEqual(
      expect.arrayContaining(['page', 'after:bg-muted over page', 'after:bg-muted over card']),
    );
  });

  it('reports a surface too close to the text as a finding', () => {
    const result = caption(
      'relative text-muted-foreground after:absolute after:inset-0 after:bg-muted-foreground',
    );
    expect(result.outcome).toBe('FAIL');
    expect(result.found.map((f) => `${f.where} | ${f.text} | ${f.on}`)).toContain(
      `${WHERE} | text-muted-foreground | after:bg-muted-foreground over page`,
    );
  });

  it.each([
    ['is not opaque', 'relative after:absolute after:inset-0 after:bg-muted/50', 'after:bg-muted/50 is not opaque'],
    ['has an opacity', 'relative after:absolute after:inset-0 after:bg-muted after:opacity-50', 'after:opacity-50 may'],
    ['has a negative inset', 'relative after:absolute after:-inset-2 after:bg-muted', 'after:-inset-2 may'],
    ['is not absolute', 'relative after:inset-0 after:bg-muted', 'it has no after:absolute'],
    ['is in a part that is not positioned', 'after:absolute after:inset-0 after:bg-muted', 'the part is not positioned'],
    ['has a variant after after:', 'relative after:absolute after:inset-0 after:hover:bg-muted', 'after:hover:bg-muted'],
  ])('stops for a surface that %s, and measures nothing on it', (_, classes, why) => {
    const result = caption(`text-muted-foreground ${classes}`);
    expect(result.outcome).toBe('OUT OF STEP');
    expect(result.problems.join('\n')).toContain(why);
    expect(result.pairs.filter((p) => p.on.includes('after:'))).toEqual([]);
  });

  it('accepts a hairline beside the text and does not measure the text on it', () => {
    const result = caption('flex text-muted-foreground before:h-px before:flex-1 before:bg-border');
    expect(result.problems).toEqual([]);
    expect(result.lines).toEqual([`${WHERE}: before:bg-border`]);
    expect(result.pairs.filter((p) => p.on.includes('before:'))).toEqual([]);
  });
});

describe('the host of a part', () => {
  const SLOT = "'data-slot': 'table-caption'";
  /** The check on the table, with `host` in place of the caption's `data-slot`. */
  const captionHost = (host: string) => {
    const source = readFileSync(TABLE, 'utf8');
    expect(source.split(SLOT).length - 1).toBe(1);
    const text = source.replace(SLOT, () => host);
    return run(fragments, { only: 'table', read: (p) => (p === TABLE ? text : readFileSync(p, 'utf8')) });
  };

  it('reads a data-slot that starts like a color class as a name', () => {
    expect(captionHost("'data-slot': 'text-caption'").problems).toEqual([]);
  });

  it('reads a class on the host', () => {
    expect(captionHost(`${SLOT}, class: 'text-caption'`).problems.join('\n')).toContain(
      'cannot tell whether text-caption sets a color',
    );
  });
});
