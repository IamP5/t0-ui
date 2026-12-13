// Generates registry.json from the source tree, validates it, and builds the static registry.
// Usage: pnpm registry:build [--out <dir>]. Set T0_REGISTRY_URL to the site that serves /r/.
import { execFileSync } from 'node:child_process';
import { mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

import { agentGuide, buildRegistry, generatedFiles, type SourceTree } from './registry-manifest';
import { DEFAULT_REGISTRY_URL } from './registry-url';
import { ensureTrees } from './style-trees';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const DEFAULT_OUT = join(ROOT, 'projects/docs/public/r');

export function buildStaticRegistry(url: string, out: string): void {
  ensureTrees();
  const pkg = JSON.parse(readFileSync(join(ROOT, 'package.json'), 'utf8'));
  const tree: SourceTree = { root: ROOT, url: url.replace(/\/+$/, ''), versions: pkg.dependencies };
  const registry = buildRegistry(tree);
  for (const file of generatedFiles(registry, tree)) {
    mkdirSync(dirname(join(ROOT, file.path)), { recursive: true });
    writeFileSync(join(ROOT, file.path), file.content);
  }
  const manifest = join(ROOT, 'registry.json');
  writeFileSync(manifest, `${JSON.stringify(registry, null, 2)}\n`);

  const shadcn = join(ROOT, 'node_modules/.bin/shadcn');
  execFileSync(shadcn, ['registry', 'validate', manifest], { cwd: ROOT, stdio: 'inherit' });
  rmSync(out, { recursive: true, force: true });
  execFileSync(shadcn, ['build', manifest, '--output', out], { cwd: ROOT, stdio: 'inherit' });
  // Next to /r/, where agents look for it. Written after the build, which empties `out`.
  writeFileSync(join(out, '..', 'llms.txt'), agentGuide(registry, tree));
  console.log(`built ${registry.items.length} items for ${registry.homepage} into ${out}`);
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const outFlag = process.argv.indexOf('--out');
  const out = outFlag === -1 ? DEFAULT_OUT : resolve(process.argv[outFlag + 1]);
  buildStaticRegistry(process.env['T0_REGISTRY_URL'] ?? DEFAULT_REGISTRY_URL, out);
}
