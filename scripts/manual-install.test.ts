// The Manual tab of a component page against the imports of the component. Someone who copies the
// file by hand gets an import that resolves to nothing when the tab leaves out an item.
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { describe, expect, it } from 'vitest';

const ROOT = resolve(import.meta.dirname, '..');
const PAGES = join(ROOT, 'projects/docs/content/components');
const UI = join(ROOT, 'projects/registry/src/ui');

/** The items a copied component needs beside itself. `init` brings `@/lib/utils`. */
export function needs(name: string, source: string): string[] {
  const found = [...source.matchAll(/from '@\/(?:lib|components\/ui)\/([\w-]+)/g)].map(([, item]) => item!);
  return [...new Set(found)].filter((item) => item !== name && item !== 'utils').sort();
}

/** The items the Manual tab of a page adds with the CLI. */
export function adds(page: string): string[] {
  const tab = /:::tab value="manual"([\s\S]*?)\n## /.exec(page)?.[1];
  if (tab === undefined) throw new Error('The page has no Manual tab.');
  return [...tab.matchAll(/@t0\/([\w-]+)/g)].map(([, item]) => item!);
}

const names = readdirSync(PAGES)
  .filter((file) => file.endsWith('.md'))
  .map((file) => file.slice(0, -3))
  .filter((name) => existsSync(join(UI, name)));

describe('the Manual tab of a component page', () => {
  it.each(names)('adds every item the component imports: %s', (name) => {
    const sources = readdirSync(join(UI, name)).filter((file) => file.endsWith('.ts') && !file.endsWith('.spec.ts'));
    const wanted = needs(name, sources.map((file) => readFileSync(join(UI, name, file), 'utf8')).join('\n'));
    const added = adds(readFileSync(join(PAGES, `${name}.md`), 'utf8'));
    const missing = wanted.filter((item) => !added.includes(item));
    expect(missing, `Add a step to ${name}.md: npx shadcn@4.24.1 add ${missing.map((item) => `@t0/${item}`).join(' ')}`).toEqual([]);
  });

  it('sees an import that the tab does not add', () => {
    const source = `import { Button } from '@/components/ui/button/button';\nimport { cn } from '@/lib/utils';\nimport { FormTouch } from '@/lib/form-touch';`;
    expect(needs('date-field', source)).toEqual(['button', 'form-touch']);
    expect(adds(':::tab value="manual" label="Manual"\nadd @t0/button\n:::\n\n## Usage\n@t0/form-touch')).toEqual(['button']);
  });
});
