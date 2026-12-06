// Writes projects/registry/src/styles/theme.css and typeset.css from the default preset.
// Run with `pnpm exec tsx packages/theme/scripts/generate-theme.ts`.
// Each file is written to a temp file and renamed, so readers never see a partial file.
import { renameSync, writeFileSync } from 'node:fs';

import { renderThemeFiles } from './theme-files';

for (const { path, content } of renderThemeFiles()) {
  const tmp = `${path}.${process.pid}.tmp`;
  writeFileSync(tmp, content);
  renameSync(tmp, path);
  console.log(`wrote ${path}`);
}
