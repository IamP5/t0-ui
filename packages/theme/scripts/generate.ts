// Regenerates every stylesheet in projects/registry/src/styles. Run with `pnpm tokens`.
import { renameSync, writeFileSync } from 'node:fs';

import { motionCssPath, writeMotionCss } from './generate-motion';
import { renderThemeFiles } from './theme-files';

for (const { path, content } of renderThemeFiles()) {
  const tmp = `${path}.${process.pid}.tmp`;
  writeFileSync(tmp, content);
  renameSync(tmp, path);
  console.log(`wrote ${path}`);
}
writeMotionCss();
console.log(`wrote ${motionCssPath}`);
