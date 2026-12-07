// How the K1 reader decides between a background a part writes for its child elements and the
// child's own classes. Every expectation is read off the CSS Tailwind compiles for the class.
//   pnpm exec vitest run --dir verification/text-contrast
import { resolve } from 'node:path';
import { beforeAll, describe, expect, it } from 'vitest';

import { checkCascade, declared, loadCascade, specificity, type Cascade } from './cascade';

const ROOT = resolve(import.meta.dirname, '../..');
/** What CodeBlockActions writes for its buttons when it sits right inside the code block. */
const IN_BLOCK = '[[data-slot=code-block]>&]:*:[button]:bg-background';
const CHILDREN = '*:[button]:bg-background';

let cascade: Cascade;
beforeAll(async () => {
  cascade = await loadCascade(ROOT);
});

describe('specificity', () => {
  it.each([
    ['*', [0, 0, 0]],
    ['li', [0, 0, 1]],
    ['ul ol + li', [0, 0, 3]],
    ['h1 + *[rel=up]', [0, 1, 1]],
    ['li.red.level', [0, 2, 1]],
    ['#x34y', [1, 0, 0]],
    ['#s12:not(foo)', [1, 0, 1]],
    ['.foo :is(.bar, #baz)', [1, 1, 0]],
    [':where(#a, .b) c', [0, 0, 1]],
    ['.a:has(> img, #b)', [1, 1, 0]],
    ['a::before', [0, 0, 2]],
    ['a:before', [0, 0, 2]],
    ['.dark\\:hover\\:bg-input\\/50:is(.dark *):hover', [0, 3, 0]],
    ['[data-x="a,b"] > .c', [0, 2, 0]],
  ] as const)('%s', (selector, expected) => {
    expect(specificity(selector)).toEqual(expected);
  });

  it.each(['a, b', '& > a', 'svg|a', ':nth-child(2 of .a)', '.a:is(.b'])(
    'refuses %s',
    (selector) => {
      expect(() => specificity(selector)).toThrow(/cannot (compute|read)/);
    },
  );
});

describe('the selector Tailwind compiles', () => {
  it.each([
    [CHILDREN, [0, 1, 1]],
    [IN_BLOCK, [0, 2, 1]],
    ['*:data-[slot=button]:bg-background', [0, 2, 0]],
    ['bg-primary', [0, 1, 0]],
    ['hover:bg-primary/80', [0, 2, 0]],
    ['aria-expanded:bg-muted', [0, 2, 0]],
    ['dark:bg-input/30', [0, 2, 0]],
    ['dark:hover:bg-input/50', [0, 3, 0]],
    ['in-data-[slot=tooltip-content]:bg-background/20', [0, 1, 0]],
    ['group-hover/button:bg-muted', [0, 2, 0]],
  ] as const)('%s', (raw, expected) => {
    expect(cascade.declared(raw, 'bg').specificity).toEqual(expected);
  });

  it('reads the element filter as a type selector on the child', () => {
    expect(cascade.declared(IN_BLOCK, 'bg').selector).toMatch(
      /^:is\(\[data-slot=code-block\] > \..+ > \*\):is\(button\)$/,
    );
  });

  it('reads !important', () => {
    expect(cascade.declared('bg-muted!', 'bg').important).toBe(true);
    expect(cascade.declared('bg-muted', 'bg').important).toBe(false);
  });

  it('refuses a class that sets no such property, and one Tailwind does not know', () => {
    expect(() => cascade.declared('p-2', 'bg')).toThrow(
      /compiles no rule that sets background-color/,
    );
    expect(() => cascade.declared('bg-brand', 'bg')).toThrow(/compiles no CSS/);
  });

  it('refuses a rule nested in another rule, and two rules with different selectors', () => {
    expect(() => declared('.a { .b { color: red } }', 'text', 'x')).toThrow(
      /nested in another rule/,
    );
    expect(() => declared('.a { color: red } .b { color: red }', 'text', 'x')).toThrow(/2 rules/);
    expect(() => declared('.a, .b { color: red }', 'text', 'x')).toThrow(/list of selectors/);
  });
});

describe('which declaration wins on one element', () => {
  const wins = (...raws: string[]) => cascade.winner(raws, 'bg');

  it('the class for the child elements beats the child class with no variant', () => {
    expect(wins('bg-primary', CHILDREN)).toBe(CHILDREN);
    expect(wins('bg-primary', IN_BLOCK)).toBe(IN_BLOCK);
  });

  it('with no parent condition it loses to a child class behind one variant', () => {
    expect(wins('bg-primary', 'hover:bg-primary/80', CHILDREN)).toBe('hover:bg-primary/80');
    expect(wins('bg-background', 'dark:bg-input/30', CHILDREN)).toBe('dark:bg-input/30');
  });

  it('behind [[data-slot=x]>&]: it beats a child class behind one variant', () => {
    expect(wins('bg-primary', 'hover:bg-primary/80', IN_BLOCK)).toBe(IN_BLOCK);
    expect(wins('bg-background', 'dark:bg-input/30', IN_BLOCK)).toBe(IN_BLOCK);
    expect(wins('aria-expanded:bg-muted', IN_BLOCK)).toBe(IN_BLOCK);
  });

  it('and loses to a child class behind two', () => {
    expect(wins('dark:bg-input/30', 'dark:hover:bg-input/50', IN_BLOCK)).toBe(
      'dark:hover:bg-input/50',
    );
  });

  it('an !important class beats a more specific one', () => {
    expect(wins('bg-muted!', IN_BLOCK)).toBe('bg-muted!');
  });

  it('with equal specificity the later rule of the stylesheet wins', async () => {
    const pair = ['*:data-[slot=button]:bg-background', 'dark:bg-input/30'];
    const [, later] = await cascade.inSheetOrder(pair, 'bg');
    expect(later).toBe('dark:bg-input/30');
    expect(wins(...pair)).toBe(later);
    expect(wins(...[...pair].reverse())).toBe(later);
  });

  it('the order winner() goes by is the order of the stylesheet Tailwind builds', async () => {
    expect(await checkCascade(cascade)).toEqual([]);
  });
});
