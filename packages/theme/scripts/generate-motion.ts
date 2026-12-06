import { mkdirSync, renameSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { compileMotion } from '../src/motion';

export const motionCssPath = resolve(dirname(fileURLToPath(import.meta.url)), '../../../projects/registry/src/styles/motion.css');

/** Write through a temp file in the same folder, so a reader never sees half a file. */
export function writeMotionCss(path = motionCssPath, css = compileMotion()): void {
  mkdirSync(dirname(path), { recursive: true });
  const tmp = join(dirname(path), `.motion.css.${process.pid}.tmp`);
  writeFileSync(tmp, css);
  renameSync(tmp, path);
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  writeMotionCss();
  console.log(`wrote ${motionCssPath}`);
}
