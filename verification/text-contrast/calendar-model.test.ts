// Pins the `['hover', <selected state>]` rows of `impossible` in model/calendar.ts. A selected day
// under the pointer exists, so the rows stand on one fact about the cascade: in that state one
// variant pair wins both the text and the background of the day's button, and that pair also
// holds in a state the check measures. Every expectation is read off the CSS Tailwind compiles
// for the classes in the source, so dropping or changing a class of the day's button fails here.
//   pnpm exec vitest run --config vitest.packages.config.ts verification/text-contrast/calendar-model.test.ts
import { UI_DIR } from '../ui-dir';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { beforeAll, describe, expect, it } from 'vitest';

import { loadCascade, type Cascade } from './cascade';
import { colorClasses, type ColorClass } from './source';
import { impossible } from './model/calendar';

const ROOT = resolve(import.meta.dirname, '../..');
const UI = resolve(ROOT, UI_DIR);

const one = (source: string, pattern: RegExp, what: string): string => {
  const found = pattern.exec(source)?.[1];
  if (!found) throw new Error(`cannot find ${what} in the source. Update the pattern in calendar-model.test.ts.`);
  return found;
};

// The classes of the day's button: the base and the ghost variant of the button, then its own.
const button = readFileSync(resolve(UI, 'button/button.ts'), 'utf8');
const calendar = readFileSync(resolve(UI, 'calendar/calendar.ts'), 'utf8');
const CLASSES = [
  one(button, /buttonVariants = cva\(\s*"([^"]+)"/, 'the base classes of buttonVariants'),
  one(button, /\bghost:\s*'([^']+)'/, 'the ghost variant of buttonVariants'),
  one(calendar, /buttonVariants\(\{ variant: 'ghost', size: 'icon' \}\),\s*'([^']+)'/, 'the classes of the button of CalendarDay'),
].join(' ');
const COLORS = colorClasses(CLASSES);

const SELECTED = ['data-[selected-single=true]', 'data-[range-start=true]', 'data-[range-end=true]'] as const;
const MODES = ['light', 'dark'] as const;
const cases = SELECTED.flatMap((state) => MODES.map((mode) => ({ state, mode })));

let cascade: Cascade;
beforeAll(async () => {
  cascade = await loadCascade(ROOT);
});

/** The class that wins `property` where every variant in `holding` holds and no other does. */
const winner = (property: ColorClass['property'], holding: readonly string[]): ColorClass => {
  const reaching = COLORS.filter((cls) => cls.property === property && cls.variants.every((variant) => holding.includes(variant)));
  const raw = cascade.winner(
    reaching.map((cls) => cls.raw),
    property,
  );
  return reaching.find((cls) => cls.raw === raw)!;
};
const pairOf = (cls: ColorClass) => [...cls.variants].sort().join(':');

describe('a selected calendar day under the pointer', () => {
  it('has an impossible row for each selected state under hover', () => {
    for (const state of SELECTED) expect(impossible).toContainEqual(['hover', state]);
  });

  it.each(cases)('$mode, $state: one variant pair wins the text and the background', ({ state, mode }) => {
    const holding = ['hover', state, ...(mode === 'dark' ? ['dark'] : [])];
    const text = winner('text', holding);
    const background = winner('bg', holding);
    expect(pairOf(text), `${text.raw} wins the text and ${background.raw} wins the background`).toBe(pairOf(background));
    // The pair is a real state of its own, not the bare button.
    expect(text.variants.length).toBeGreaterThan(0);
  });

  it.each(cases)('$mode, $state: the winning pair holds in a state the check measures', ({ state, mode }) => {
    const holding = ['hover', state, ...(mode === 'dark' ? ['dark'] : [])];
    const variants = winner('text', holding).variants;
    // The check skips a state only when it holds every variant of an `impossible` row.
    const skipped = impossible.filter((row) => row.every((variant) => variants.includes(variant)));
    expect(skipped, `${variants.join(':')} is itself a state the model calls impossible`).toEqual([]);
  });
});
