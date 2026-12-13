// Writes one tree of components per style under projects/registry/styles, which git ignores:
// see style-trees.ts. `pnpm gen` runs it.
//
//   pnpm exec tsx scripts/gen-style-trees.ts            write every tree
//   pnpm exec tsx scripts/gen-style-trees.ts --names    also list, per style, the names with no rule
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

import { treeUiDir } from './styles';
import { syncTrees } from './style-trees';

function main(): number {
  const names = process.argv.includes('--names');
  const started = Date.now();
  const results = syncTrees();
  for (const result of results) {
    const missing = Object.keys(result.noRule).sort();
    console.log(`${treeUiDir(result.style)}: ${result.files} files, ${result.written} written, ${result.deleted} deleted, ${missing.length} names of the source with no rule in ${result.style}`);
    if (names) for (const name of missing) console.log(`  ${name} (${result.noRule[name]!.join(', ')})`);
  }
  console.log(`style trees in step in ${((Date.now() - started) / 1000).toFixed(1)}s`);
  return 0;
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  try {
    process.exit(main());
  } catch (error) {
    console.error((error as Error).message);
    process.exit(1);
  }
}
