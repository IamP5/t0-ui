// Writes projects/docs/src/app/create/generated, which git ignores: the authored components with
// their `cn-*` names and the stylesheet of each style, for the preview of the create page. See
// create-preview.ts. `pnpm gen` runs it. Usage: tsx scripts/gen-create-preview.ts [--check].
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

import { PREVIEW_DIR, previewFiles } from './create-preview';
import { syncFolder } from './gen-docs';

async function main(): Promise<void> {
  const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
  const check = process.argv.includes('--check');
  const differed = syncFolder(join(root, PREVIEW_DIR), await previewFiles(root), check);
  if (check && differed.length) throw new Error(`${PREVIEW_DIR} is out of date. Run tsx scripts/gen-create-preview.ts.`);
  if (differed.length) console.log(`wrote ${differed.length} file(s) under ${PREVIEW_DIR}`);
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main().catch((error: unknown) => {
    console.error((error as Error).message);
    process.exit(1);
  });
}
