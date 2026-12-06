// Builds the registry in memory and writes nothing: every item, the init files and the agent
// guide. It fails where `pnpm registry:build` would fail on the sources, without touching
// registry.json or projects/docs/public/r, so it is safe while other work is in progress.
// Usage: pnpm exec tsx scripts/registry-dry.ts [<item name>]
import { readFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

import { agentGuide, buildRegistry, generatedFiles, type Registry, type SourceTree } from './registry-manifest';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');

export function dryBuild(root: string = ROOT): Registry {
  const pkg = JSON.parse(readFileSync(join(root, 'package.json'), 'utf8')) as { dependencies: Record<string, string> };
  const tree: SourceTree = { root, url: 'http://localhost:4200', versions: pkg.dependencies };
  const registry = buildRegistry(tree);
  generatedFiles(registry, tree);
  agentGuide(registry, tree);
  return registry;
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const name = process.argv[2];
  try {
    const registry = dryBuild();
    const item = name === undefined ? undefined : registry.items.find((entry) => entry.name === name);
    if (name !== undefined && !item) {
      console.log(`FAIL: the registry builds, and it has no item named "${name}".`);
      process.exit(1);
    }
    if (item) {
      const files = (item.files ?? []).map((file) => file.path).join(', ');
      const needs = [...(item.registryDependencies ?? []), ...(item.dependencies ?? [])].join(', ') || 'nothing';
      console.log(`PASS: the registry builds in memory with ${registry.items.length} items. ${name} ships ${files} and needs ${needs}.`);
    } else {
      console.log(`PASS: the registry builds in memory with ${registry.items.length} items. Nothing was written.`);
    }
  } catch (error) {
    console.log(`FAIL: the registry does not build: ${(error as Error).message}`);
    process.exit(1);
  }
}
