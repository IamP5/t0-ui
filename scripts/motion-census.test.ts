// Holds verification/motion/census.json to what scripts/motion-census.ts writes, and the trees of
// the eight styles to one rule: no element has a transition utility beside a utility that writes
// its own transition. The conventions hold the source to that rule, class list by class list. Here
// it is the tree, where the rule of a `cn-*` name and the cva functions a part calls have joined
// the class list, in every folder under src/ui and in every style.
import { existsSync, readFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { beforeAll, describe, expect, it } from 'vitest';

import { scaled } from '../projects/registry/testing/timeouts';
import { CENSUS_PATH, KINDS, beside, besideIn, buildCensus, kindOf, readAll, render, rowsOf, shadcnFolders, type Readings } from './motion-census';
import { STYLES } from './styles';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');

/**
 * The cases there were when the census was made, with the styles each is in. The list may only
 * shrink: fix a new case in the part, and take a line out when its case is gone.
 */
const KNOWN: Readonly<Record<string, 'all' | readonly string[]>> = {
  'message-scroller MessageScrollerButton: transition-[translate,scale,opacity] (the source) beside motion-press (button buttonVariants base, the source)': 'all',
};

let readings: Readings;
beforeAll(() => {
  readings = readAll();
}, scaled(30_000));

/** The readings with `token` written in one more place of a part, in the tree of every style and in the source. */
function written(folder: string, part: string, token: string, place: string, segment = ''): Readings {
  const add = (units: Readings['source']): Readings['source'] => {
    const unit = units[folder]![part]!;
    const places = new Map([...unit.places, [token, new Set([...(unit.places.get(token) ?? []), place])] as const]);
    return { ...units, [folder]: { ...units[folder], [part]: { ...unit, segments: { ...unit.segments, [segment]: [...unit.segments[segment]!, token] }, places } } };
  };
  return { ...readings, source: add(readings.source), trees: Object.fromEntries(STYLES.map((style) => [style, add(readings.trees[style])])) as unknown as Readings['trees'] };
}
/** The cases of the nova tree that `changed` has and the trees do not. */
const gained = (changed: Readings) => {
  const before = besideIn('nova', readings);
  return besideIn('nova', changed).filter((line) => !before.includes(line));
};

describe('the census of motion', () => {
  it('is current', () => {
    const path = join(ROOT, CENSUS_PATH);
    expect(existsSync(path) && readFileSync(path, 'utf8') === render(buildCensus(readings)), `${CENSUS_PATH} is not what scripts/motion-census.ts writes. Run pnpm exec tsx scripts/motion-census.ts.`).toBe(true);
  });

  it("holds the 62 folders of shadcn's map, and a row only for a token it describes", () => {
    const census = buildCensus(readings);
    expect(Object.keys(census.components)).toEqual(shadcnFolders());
    expect(Object.keys(census.components)).toHaveLength(62);
    const rows = Object.values(census.components).flatMap((parts) => Object.values(parts).flat());
    expect(rows.length).toBeGreaterThan(200);
    expect(rows.filter((row) => kindOf(row.token) !== row.kind || !(row.kind in KINDS))).toEqual([]);
  });

  it('says whether a token comes from the source or from a rule, and in which styles', () => {
    expect(rowsOf('button', readings)['buttonVariants base']).toEqual([
      { token: 'motion-press', kind: 'driver', from: 'source', styles: 'all' },
      { token: 'data-pending:**:data-[show=idle]:motion-swap-out', kind: 'motion', from: 'source', styles: 'all' },
      { token: 'not-data-pending:**:data-[show=pending]:motion-swap-out', kind: 'motion', from: 'source', styles: 'all' },
    ]);
    expect(rowsOf('input', readings)['Input']).toContainEqual({ token: 'transition-colors', kind: 'transition', from: 'rule', names: ['cn-input'], styles: ['nova', 'maia', 'lyra', 'mira'] });
    expect(rowsOf('dialog', readings)['DialogContent']).toContainEqual({ token: 'motion-presence', kind: 'driver', from: 'rule', names: ['cn-dialog-content'], styles: 'all' });
  });

  it('tells the element of a part from the elements of its template', () => {
    // The thumb of a switch is in its template, and the track is the part.
    const rows = rowsOf('switch', readings)['Switch']!;
    expect(rows.find((row) => row.token === 'transition-[translate,padding,margin]')).toMatchObject({ inside: true });
    expect(rows.find((row) => row.token === 'transition-colors')?.inside).toBeUndefined();
    const { carries, inside } = buildCensus(readings);
    expect(carries['dialog DialogTrigger']).toEqual(['button ButtonStyle', 'button buttonVariants']);
    expect(carries['dialog DialogContent']).toBeUndefined();
    expect(inside['dialog DialogContent']).toEqual({ closeClasses: ['button buttonVariants'] });
  });
});

describe('a transition beside a utility that writes its own', () => {
  it('is in no tree of any style, but for the cases of KNOWN', () => {
    const found = Object.fromEntries(beside(readings).map(({ line, styles }) => [line, styles]));
    // A line that is found and not in KNOWN is new: remove the transition, or the motion utility.
    // A line of KNOWN that is not found is fixed: take it out of KNOWN.
    expect(found).toEqual(KNOWN);
  });

  it('is found on the element of a part, whichever of the two a rule brings', () => {
    expect(gained(written('dialog', 'DialogContent', 'transition-colors', 'DialogContent.classes'))).toEqual([
      'dialog DialogContent: transition-colors (the source) beside motion-presence (the rule of cn-dialog-content)',
    ]);
    expect(gained(written('input', 'Input', 'motion-morph', 'Input.classes'))).toEqual(['input Input: transition-colors (the rule of cn-input) beside motion-morph (the source)']);
    expect(gained(written('input', 'Input', 'motion-fold', 'Input.classes'))).toEqual(['input Input: transition-colors (the rule of cn-input) beside motion-fold (the source)']);
  });

  it('is found beside what a cva function or a hosted part brings, and told once', () => {
    expect(gained(written('pagination', 'PaginationLink', 'data-open:transition-none', 'PaginationLink.classes'))).toEqual([
      'pagination PaginationLink: data-open:transition-none (the source) beside motion-press (button buttonVariants base, the source)',
    ]);
    // In the base of the variants it is one case, and not one of every part that calls them.
    expect(gained(written('button', 'buttonVariants', 'transition-colors', 'buttonVariants', 'base'))).toEqual([
      'button buttonVariants: transition-colors (base, the source) beside motion-press (base, the source)',
    ]);
  });

  it('is found between two cva functions on one element', () => {
    expect(gained(written('input-group', 'inputGroupButtonVariants', 'transition-colors', 'inputGroupButtonVariants', 'base'))).toEqual(
      ['combobox ComboboxInputGroup [triggerClasses]', 'combobox ComboboxInputGroup [clearClasses]', 'date-picker DatePickerTrigger', 'date-picker DatePickerClear', 'input-group InputGroupButton', 'number-field NumberInputDecrement', 'number-field NumberInputIncrement', 'password-field PasswordInputToggle'].map(
        (at) => `${at}: transition-colors (input-group inputGroupButtonVariants base, the source) beside motion-press (button buttonVariants base, the source)`,
      ),
    );
  });

  it('is not found between two elements of one part', () => {
    // The thumb of the switch, in its template, has transition-transform. The track has transition-colors.
    const track = gained(written('switch', 'Switch', 'motion-press', 'Switch.classes'));
    expect(track).toHaveLength(1);
    expect(track[0]).toMatch(/^switch Switch: transition-colors /);
    // The close button of the content carries motion-press, and the content motion-presence.
    expect(gained(written('dialog', 'DialogContent', 'transition-colors', 'DialogContent.closeClasses'))).toEqual([
      'dialog DialogContent [closeClasses]: transition-colors (the source) beside motion-press (button buttonVariants base, the source)',
    ]);
  });
});

describe('kindOf', () => {
  it.each([
    ['motion-presence', 'driver'],
    ['data-open:motion-press!', 'driver'],
    ['motion-morph', 'driver'],
    ['motion-roll', 'list owner'],
    ...['motion-reveal', 'motion-collapse', 'motion-indicator'].map((token) => [token, 'list owner'] as const),
    ['motion-fade', 'motion'],
    ['data-[side=left]:motion-slide-from-left', 'motion'],
    ['transition', 'transition'],
    ['data-swiping:transition-none', 'transition'],
    ['[transition:transform_500ms]', 'transition'],
    ['duration-motion-effects', 'timing'],
    ['ease-motion-spatial', 'timing'],
    ['animate-spin', 'animation'],
    ['shimmer', 'animation'],
    ['[--motion-slide-distance:2.5rem]', 'variable'],
    ['data-starting-style:opacity-0', 'state'],
    ['data-starting-style:motion-fade', 'motion'],
    ['opacity-0', undefined],
    ['cn-motion', undefined],
  ])('reads %s as %s', (token, kind) => {
    expect(kindOf(token)).toBe(kind);
  });
});
