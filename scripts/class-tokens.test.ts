// Tests of verification/class-tokens/extract.ts. They live here because `pnpm test:packages` runs
// packages/** and scripts/** only.
import { describe, expect, it } from 'vitest';

import { extract } from '../verification/class-tokens/extract';

const read = (source: string) => extract('part.ts', (path) => (path === 'part.ts' ? source : undefined));
const tokens = (source: string) => read(source).tokens.map((token) => token.token);

const table = (wrap: string) => `
  const SIZES = { sm: 'h-8 px-3', lg: 'h-10 px-6' }${wrap};
  export const classes = (size: 'sm' | 'lg') => cn('flex', SIZES[size]);`;

describe('a lookup table in a class position', () => {
  it.for([
    ['a plain object', ''],
    ['as const', ' as const'],
    ['satisfies', ' satisfies Record<string, string>'],
    ['as const satisfies', ' as const satisfies Record<string, string>'],
    ['satisfies as const', ' satisfies Record<string, string> as const'],
  ])('reads every value of %s', ([, wrap]) => {
    const found = read(table(wrap!));
    expect(found.unread).toEqual([]);
    expect(found.tokens.map((token) => token.token)).toEqual(['flex', 'h-8', 'px-3', 'h-10', 'px-6']);
  });

  it('reads a table named by a property, as in SIZES.sm', () => {
    expect(tokens(`const SIZES = { sm: 'h-8' } as const satisfies Record<string, string>;\nconst c = cn(SIZES.sm);`)).toEqual(['h-8']);
  });

  it('still reports a table that is not an object of class strings', () => {
    const found = read(`const SIZES = pick() as const satisfies Record<string, string>;\nconst c = cn(SIZES.sm);`);
    expect(found.unread.map((miss) => miss.why)).toEqual(['reads a property of something that is not a top-level object of class strings']);
  });
});
