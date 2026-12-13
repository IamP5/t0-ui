// The pictures a screen under `lg` shows in place of a block's frame are upstream's own files, copied from
// `apps/v4/public/r/styles/new-york/` of shadcn-ui/ui. A block marked as pictured with a file missing would draw a
// broken image, and a file of an unmarked block would ship unused.
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { PNG } from 'pngjs';
import { describe, expect, it } from 'vitest';

import { BLOCKS, picturePath } from '../projects/docs/src/app/pages/blocks/blocks';

const PUBLIC = join(import.meta.dirname, '../projects/docs/public');
// A docs preview with `picture="<name>"` shows a picture from the same folder below `md`. The sidebar page has one.
const DOCS_PICTURES = ['sidebar-demo'].flatMap((name) => [
  picturePath(name, 'dark'),
  picturePath(name, 'light'),
]);

describe('the pictures of the blocks', () => {
  const marked = BLOCKS.filter((block) => block.picture).flatMap(({ name }) => [
    picturePath(name, 'dark'),
    picturePath(name, 'light'),
  ]);

  it('are stored for both color schemes of every block marked as pictured and every pictured docs preview, and for no other', () => {
    const stored = readdirSync(join(PUBLIC, 'images/blocks')).map(
      (file) => `/images/blocks/${file}`,
    );
    expect(stored.sort()).toEqual([...marked, ...DOCS_PICTURES].sort());
  });

  // It decodes every picture, 1.7 s alone and past vitest's 5 s beside the browser tests.
  it('are 2880 by 1800, twice the 1440 by 900 the page gives them', { timeout: 30_000 }, () => {
    const sizes = new Set(
      marked.map((path) => {
        const { width, height } = PNG.sync.read(readFileSync(join(PUBLIC, path)));
        return `${width}x${height}`;
      }),
    );
    expect([...sizes]).toEqual(['2880x1800']);
  });
});
