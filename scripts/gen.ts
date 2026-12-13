// Runs the generators a build needs, in name order. Usage: tsx scripts/gen.ts [--check].
//
// A generator is any scripts/gen-<name>.ts. A new one runs with no edit here or in package.json.
// It gets the arguments of this script, writes only files that git ignores, and reads nothing
// outside the repo. One that cannot keep to that is run by hand and is named in MANUAL.
import { spawnSync } from 'node:child_process';
import { readdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const SCRIPTS = dirname(fileURLToPath(import.meta.url));

/** The output of these is committed. All but the two gen-*-additions.ts read a clone of shadcn-ui/ui. */
const MANUAL: ReadonlySet<string> = new Set(['gen-icon-additions.ts', 'gen-icon-map.ts', 'gen-shadcn-classes.ts', 'gen-shadcn-map.ts', 'gen-style-additions.ts', 'gen-style-new-york-v4.ts', 'gen-styles.ts']);

const generators = readdirSync(SCRIPTS)
  .filter((file) => /^gen-.+\.ts$/.test(file) && !file.endsWith('.test.ts') && !MANUAL.has(file))
  .sort();

for (const file of generators) {
  const result = spawnSync(process.execPath, ['--import', 'tsx', join(SCRIPTS, file), ...process.argv.slice(2)], { stdio: 'inherit' });
  if (result.status !== 0) {
    console.error(`scripts/${file} failed.`);
    process.exit(result.status ?? 1);
  }
}
