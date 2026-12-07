// The class a consumer passes to a registry part wins as it does on shadcn's site. These tests run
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
import { orderLine } from '../verification/class-override/order';
import { extract, type Read } from '../verification/class-tokens/extract';
import { docsSheet, type Sheet } from '../verification/class-tokens/stylesheet';
import { CONSUMERS, disk, inlineOracle, KINDS, MERGE, search, searchOrder } from './class-override';
import { rewrite } from './codemod-override';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const UI = 'projects/registry/src/ui';
const USAGE = 'projects/registry/src/blocks/preview/cards/usage-card.ts';

let sheet: Sheet;
let inline: ReturnType<typeof inlineOracle>;
beforeAll(async () => {
  sheet = await docsSheet(ROOT);
  inline = inlineOracle();
}, 60_000);

/** The repo with one file changed. */
const planted = (path: string, change: (text: string) => string): Read => {
  const before = disk(path)!;
  const after = change(before);
  expect(after, `the planted break changes ${path}`).not.toBe(before);
  return (file) => (file === path ? after : disk(file));
};
const open = (read: Read = disk): Conflict[] => settle(search(sheet, read, MERGE, inline).conflicts, ACCEPTED).open;
const kinds = (conflicts: readonly Conflict[], file: string, token: string) =>
  conflicts.filter((conflict) => conflict.file === file && conflict.token === token).flatMap((conflict) => conflict.beaten.map((entry) => `${entry.kind} ${entry.token}`));

describe('the repo', () => {
  it('has no class of a consumer that loses to a class of the part', () => {
    const found = search(sheet, disk, MERGE, inline);
    const { open, stale } = settle(found.conflicts, ACCEPTED);
    expect(open.map(line)).toEqual([]);
    expect(stale, 'each row of accepted.ts accepts a conflict that is there').toEqual([]);
    expect(found.uses).toBeGreaterThan(500);
    expect(found.compared).toBeGreaterThan(1000);
  }, 120_000);

  it('drops a token React keeps only where the state of the token does not occur', () => {
    const { open, stale } = settle(search(sheet, disk, MERGE, inline).overReact, OVER_REACT, KINDS);
    expect(open.map(line)).toEqual([]);
    expect(stale, 'each row of OVER_REACT accepts a difference that is there').toEqual([]);
  }, 120_000);

  it('has no part whose own classes resolve in another order than shadcn`s stylesheet', () => {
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
    const read = planted(`${UI}/item/item.ts`, (text) => text.replace(/override\(\s*('group\/item-group[^']*'),/, 'cn($1,'));
    expect(kinds(open(read), USAGE, 'gap-0')).toEqual(['nested has-data-[size=sm]:gap-2.5', 'nested has-data-[size=xs]:gap-2']);
  }, 120_000);

  it('a part that merges with cn(): a font size of the consumer drops the line height of the part', () => {
    const read = planted(`${UI}/card/card.ts`, (text) => text.replace(/override\(\s*('font-heading text-base leading-snug[^']*'),/, 'cn($1,'));
    expect(kinds(open(read), 'projects/registry/src/blocks/preview-02/cards/claimable-balance.ts', 'text-5xl')).toEqual(['dropped leading-snug', 'nested group-data-[size=sm]/card:text-sm']);
  }, 120_000);

  it('a consumer`s class for one state against a class of the part for another', () => {
    const read = planted(USAGE, (text) => text.replace(' [a]:hover:bg-transparent', ''));
    expect(kinds(open(read), USAGE, 'group-hover/item-group:bg-transparent')).toEqual(['crossed [a]:hover:bg-muted']);
  }, 120_000);

  it('a consumer`s class that sets one side of what a class of the part sets', () => {
    const read = planted('projects/docs/src/app/examples/sidebar-demo.ts', (text) => text.replace('<span t0Avatar class="size-8 rounded-lg">', '<span t0Avatar class="h-8 w-8 rounded-lg">'));
    expect(kinds(open(read), 'projects/docs/src/app/examples/sidebar-demo.ts', 'h-8')).toEqual(['partial data-[size=lg]:size-10', 'partial data-[size=sm]:size-6']);
  }, 120_000);

  it('a consumer`s class that override() lets win over a token shadcn writes in its .tsx', () => {
    const CARD = 'projects/registry/src/blocks/preview/cards/codespaces-card.ts';
    const read = planted(CARD, (text) => text.replaceAll('w-auto!', 'w-auto'));
    const { open } = settle(search(sheet, read, MERGE, inline).overReact, OVER_REACT, KINDS);
    expect([...new Set(kinds(open, CARD, 'w-auto'))]).toEqual(['nested data-[orientation=horizontal]:w-full', 'nested data-[orientation=vertical]:w-px']);
  }, 120_000);

  it('a part that writes the token of the earlier of two rules of shadcn`s', () => {
    const alone = planted(`${UI}/field/field.ts`, (text) => text.replace('text-sm leading-none font-medium select-none', 'text-sm leading-snug font-medium select-none'));
    expect(searchOrder(alone).map((entry) => `${entry.local} ${entry.how} ${entry.loser} ${entry.winner}`)).toEqual(['FieldLabel alone leading-snug leading-none']);
    const after = planted(`${UI}/field/field.ts`, (text) => text.replace('text-sm leading-none font-medium select-none', 'text-sm leading-none leading-snug font-medium select-none'));
    expect(searchOrder(after).map((entry) => `${entry.local} ${entry.how} ${entry.loser} ${entry.winner}`)).toEqual(['FieldLabel after leading-snug leading-none']);
  }, 120_000);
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
