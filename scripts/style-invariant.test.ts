// The invariant of the move to `cn-*` names: the tree of the nova style gives every part of every
// component the class tokens the part wrote before the move. style-invariant.fixture.json holds
// those tokens, read from `main` at the commit its `source` names, part by part and cva value by
// cva value. The test reads the generated tree the same way and compares.
//
// What may differ, and why it changes nothing:
//   - The order of two tokens, unless tailwind-merge would drop one of them in one order at
//     least. `cn()` and `override()` keep every other pair whatever its order, and the browser
//     reads a class list as a set. A pair tailwind-merge would touch must keep its order.
//   - The lines of EXPLAINED, each with its reason. Each must leave what `cn()` returns for the
//     part as it was, but for the tokens its entry in BESIDE names, which the reason accounts for.
//
// The fixture holds the folders that port a shadcn name, and only those are compared: the keys of
// projects/registry/shadcn-map.json, each as the folder `folderFor` of scripts/verify.ts gives it.
// A folder outside the map was never written in another form, so it has no reading to keep. It is
// not compared, and it needs no `--port`.
import { readFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

import { twMerge } from 'tailwind-merge';

import { FIXTURE_PATH, compareBags, differences, readBags, type Bags, type Fixture } from './style-invariant';
import { treeUiDir } from './styles';
import { folderFor, readLocals, readMap } from './verify';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');

/**
 * The folders that port a shadcn name. A name with no folder yet stands for itself, so a folder
 * of the fixture that is gone from the tree is still reported.
 */
function shadcnFolders(root: string = ROOT): Set<string> {
  const locals = readLocals(root);
  return new Set(Object.keys(readMap(root).components).map((name) => folderFor(name, locals) ?? name));
}

/** `bags` without the folders outside `folders`. */
const only = (bags: Bags, folders: ReadonlySet<string>): Bags => Object.fromEntries(Object.entries(bags).filter(([folder]) => folders.has(folder)));

/** A difference the comparison reports, to why the part draws as before. */
const EXPLAINED: Readonly<Record<string, string>> = {
  'combobox ComboboxInput: gained bg-transparent':
    'The input writes `cn-input` and `cn-input-group-input` in two arguments of one cn() call, as shadcn writes them on one element, and both rules have `bg-transparent`. The part wrote it once before. cn() keeps one of two equal tokens.',
  'dropdown-menu MenuSubContent: gained motion-presence motion-fade motion-zoom motion-slide ring-foreground/10 bg-popover text-popover-foreground rounded-lg p-1 ring-1 cn-menu-target cn-menu-translucent':
    'The sub content writes `cn-dropdown-menu-content`, in the const it shares with the content, and `cn-dropdown-menu-sub-content` in one cn() call, as shadcn renders its sub content through its content. The two rules share these ten tokens, which the part wrote once before. cn() keeps one of two equal tokens.',
  'field FieldLabel: gained gap-2 leading-none group-data-disabled/field:opacity-50 flex':
    'shadcn renders FieldLabel through its Label, so the `<label>` carries `cn-label` and `cn-field-label`. The part writes both in one cn() call, Label first, as shadcn merges them. It wrote `text-sm`, `font-medium` and `peer-disabled:opacity-50` of the nova rule of `cn-label` itself before, which no other style has in that rule. The two rules share `gap-2` and `group-data-disabled/field:opacity-50`, both strings write `flex` as label.tsx and field.tsx do, and the `leading-snug` of `cn-field-label` comes later than `leading-none` and wins.',
  ...Object.fromEntries(
    [
      'menubar MenubarContent: gained motion-presence motion-fade motion-zoom motion-slide ring-foreground/10 bg-popover text-popover-foreground min-w-32 rounded-lg p-1 shadow-md ring-1 cn-menu-target cn-menu-translucent',
      "menubar MenubarItem: gained focus:bg-accent focus:text-accent-foreground data-[variant=destructive]:text-destructive data-[variant=destructive]:focus:bg-destructive/10 dark:data-[variant=destructive]:focus:bg-destructive/20 data-[variant=destructive]:focus:text-[color:color-mix(in_oklab,var(--destructive),var(--foreground)_20%)] data-[variant=destructive]:*:[svg]:text-destructive not-data-[variant=destructive]:focus:**:text-accent-foreground gap-1.5 rounded-md px-1.5 py-1 text-sm data-inset:ps-7 [&_svg:not([class*='size-'])]:size-4 data-disabled:opacity-50",
      'menubar MenubarLabel: gained px-1.5 py-1 text-xs font-medium data-inset:ps-7',
      'menubar MenubarSeparator: gained bg-border -mx-1 my-1 h-px',
      'menubar MenubarShortcut: gained text-muted-foreground ms-auto text-xs tracking-widest group-data-[variant=destructive]/dropdown-menu-item:group-focus/dropdown-menu-item:text-popover-foreground group-data-[variant=destructive]/menubar-item:group-focus/menubar-item:text-popover-foreground',
      "menubar MenubarSubTrigger: gained focus:bg-accent focus:text-accent-foreground gap-1.5 rounded-md px-1.5 py-1 text-sm data-inset:ps-7 [&_svg:not([class*='size-'])]:size-4 data-open:bg-accent data-open:text-accent-foreground",
      'menubar MenubarSubContent: gained motion-presence x2 motion-fade x2 motion-zoom x2 motion-slide x2 ring-foreground/10 x2 bg-popover x2 text-popover-foreground x2 min-w-32 rounded-lg x2 p-1 x2 shadow-md ring-1 x2 cn-menu-target cn-menu-translucent min-w-[96px] shadow-lg',
    ].map((line) => [
      line,
      'shadcn renders the menubar part through its dropdown-menu part, so the element carries the `cn-*` name of both, the dropdown-menu one first. The part writes both names in one cn() call, as shadcn merges them. In nova the two rules share these tokens, or the menubar rule has another value for the same property, which comes later and wins. The part wrote the tokens that are left once before. cn() keeps one of two equal tokens and the later of two that set one property.',
    ]),
  ),
};

/**
 * Tokens an explained part has beside the ones it had, after `cn()`. Each is one that neither
 * tailwind-merge nor the reason above drops, with why it draws nothing new.
 */
const MENU_HOOKS = {
  'cn-menu-target':
    "A hook of the menu color, which shadcn writes on the popup of every menu and the tree keeps as a class: scripts/style-transform.ts. No rule names it unless the theme has an inverted menu, so the part draws as it did.",
  'cn-menu-translucent': 'The other hook of the menu color. No rule names it unless the theme has a translucent menu, so the part draws as it did.',
};

const BESIDE: Readonly<Record<string, Readonly<Record<string, string>>>> = {
  'dropdown-menu MenuSubContent': MENU_HOOKS,
  'menubar MenubarContent': MENU_HOOKS,
  'menubar MenubarSubContent': MENU_HOOKS,
  'menubar MenubarShortcut': Object.fromEntries(
    ['dropdown-menu-item', 'menubar-item'].map((item) => [
      `group-data-[variant=destructive]/${item}:group-focus/${item}:text-popover-foreground`,
      "A look patch of style-patches.json. With the bold menu accent shadcn's `text-accent-foreground` is 1.07:1 on the tint of a highlighted destructive item, so the shortcut takes the text of the menu there.",
    ]),
  ),
  'menubar MenubarItem': {
    'data-[variant=destructive]:*:[svg]:text-destructive':
      'The rule of `cn-dropdown-menu-item` colors the icon of a destructive item, and the rule of `cn-menubar-item` does the same with `!`. tailwind-merge keeps both, and the important one wins in the browser, as it did alone.',
  },
};

describe('the nova tree and the components before the cn-* names', () => {
  const fixture = JSON.parse(readFileSync(join(ROOT, FIXTURE_PATH), 'utf8')) as Fixture;
  const folders = shadcnFolders();
  const whole = readBags(treeUiDir('nova'));
  const tree = only(whole, folders);
  const found = compareBags(fixture.components, tree);

  it('gives every part and every cva value the tokens it had', () => {
    expect(found.filter((line) => !(line in EXPLAINED))).toEqual([]);
  });

  it('explains only differences that are there', () => {
    expect(Object.keys(EXPLAINED).filter((line) => !found.includes(line))).toEqual([]);
  });

  it('explains only a difference that leaves what cn() returns as it was', () => {
    const merged = (tokens: readonly string[]) => new Set(twMerge(tokens.join(' ')).split(' '));
    const moved: string[] = [];
    for (const line of Object.keys(EXPLAINED)) {
      const [folder, unit, segment = ''] = line.slice(0, line.indexOf(':')).split(' ') as [string, string, string?];
      const [was, is] = [merged(fixture.components[folder]![unit]![segment]!), merged(tree[folder]![unit]![segment]!)];
      const beside = Object.keys(BESIDE[`${folder} ${unit}`] ?? {});
      const lost = [...was].filter((token) => !is.has(token));
      const gained = [...is].filter((token) => !was.has(token) && !beside.includes(token));
      const unused = beside.filter((token) => !is.has(token) || was.has(token));
      if (lost.length + gained.length + unused.length) moved.push(`${folder} ${unit}: lost ${lost.join(' ') || 'nothing'}, gained ${gained.join(' ') || 'nothing'}, BESIDE names ${unused.join(' ') || 'nothing'} for nothing`);
    }
    expect(moved).toEqual([]);
  });

  it('reads as many components and parts as the fixture holds', () => {
    const units = Object.values(fixture.components).flatMap((component) => Object.keys(component));
    expect(Object.keys(fixture.components)).toHaveLength(62);
    expect(units.length).toBeGreaterThanOrEqual(395);
  });

  it("holds and compares the folders of shadcn's map, and no other", () => {
    expect(Object.keys(fixture.components).sort()).toEqual([...folders].sort());
    expect(Object.keys(tree).sort()).toEqual([...folders].sort());
  });

  it("leaves a folder outside shadcn's map out, so a new component needs no --port", () => {
    const outside = 'a-folder-outside-the-map';
    expect(folders.has(outside)).toBe(false);
    const grown: Bags = { ...whole, [outside]: { Part: { '': ['flex', 'gap-2'] } } };
    expect(compareBags(fixture.components, grown)).toContain(`${outside}: is new`);
    expect(compareBags(fixture.components, only(grown, folders))).toEqual(found);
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
