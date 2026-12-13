// The class a consumer passes to a registry part wins wherever a merge call can make it win, and a
// part's own classes resolve as shadcn's built class list does. These tests run
// scripts/class-override.ts on this repo, and plant each kind of break to show that it is caught.
// They live here because `pnpm test:packages` runs packages/** and scripts/** only.
import { readdirSync, readFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { beforeAll, describe, expect, it } from 'vitest';

import { override } from '../projects/registry/src/lib/utils';
import { variantsOf } from '../verification/class-fidelity/house';
import { ACCEPTED, OVER_REACT } from '../verification/class-override/accepted';
import { line, matchesHost, selectorOf, settle, specificity, type Conflict } from '../verification/class-override/find';
import { builtLists, orderLine, review } from '../verification/class-override/order';
import { extract, type Read } from '../verification/class-tokens/extract';
import { docsSheet, type Sheet } from '../verification/class-tokens/stylesheet';
import { CONSUMERS, disk, originOracle, KINDS, MERGE, search, searchOrder, settled } from './class-override';
import { rewrite } from './codemod-override';
import type { ShadcnPart } from './gen-shadcn-classes';
import { UI_DIR } from '../verification/ui-dir';
import { STYLES, treeUiDir } from './styles';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
// The components as an app gets them, with each `cn-*` name written out: a conflict is between utilities.
const UI = UI_DIR;
const USAGE = 'projects/registry/src/blocks/preview/cards/usage-card.ts';

let sheet: Sheet;
let origin: ReturnType<typeof originOracle>;
beforeAll(async () => {
  sheet = await docsSheet(ROOT);
  origin = originOracle();
}, 60_000);

/** The repo with one file changed. */
const planted = (path: string, change: (text: string) => string): Read => {
  const before = disk(path)!;
  const after = change(before);
  expect(after, `the planted break changes ${path}`).not.toBe(before);
  return (file) => (file === path ? after : disk(file));
};
const open = (read: Read = disk): Conflict[] => settle(search(sheet, read, MERGE, origin).conflicts, ACCEPTED).open;
const kinds = (conflicts: readonly Conflict[], file: string, token: string) =>
  conflicts.filter((conflict) => conflict.file === file && conflict.token === token).flatMap((conflict) => conflict.beaten.map((entry) => `${entry.kind} ${entry.token}`));

describe('the repo', () => {
  // A conflict is between utilities, and each style writes its own for a `cn-*` name.
  it.each([...STYLES])('has no class of a consumer that loses to a class of the part as %s writes it, and drops a token React keeps only where its state does not occur', (style) => {
    const { found, open, stale, react } = settled(style, sheet);
    expect(open.map(line)).toEqual([]);
    expect(stale, 'each row of accepted.ts accepts a conflict that is there').toEqual([]);
    expect(react.open.map(line)).toEqual([]);
    expect(react.stale, 'each row of OVER_REACT accepts a difference that is there').toEqual([]);
    expect(found.uses).toBeGreaterThan(500);
    expect(found.compared).toBeGreaterThan(1000);
    // The oracle of the style says where a token is from. Without it every hit would be a conflict.
    expect(found.asReact.length + found.overRule.length).toBeGreaterThan(50);
  }, 120_000);

  it('has no part whose own classes resolve to another token than shadcn`s built class list', () => {
    expect(searchOrder().map(orderLine)).toEqual([]);
  }, 120_000);

  it('merges the class of a consumer with override() in every part but the chart', () => {
    const left: string[] = [];
    for (const folder of readdirSync(join(ROOT, UI), { withFileTypes: true })) {
      if (!folder.isDirectory() || folder.name === 'chart') continue;
      for (const file of readdirSync(join(ROOT, UI, folder.name))) {
        if (!file.endsWith('.ts') || /\.(spec|test|d)\.ts$/.test(file)) continue;
        const path = `${UI}/${folder.name}/${file}`;
        const result = rewrite(path, readFileSync(join(ROOT, path), 'utf8'));
        if (result.calls > 0 || result.left.length > 0) left.push(path);
      }
    }
    expect(left, 'run `pnpm exec tsx scripts/codemod-override.ts`').toEqual([]);
  });
});

describe('a planted break', () => {
  it('a part that merges with cn(): the variant of its own class beats the consumer`s', () => {
    const read = planted(`${UI}/item/item.ts`, (text) => text.replace(/override\(\s*('[^']*group\/item-group[^']*'),/, 'cn($1,'));
    expect(kinds(open(read), USAGE, 'gap-0')).toEqual(['nested has-data-[size=sm]:gap-2.5', 'nested has-data-[size=xs]:gap-2']);
  }, 120_000);

  it('a part that merges with cn(): a font size of the consumer drops the line height of the part', () => {
    const read = planted(`${UI}/card/card.ts`, (text) => text.replace(/override\(\s*('text-base leading-snug[^']*font-heading'),/, 'cn($1,'));
    expect(kinds(open(read), 'projects/registry/src/blocks/preview-02/cards/claimable-balance.ts', 'text-5xl')).toEqual(['dropped leading-snug', 'nested group-data-[size=sm]/card:text-sm']);
  }, 120_000);

  it('a consumer`s class for one state against a class that only t0 writes for another', () => {
    const DEMO = 'projects/docs/src/app/examples/field-demo.ts';
    const read = planted(DEMO, (text) => text.replace('<label t0FieldLabel class="font-normal">', '<label t0FieldLabel class="font-normal hover:text-primary">'));
    expect(kinds(open(read), DEMO, 'hover:text-primary')).toEqual(['crossed group-data-invalid/field:has-data-checked:text-[color:color-mix(in_oklab,var(--destructive),var(--foreground)_20%)]']);
  }, 120_000);

  // shadcn's build writes the rule's token into the class list, so its own render loses in the same way and t0 draws what it draws.
  it('a class of a rule of shadcn`s that no merge call can drop is no conflict', () => {
    const SIDEBAR = 'projects/docs/src/app/examples/sidebar-demo.ts';
    const crossed = search(sheet, planted(USAGE, (text) => text.replace(' [a]:hover:bg-transparent', '')), MERGE, origin);
    expect(kinds(settle(crossed.conflicts, ACCEPTED).open, USAGE, 'group-hover/item-group:bg-transparent')).toEqual([]);
    expect(kinds(crossed.asReact, USAGE, 'group-hover/item-group:bg-transparent')).toEqual(['crossed [a]:hover:bg-muted']);
    const partial = search(sheet, planted(SIDEBAR, (text) => text.replace('<span t0Avatar class="size-8 rounded-lg">', '<span t0Avatar class="h-8 w-8 rounded-lg">')), MERGE, origin);
    expect(kinds(settle(partial.conflicts, ACCEPTED).open, SIDEBAR, 'h-8')).toEqual([]);
    expect(kinds(partial.asReact, SIDEBAR, 'h-8')).toEqual(['partial data-[size=lg]:size-10', 'partial data-[size=sm]:size-6']);
  }, 240_000);

  it('a consumer`s class that override() lets win over a token shadcn writes in its .tsx', () => {
    const CARD = 'projects/registry/src/blocks/preview/cards/codespaces-card.ts';
    const read = planted(CARD, (text) => text.replaceAll('w-auto!', 'w-auto'));
    const { open } = settle(search(sheet, read, MERGE, origin).overReact, OVER_REACT, KINDS);
    expect([...new Set(kinds(open, CARD, 'w-auto'))]).toEqual(['nested data-[orientation=horizontal]:w-full', 'nested data-[orientation=vertical]:w-px']);
  }, 120_000);

  it('a consumer`s class that override() lets win over a token of a rule of shadcn`s is listed, and fails nothing', () => {
    const TREE = 'projects/docs/src/app/examples/collapsible/file-tree-demo.ts';
    const found = search(sheet, planted(TREE, (text) => text.replace(' dark:hover:bg-muted/50', '')), MERGE, origin);
    // The tree draws the ghost variant of the button, so the token of its outline variant is not on the element.
    expect(kinds(found.overRule, TREE, 'hover:bg-accent')).toEqual(['nested dark:hover:bg-muted/50']);
    expect(settle(found.overReact, OVER_REACT, KINDS).open.map(line)).toEqual([]);
    expect(settle(found.conflicts, ACCEPTED).open.map(line)).toEqual([]);
  }, 120_000);

  const FIELD = `${UI}/field/field.ts`;
  /** The line height in FieldLabel's own class list, as the nova tree has it. Label's list, with `leading-none`, is the argument before it. */
  const LABEL_END = 'dark:has-data-checked:bg-primary/10 gap-2 leading-snug';
  const order = (read: Read) => searchOrder(read).map((entry) => `${entry.local} ${entry.how} ${entry.loser} ${entry.winner}`);

  // shadcn's FieldLabel passes `leading-snug` to its Label, whose rule has `leading-none`. The style writes Label's rule later, and the merge ends with FieldLabel's.
  it('a part that writes the token that tailwind-merge takes out of shadcn`s built class list', () => {
    const alone = planted(FIELD, (text) => text.replace(LABEL_END, LABEL_END.replace('leading-snug', 'leading-none')));
    expect(order(alone)).toEqual(['FieldLabel alone leading-none leading-snug']);
    const after = planted(FIELD, (text) => text.replace(LABEL_END, LABEL_END.replace('leading-snug', 'leading-snug leading-none')));
    expect(order(after)).toEqual(['FieldLabel after leading-none leading-snug', 'FieldLabel dropped leading-snug leading-none']);
  }, 120_000);

  // The `cn-field-title` rule writes `leading-snug text-sm`, so the built FieldTitle has no leading class.
  it('a part that keeps a line height that a font size takes out of shadcn`s built class list', () => {
    const read = planted(FIELD, (text) => text.replace("'gap-2 text-sm font-medium group-data-disabled/field:opacity-50 flex w-fit items-center'", "'gap-2 text-sm leading-snug font-medium group-data-disabled/field:opacity-50 flex w-fit items-center'"));
    expect(order(read)).toEqual(['FieldTitle after leading-snug text-sm']);
  }, 120_000);

  it('a part whose own order takes out a token that shadcn`s built class list keeps', () => {
    const read = planted(FIELD, (text) => text.replace("flex-1 flex-col leading-snug'", "flex-1 flex-col leading-snug text-sm'"));
    expect(order(read)).toEqual(['FieldContent dropped leading-snug text-sm']);
  }, 120_000);
});

// A merge call holds every value of every axis of a cva function, and an element takes one of
// each. `dark:hover:bg-destructive/25` is a token of the destructive button that only t0 writes.
describe('a planted break in the tree of another style', () => {
  // rhea writes the height of `cn-command-input-group` as `h-8!`. Without the `!`, override()
  // drops the InputGroup's `has-[>textarea]:h-auto`, which React keeps: maia, lyra and luma write
  // it so, and accepted.ts says why that is no defect in their trees.
  const COMMAND = `${treeUiDir('rhea')}/command/command.ts`;

  it('a rule of the style that loses its `!` is found in that style, and in no other', () => {
    const read = planted(COMMAND, (text) => text.replace(' h-8!', ' h-8'));
    expect(settled('rhea', sheet, read).react.open.map((conflict) => `${conflict.part} ${conflict.token} ${conflict.beaten.map((entry) => entry.token).join(' ')}`)).toEqual(['InputGroup h-8 has-[>textarea]:h-auto']);
    expect(settled('nova', sheet, read).react.open).toEqual([]);
  }, 120_000);
});

describe('a token of a variant value', () => {
  const DEMO = 'projects/docs/src/app/examples/button-group/input-group-demo.ts';
  const ADD = '<button t0Button variant="outline" size="icon" aria-label="Add">';
  const TOKEN = 'data-open:bg-sidebar-accent';
  const DESTRUCTIVE = ['crossed dark:hover:bg-destructive/25'];
  const against = (element: string) => kinds(open(planted(DEMO, (text) => text.replace(ADD, element))), DEMO, TOKEN);

  it('is no conflict on an element that writes another value', () => {
    expect(against(`<button t0Button variant="outline" class="${TOKEN}">`)).toEqual([]);
  }, 120_000);

  it('is a conflict on an element that writes that value', () => {
    expect(against(`<button t0Button variant="destructive" class="${TOKEN}">`)).toEqual(DESTRUCTIVE);
  }, 120_000);

  it('is a conflict on an element that binds the value', () => {
    expect(against(`<button t0Button [variant]="variant" class="${TOKEN}">`)).toEqual(DESTRUCTIVE);
  }, 120_000);

  it('is no conflict on an element that writes no value, where a part of the element provides the default', () => {
    expect(against(`<button t0Button class="${TOKEN}">`)).toEqual([]);
  }, 120_000);

  it('is no conflict on a trigger that writes no value and has no default, so it has no button look', () => {
    expect(against(`<button t0MenuTrigger class="${TOKEN}">`)).toEqual([]);
  }, 120_000);

  it('is a conflict on that trigger after an element that provides a default, which may be around it', () => {
    expect(against(`<button t0Button><span t0MenuTrigger class="${TOKEN}"></span>`)).toEqual(DESTRUCTIVE);
  }, 120_000);

  it('is no conflict where the part calls the cva function with another value', () => {
    // InputGroupButton passes `size: 'default'` to buttonVariants, whatever `size` the element writes.
    const LAB = 'projects/docs/src/app/examples/input-group-lab.ts';
    const found = search(sheet, disk, MERGE, origin);
    expect(kinds([...found.conflicts, ...found.asReact, ...found.overReact, ...found.overRule], LAB, 'rounded-full')).toEqual([]);
  }, 120_000);
});

describe('the merge order of a part', () => {
  // Label writes a rule and a utility. FieldLabel renders Label and passes it a rule and a utility of its own.
  const parts: Record<string, ShadcnPart> = {
    Label: { exported: true, elements: [{ tag: 'label', tokens: ['cn-label', 'flex'] }] },
    FieldLabel: { exported: true, elements: [{ tag: 'Label', tokens: ['cn-field-label', 'w-fit'] }] },
  };
  const classes = { rules: { 'cn-label': ['text-sm', 'leading-none'], 'cn-field-label': ['gap-2', 'leading-snug'] } };
  const check = (tokens: string, unmerged = false) =>
    review({ classes, parts, part: 'FieldLabel', local: 'FieldLabel', sequences: [tokens.split(' ').map((token) => ({ token }))], unmerged, rewrite: (token) => token }).found.map((entry) => `${entry.how} ${entry.loser} ${entry.winner}`);

  it('is the component it renders, then the rule its build writes in, then its own utilities', () => {
    expect(builtLists({ classes, parts }, 'FieldLabel').map((list) => list.map((entry) => entry.token).join(' '))).toEqual(['text-sm leading-none flex gap-2 leading-snug w-fit']);
    expect(check('text-sm leading-none flex gap-2 leading-snug w-fit')).toEqual([]);
    expect(check('flex text-sm gap-2 leading-snug w-fit')).toEqual([]);
  });

  it('finds the loser written after the winner, without it, and in a class that no merge call resolves', () => {
    expect(check('text-sm leading-snug flex gap-2 leading-none w-fit')).toEqual(['after leading-none leading-snug', 'dropped leading-snug leading-none']);
    expect(check('text-sm leading-none flex gap-2 w-fit')).toEqual(['alone leading-none leading-snug']);
    expect(check('text-sm leading-none flex gap-2 leading-snug w-fit', true)).toEqual(['both leading-none leading-snug']);
  });

  it('finds a font size that takes out a line height the built list keeps', () => {
    expect(check('leading-snug text-sm flex gap-2 w-fit')).toEqual(['dropped leading-snug text-sm']);
  });

  it('leaves a list alone that holds less than half of what the element writes', () => {
    expect(check('leading-none border')).toEqual([]);
  });
});

describe('override() and Tailwind', () => {
  it('agree on which variant styles another element, for every variant this repo writes', () => {
    const files = [...CONSUMERS, 'projects/registry/src/lib'].flatMap((dir) => readdirSync(join(ROOT, dir), { recursive: true, encoding: 'utf8' }).map((file) => `${dir}/${file}`)).filter((path) => path.endsWith('.ts') && !/\.(spec|test|d)\.ts$/.test(path));
    const variants = new Set(files.flatMap((path) => extract(path, disk).tokens.flatMap((token) => variantsOf(token.token).slice(0, -1))));
    expect(variants.size).toBeGreaterThan(200);
    const wrong: string[] = [];
    for (const variant of variants) {
      const css = sheet.css(`${variant}:p-4`);
      if (css === undefined) continue;
      const selector = selectorOf(css, `${variant}:p-4`)!;
      // override() drops the part's class for a consumer's plain `p-0` exactly when the variant is a state of the element itself.
      const kept = override(`${variant}:p-4`, 'p-0').includes(`${variant}:p-4`);
      if (kept !== !matchesHost(selector)) wrong.push(`${variant} compiles to ${selector}`);
    }
    expect(wrong).toEqual([]);
  }, 120_000);
});

describe('the selector helpers', () => {
  it.for([
    ['.a', [0, 1, 0]],
    ['.a:has([data-size="xs"])', [0, 2, 0]],
    ['.a:is(a):hover', [0, 2, 1]],
    [':is(:where(.group\\/item-group):hover .a)', [0, 2, 0]],
    [':where([data-x]) .a', [0, 1, 0]],
    ['.a::after', [0, 1, 1]],
    ['.a:not(#b, .c)', [1, 1, 0]],
    ['.a svg', [0, 1, 1]],
  ] as const)('counts the specificity of %s', ([selector, expected]) => {
    expect(specificity(selector)).toEqual(expected);
  });

  it.for([
    ['&:hover', true],
    ['&:is(.dark *)', true],
    [':is(:where(.group):hover &)', true],
    [':where([data-x]) &', true],
    ['& svg', false],
    [':is(& > *)', false],
    ['&::after', false],
    ['&::placeholder', false],
  ] as const)('says whether %s matches the element that has the class', ([selector, expected]) => {
    expect(matchesHost(selector)).toBe(expected);
  });
});

describe('the codemod', () => {
  const part = (call: string) => `import { cn } from '@/lib/utils';\nexport class Row {\n  readonly userClass = input<ClassValue>('', { alias: 'class' });\n  readonly labelClass = input<ClassValue>('');\n  protected readonly classes = computed(() => ${call});\n}\n`;

  it('rewrites a call with one argument of the part, and drops the import of cn that nothing uses', () => {
    expect(rewrite('row.ts', part("cn('flex gap-2', this.userClass())")).text).toBe(part("override('flex gap-2', this.userClass())").replace('{ cn }', '{ override }'));
  });

  it('wraps two arguments of the part in cn()', () => {
    expect(rewrite('row.ts', part("cn(BASE, 'gap-2', this.labelClass())")).text).toBe(part("override(cn(BASE, 'gap-2'), this.labelClass())").replace('{ cn }', '{ cn, override }'));
  });

  it('leaves a call that takes no class of a consumer, and a call that is the consumer`s class alone', () => {
    for (const call of ["cn('flex', this.size())", 'cn(this.userClass())']) expect(rewrite('row.ts', part(call))).toMatchObject({ text: part(call), calls: 0, left: [] });
  });

  it('reports a call where the consumer`s class is not the last argument', () => {
    expect(rewrite('row.ts', part("cn(this.userClass(), 'flex')")).left).toEqual(["5: the consumer's class is not the one last argument"]);
  });

  it('changes nothing on a second run', () => {
    const once = rewrite('row.ts', part("cn(BASE, 'gap-2', this.userClass())")).text;
    expect(rewrite('row.ts', once)).toMatchObject({ text: once, calls: 0 });
  });
});
