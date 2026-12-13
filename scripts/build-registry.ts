// Builds the static registry: one registry per style under `<out>/styles/ui-sdk-<style>/`, as
// shadcn serves `r/styles/<base>-<style>/`, and the default style once more in `<out>/` itself.
// Those draw Lucide. Each style is built again for each of shadcn's other icon libraries, under
// `<out>/styles/ui-sdk-<style>/<library>/`: see registry-manifest.ts for why the registry serves them.
// Usage: pnpm registry:build [--out <dir>]. Set T0_REGISTRY_URL to the site that serves /r/.
//
// An item names each file by its path in this repo, such as projects/registry/src/ui/button/button.ts,
// and ships the text `shippedText` gives for it: a component is written out in the style of the
// build and formatted. So each build has a staging folder under scripts/.generated/registry/ that
// holds its registry.json and those texts at those paths, and `shadcn build` runs there. The
// registry.json at the root of the repo is the manifest of the default style. Do not run
// `shadcn build` on it by hand: at the root a component's path holds the `cn-*` names, not a style.
import { execFile } from 'node:child_process';
import { mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { promisify } from 'node:util';

import { DATA_LIBRARIES, type IconLibrary } from './icon-libraries';
import {
  DEFAULT_ICON_LIBRARY,
  DEFAULT_STYLE,
  GENERATED_DIR,
  STYLES,
  agentGuide,
  buildRegistry,
  generatedFiles,
  libraryFolder,
  shippedText,
  styleId,
  styleLabel,
  type Registry,
  type SourceTree,
  type StyleName,
} from './registry-manifest';
import { DEFAULT_REGISTRY_URL } from './registry-url';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const DEFAULT_OUT = join(ROOT, 'projects/docs/public/r');
const run = promisify(execFile);

/** One registry of the static build: a style and an icon library, and the folder under `r/` that serves it. */
export interface RegistryBuild {
  readonly style: StyleName;
  readonly iconLibrary: IconLibrary;
  /** The folder under `r/`, with no slash at either end. Empty for the flat registry of the default style. */
  readonly folder: string;
  readonly tree: SourceTree;
  readonly registry: Registry;
}

/**
 * Every registry `pnpm registry:build` writes: the flat one first, then one per style, then each
 * style in each icon library that is not Lucide, or in each of `libraries`. Reads the sources and
 * writes nothing.
 */
export function registryBuilds(url: string, root: string = ROOT, libraries: readonly IconLibrary[] = DATA_LIBRARIES): RegistryBuild[] {
  const pkg = JSON.parse(readFileSync(join(root, 'package.json'), 'utf8')) as { dependencies: Record<string, string> };
  const base = { root, url: url.replace(/\/+$/, ''), versions: pkg.dependencies };
  const build = (style: StyleName, folder: string, iconLibrary: IconLibrary = DEFAULT_ICON_LIBRARY): RegistryBuild => {
    const tree: SourceTree = { ...base, style, folder: folder ? 'style' : 'flat', iconLibrary };
    return { style, iconLibrary, folder, tree, registry: buildRegistry(tree) };
  };
  return [
    build(DEFAULT_STYLE, ''),
    ...STYLES.map((style) => build(style, libraryFolder(style))),
    ...STYLES.flatMap((style) => libraries.map((library) => build(style, libraryFolder(style, library), library))),
  ];
}

/** Every file the items of a build name, by path, with the text the registry ships for it. */
export async function shippedFiles(build: RegistryBuild): Promise<Map<string, string>> {
  const generated = generatedFiles(build.registry, build.tree);
  const files = new Map<string, string>();
  for (const item of build.registry.items)
    for (const file of item.files ?? []) if (!files.has(file.path)) files.set(file.path, await shippedText(file.path, build.tree, generated));
  return files;
}

/** The styles a registry serves, as shadcn lists them in `r/styles/index.json`. */
export const styleIndex = () => STYLES.map((style) => ({ name: styleId(style), label: styleLabel(style) }));

/** Writes the staging folder of a build under `stages` and runs the CLI in it. */
async function writeBuild(build: RegistryBuild, out: string, stages: string): Promise<void> {
  const stage = join(stages, build.folder ? build.folder.replace(/^styles\//, '').replace('/', '-') : 'flat');
  rmSync(stage, { recursive: true, force: true });
  for (const [path, text] of await shippedFiles(build)) {
    mkdirSync(dirname(join(stage, path)), { recursive: true });
    writeFileSync(join(stage, path), text);
  }
  writeFileSync(join(stage, 'registry.json'), `${JSON.stringify(build.registry, null, 2)}\n`);
  const shadcn = join(ROOT, 'node_modules/.bin/shadcn');
  const target = join(out, build.folder);
  try {
    await run(shadcn, ['registry', 'validate', 'registry.json', '--cwd', stage], { cwd: stage });
    await run(shadcn, ['build', 'registry.json', '--output', target, '--cwd', stage], { cwd: stage });
  } catch (error) {
    const { stdout = '', stderr = '' } = error as { stdout?: string; stderr?: string };
    throw new Error(`shadcn failed on the ${build.folder || 'flat'} registry in ${stage}:\n${stdout}${stderr}`);
  }
}

/** How many builds the CLI writes at a time: each is a process of its own. */
const AT_A_TIME = 8;

/**
 * Writes every registry into `out`, which it empties first: the flat one in `out` itself, each
 * style in its folder, each icon library of a style in a folder of that one, and the list of
 * styles. `stages` holds one staging folder per build.
 */
export async function writeRegistries(builds: readonly RegistryBuild[], out: string, stages: string = join(ROOT, GENERATED_DIR, 'registry')): Promise<void> {
  rmSync(out, { recursive: true, force: true });
  // A style's own folder is written before the folders of its icon libraries, which are inside it: the CLI may empty the folder it writes.
  const queue = [...builds];
  const next = async (): Promise<void> => {
    for (let build = queue.shift(); build; build = queue.shift()) await writeBuild(build, out, stages);
  };
  const lucide = queue.filter((build) => build.iconLibrary === DEFAULT_ICON_LIBRARY);
  queue.splice(0, queue.length, ...lucide);
  await Promise.all(Array.from({ length: AT_A_TIME }, next));
  queue.push(...builds.filter((build) => build.iconLibrary !== DEFAULT_ICON_LIBRARY));
  await Promise.all(Array.from({ length: AT_A_TIME }, next));
  writeFileSync(join(out, 'styles/index.json'), `${JSON.stringify(styleIndex(), null, 2)}\n`);
}

export async function buildStaticRegistry(url: string, out: string): Promise<void> {
  const builds = registryBuilds(url);
  const [flat] = builds;
  // The manifest and the generated files of the default style, where they were before the styles.
  for (const file of generatedFiles(flat!.registry, flat!.tree)) {
    mkdirSync(dirname(join(ROOT, file.path)), { recursive: true });
    writeFileSync(join(ROOT, file.path), file.content);
  }
  writeFileSync(join(ROOT, 'registry.json'), `${JSON.stringify(flat!.registry, null, 2)}\n`);

  await writeRegistries(builds, out);
  // Next to /r/, where agents look for it.
  writeFileSync(join(out, '..', 'llms.txt'), agentGuide(flat!.registry, flat!.tree));
  const { registry } = flat!;
  console.log(
    `built ${registry.items.length} items in ${STYLES.length} styles for ${registry.homepage} into ${out}: ${DEFAULT_STYLE} in r/, each style in r/styles/${styleId('<style>' as StyleName)}/, and each of ${DATA_LIBRARIES.join(', ')} in r/styles/${styleId('<style>' as StyleName)}/<library>/`,
  );
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const outFlag = process.argv.indexOf('--out');
  const out = outFlag === -1 ? DEFAULT_OUT : resolve(process.argv[outFlag + 1]!);
  buildStaticRegistry(process.env['T0_REGISTRY_URL'] ?? DEFAULT_REGISTRY_URL, out).catch((error: unknown) => {
    console.error(error instanceof Error ? error.message : String(error));
    process.exit(1);
  });
}
