// The invariant of the move to `cn-*` names: the tree of the nova style gives every part of every
// component the class tokens the part wrote before the move. style-invariant.fixture.json holds
// those tokens, read from `main` at the commit its `source` names, part by part and cva value by
// cva value. The test reads the generated tree the same way and compares.
//
// What may differ, and why it changes nothing:
//   - The order of two tokens, unless tailwind-merge would drop one of them in one order at
//     least. `cn()` and `override()` keep every other pair whatever its order, and the browser
//     reads a class list as a set. A pair tailwind-merge would touch must keep its order.
//   - The lines of EXPLAINED, each with its reason.
import { readFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

import { FIXTURE_PATH, compareBags, differences, readBags, type Fixture } from './style-invariant';
import { treeUiDir } from './styles';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');

/** A difference the comparison reports, to why the part draws as before. */
const EXPLAINED: Readonly<Record<string, string>> = {
  'combobox ComboboxInput: gained bg-transparent':
    'The input writes `cn-input` and `cn-input-group-input` in two arguments of one cn() call, as shadcn writes them on one element, and both rules have `bg-transparent`. The part wrote it once before. cn() keeps one of two equal tokens.',
  'dropdown-menu MenuSubContent: gained motion-presence motion-fade motion-zoom motion-slide ring-foreground/10 bg-popover text-popover-foreground rounded-lg p-1 ring-1':
    'The sub content writes `cn-dropdown-menu-content`, in the const it shares with the content, and `cn-dropdown-menu-sub-content` in one cn() call, as shadcn renders its sub content through its content. The two rules share these ten tokens, which the part wrote once before. cn() keeps one of two equal tokens.',
};

describe('the nova tree and the components before the cn-* names', () => {
  const fixture = JSON.parse(readFileSync(join(ROOT, FIXTURE_PATH), 'utf8')) as Fixture;
  const found = compareBags(fixture.components, readBags(treeUiDir('nova')));

  it('gives every part and every cva value the tokens it had', () => {
    expect(found.filter((line) => !(line in EXPLAINED))).toEqual([]);
  });

  it('explains only differences that are there', () => {
    expect(Object.keys(EXPLAINED).filter((line) => !found.includes(line))).toEqual([]);
  });

  it('reads as many components and parts as the fixture holds', () => {
    const units = Object.values(fixture.components).flatMap((component) => Object.keys(component));
    expect(Object.keys(fixture.components)).toHaveLength(62);
    expect(units.length).toBeGreaterThanOrEqual(395);
  });
});

describe('differences', () => {
  it('lets two tokens change places when tailwind-merge keeps both in either order', () => {
    expect(differences(['flex', 'gap-2', 'hover:bg-muted'], ['hover:bg-muted', 'flex', 'gap-2'])).toEqual([]);
  });

  it('names a token that is gone and a token that is new', () => {
    expect(differences(['flex', 'gap-2'], ['flex', 'gap-4'])).toEqual(['lost gap-2', 'gained gap-4']);
  });

  it('counts a token that is written twice', () => {
    expect(differences(['flex', 'flex'], ['flex'])).toEqual(['lost flex']);
  });

  it('holds two tokens to their order when the later one wins in cn()', () => {
    expect(differences(['p-2', 'p-4', 'flex'], ['flex', 'p-4', 'p-2'])).toEqual(['p-2 and p-4 changed places, and cn() lets the later one win']);
    // A line height before a font size is dropped, and after it is kept.
    expect(differences(['text-sm', 'leading-snug'], ['leading-snug', 'text-sm'])).toHaveLength(1);
  });
});
