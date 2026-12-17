// header-01 and user-menu-01 each ship a copy of page-theme.ts, and `page-theme.spec.ts` of header-01 says why.
// The files are compared here and not in the spec, because a spec sees compiled code, where the names
// depend on which other specs are in the same build.
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { expect, it } from 'vitest';

const copy = (block: string) =>
  readFileSync(join(import.meta.dirname, `../projects/registry/src/blocks/${block}/components/page-theme.ts`), 'utf8');

it('page-theme.ts is the same file in header-01 and in user-menu-01', () => {
  expect(copy('user-menu-01')).toBe(copy('header-01'));
});
