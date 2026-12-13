// Builds the registry in memory and writes nothing: every item, the init files and the agent
// guide of the default style, and with a name the files of that item as each style ships them,
// in each icon library.
// It fails where `pnpm registry:build` would fail on the sources, without touching registry.json
// or projects/docs/public/r, so it is safe while other work is in progress.
// Usage: pnpm exec tsx scripts/registry-dry.ts [<item name>]
import { readFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

import { ICON_LIBRARIES } from './icon-libraries';
import { STYLES, agentGuide, buildRegistry, generatedFiles, shippedText, type Registry, type SourceTree } from './registry-manifest';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');

export function dryBuild(root: string = ROOT): Registry {
  const pkg = JSON.parse(readFileSync(join(root, 'package.json'), 'utf8')) as { dependencies: Record<string, string> };
  const tree: SourceTree = { root, url: 'http://localhost:4200', versions: pkg.dependencies };
  const registry = buildRegistry(tree);
  generatedFiles(registry, tree);
  agentGuide(registry, tree);
  return registry;
}

/** Writes each file of the item out in every style and icon library, as the registry would ship it, and throws where one cannot. */
export async function dryShip(registry: Registry, name: string, root: string = ROOT): Promise<void> {
  const item = registry.items.find((entry) => entry.name === name);
  for (const style of STYLES) {
    for (const iconLibrary of ICON_LIBRARIES) {
      const tree: SourceTree = { root, url: registry.homepage, versions: {}, style, folder: 'style', iconLibrary };
      const generated = generatedFiles(registry, tree);
      for (const file of item?.files ?? []) await shippedText(file.path, tree, generated);
    }
  }
}

async function main(name: string | undefined): Promise<void> {
  try {
    const registry = dryBuild();
    const item = name === undefined ? undefined : registry.items.find((entry) => entry.name === name);
    if (name !== undefined && !item) {
      console.log(`FAIL: the registry builds, and it has no item named "${name}".`);
      process.exit(1);
    }
    if (item) {
      await dryShip(registry, item.name);
      const files = (item.files ?? []).map((file) => file.path).join(', ');
      const needs = [...(item.registryDependencies ?? []), ...(item.dependencies ?? [])].join(', ') || 'nothing';
      console.log(`PASS: the registry builds in memory with ${registry.items.length} items. ${name} ships ${files} in ${STYLES.length} styles and ${ICON_LIBRARIES.length} icon libraries, and needs ${needs} with Lucide.`);
    } else {
      console.log(`PASS: the registry builds in memory with ${registry.items.length} items. Nothing was written.`);
    }
  } catch (error) {
    console.log(`FAIL: the registry does not build: ${(error as Error).message}`);
    process.exit(1);
  }
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) void main(process.argv[2]);
