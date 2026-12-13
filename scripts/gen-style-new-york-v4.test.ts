// The new-york-v4 stylesheet of the docs app is checked in compiled, because the app loads it as
// text and the build does not run Tailwind on it. It is compiled from two files of
// projects/docs/src/styles and from the classes the blocks and pages write, so an edit of any of
// those without a run of the script would ship a stale stylesheet.
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import postcss from 'postcss';
import { describe, expect, it } from 'vitest';
import { BLOCKS } from '../projects/docs/src/app/pages/blocks/blocks';
import { GENERATED_PATH, SCOPE, STYLE, STYLE_PATH, compileStyle, consumersOf, reasserted } from './gen-style-new-york-v4';
import * as layer from './style-layer';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const read = (path: string) => readFileSync(join(ROOT, path), 'utf8');

describe('the new-york-v4 stylesheet', () => {
  it('is what its source compiles to. If not, run: pnpm exec tsx scripts/gen-style-new-york-v4.ts', async () => {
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

  it('undoes a nova class by a rule that names the class, and writes a consumer class of the same property again after it', async () => {
    // `override()` drops nova's token when the consumer passes a class for the same property, so the rule matches only where nova's value would draw.
    expect(read(GENERATED_PATH)).toMatch(/:where\(\.style-new-york-v4 [^)]*\[data-slot=card\][^{]*\{ &\.ring-1 \{ --tw-ring-shadow: revert-layer; \} \}/);
    const again = await reasserted();
    // sidebar-13 passes this to a dialog whose nova width is undone at `sm:`.
    expect(again).toMatch(/&\.lg\\:max-w-\\\[800px\\\] \{ max-width: 800px; \}/);
    // A button of size icon keeps the `h-8` a block passes, and one of the default size has nova's `h-8` undone.
    expect(again).toMatch(/&\.h-8:not\(:where\(\.style-new-york-v4 [^{]*\.group\\\/button\[data-size=default\]/);
    expect(read(STYLE_PATH).endsWith(`${again.replace(/\s*([{};])\s*/g, '$1').replace(/: /g, ':').replace(/;}/g, '}')}\n`)).toBe(true);
  }, 60_000);
});

describe('the consumers of the new-york-v4 stylesheet', () => {
  const blocksFolder = (consumers: readonly layer.Consumer[]) => consumers.find(({ folder }) => folder === 'projects/registry/src/blocks')!;

  it('leave out the folder of every block that is the registry\'s own, and of no other', () => {
    const own = BLOCKS.filter((block) => block.upstream === false).map(({ name }) => name);
    expect(blocksFolder(STYLE.consumers).without).toEqual(own);
    const block = { name: 'own-01', description: 'A block of the registry\'s own.', categories: ['own'], upstream: false } as const;
    expect(blocksFolder(consumersOf([...BLOCKS, block])).without).toEqual([...own, 'own-01']);
  });

  it('give the stylesheet no class of a path they leave out', async () => {
    const folder = mkdtempSync(join(tmpdir(), 'style-layer-'));
    try {
      const write = (path: string, width: string) => {
        mkdirSync(dirname(join(folder, path)), { recursive: true });
        writeFileSync(join(folder, path), `const template = \`<div t0Card class="${width} p-0">\`;\n`);
      };
      write('theirs-01/index.ts', 'w-[101px]');
      write('own-01/index.ts', 'w-[102px]');
      write('own-01/components/form.ts', 'w-[103px]');
      write('lists/blocks.ts', 'w-[104px]');
      const widths = async (without?: readonly string[]) => {
        const css = await layer.reasserted({ ...STYLE, consumers: [{ folder: relative(ROOT, folder), without }] });
        return [...new Set([...css.matchAll(/w-\\\[(\d+px)/g)].map((match) => match[1]))].sort();
      };
      expect(await widths()).toEqual(['101px', '102px', '103px', '104px']);
      expect(await widths(['own-01', 'lists/blocks.ts'])).toEqual(['101px']);
    } finally {
      rmSync(folder, { recursive: true, force: true });
    }
  }, 60_000);
});
