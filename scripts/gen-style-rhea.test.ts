// The rhea stylesheet of the docs app is checked in compiled, because the app loads it as text and
// the build does not run Tailwind on it. It is compiled from two files of projects/docs/src/styles
// and from the classes its consumers write, so an edit of any of those without a run of the script
// would ship a stale stylesheet.
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import postcss from 'postcss';
import { describe, expect, it } from 'vitest';
import { COMPONENTS, CONSUMERS, GENERATED_PATH, SCOPE, STYLE_PATH, compileStyle, reasserted } from './gen-style-rhea';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const read = (path: string) => readFileSync(join(ROOT, path), 'utf8');
const under = (folder: string): string[] =>
  readdirSync(folder).flatMap((name) => (statSync(join(folder, name)).isDirectory() ? under(join(folder, name)) : name.endsWith('.ts') && !name.endsWith('.spec.ts') ? [join(folder, name)] : []));

describe('the rhea stylesheet', () => {
  it('is what its source compiles to. If not, run: pnpm exec tsx scripts/gen-style-rhea.ts', async () => {
    expect(read(STYLE_PATH)).toBe(await compileStyle());
  }, 60_000);

  it('writes every rule under the class of the style, so no other page changes', () => {
    const selectors: string[] = [];
    type Parent = postcss.Container | postcss.Document | undefined;
    const outside = (node: Parent): boolean =>
      !!node && ((node.type === 'atrule' && /^(layer properties|keyframes|property)/.test(`${(node as postcss.AtRule).name} ${(node as postcss.AtRule).params}`)) || outside(node.parent));
    const nested = (node: Parent): boolean => !!node && (node.type === 'rule' || nested(node.parent));
    postcss.parse(read(STYLE_PATH)).walkRules((rule) => {
      // A nested rule is under its parent's selector.
      if (!nested(rule.parent) && !outside(rule.parent)) selectors.push(...rule.selectors);
    });
    expect(selectors.length).toBeGreaterThan(100);
    expect(selectors.filter((selector) => !selector.includes(`.${SCOPE}`))).toEqual([]);
  });

  it('reads every registry component its consumers draw', () => {
    const drawn = new Set<string>();
    for (const { folder, only } of CONSUMERS) {
      const root = join(ROOT, folder);
      for (const file of under(root)) {
        if (only && !only.test(file.slice(root.length + 1))) continue;
        for (const match of readFileSync(file, 'utf8').matchAll(/from '@\/components\/ui\/([\w-]+)\//g)) drawn.add(match[1]!);
      }
    }
    expect(drawn.size).toBeGreaterThan(20);
    expect([...drawn].filter((name) => !COMPONENTS.includes(name)).sort()).toEqual([]);
  });

  it('undoes a nova class by a rule that names the class, and lets it give way to the wider class both styles write', () => {
    expect(read(GENERATED_PATH)).toMatch(/:where\(\.style-rhea [^)]*\[data-slot=card-footer\][^{]*\{ &\.border-t \{/);
    // `revert-layer` would take the card's `py-(--card-spacing)` off with nova's `pb-0`.
    expect(read(GENERATED_PATH)).toMatch(/\[data-slot=card\]\) \{ &\.has-data-\\\[slot\\=card-footer\\\]\\:pb-0:has\(\[data-slot="card-footer"\]\) \{ padding-bottom: var\(--card-spacing\); \} \}/);
  });

  it('writes a consumer class again only on the part it was written on', async () => {
    const again = await reasserted();
    // A card footer is passed `border-t`: the whole class list, or its start up to a space. A code block's own classes
    // start with `border border-input`, and no rule gives its border back by the start of a longer name.
    expect(again).toMatch(/&\.border-t:where\([^)]*\[t0CardFooter\]\[class="border-t"\], \[t0CardFooter\]\[class\^="border-t "\]/);
    expect(again).not.toMatch(/\[class\^="border(-t)?"\]/);
    expect(read(STYLE_PATH).endsWith(`${again.replace(/\s*([{};])\s*/g, '$1').replace(/: /g, ':').replace(/;}/g, '}')}\n`)).toBe(true);
  }, 60_000);
});
