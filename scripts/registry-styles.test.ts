// The registry serves every style. `pnpm registry:build` writes one registry per style under
// r/styles/ui-sdk-<style>/, as shadcn does, and the default style once more in r/ itself. These
// tests hold what a person who installs from either place relies on: the flat registry is the
// default style's folder, every item of a folder stays inside that folder, no item names the
// generated tree a component was read from, and what ships is the look of the style and nothing
// of the `cn-*` names it was written with.
import { mkdtempSync, readFileSync, readdirSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { check, format, resolveConfig } from 'prettier';
import { beforeAll, describe, expect, it } from 'vitest';

import { scaled } from '../projects/registry/testing/timeouts';
import { DEFAULT_PRESET, SHADCN_PRESET } from '../packages/theme/src';
import { BASE, SITE_STYLE, SOURCE_UI_DIR, TREES_DIR } from '../verification/ui-dir';
import { registryBuilds, shippedFiles, styleIndex, writeRegistries, type RegistryBuild } from './build-registry';
import {
  DEFAULT_STYLE,
  STYLES,
  UI_DIR,
  buildRegistry,
  componentsJson,
  itemUrl,
  namespaceUrl,
  presetOf,
  styleFolder,
  styleId,
  type RegistryItem,
  type SourceTree,
} from './registry-manifest';
import { treeUiDir } from './styles';
import { ensureTrees } from './style-trees';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const URL = 'https://t0.example';
// The registries that draw Lucide. scripts/registry-icons.test.ts holds those of the other icon libraries.
const builds = registryBuilds(URL, ROOT, []);
const [flat, ...styled] = builds as [RegistryBuild, ...RegistryBuild[]];
const of = (style: string) => styled.find((build) => build.style === style)!;
const label = (build: RegistryBuild) => build.folder || 'flat';

/** `text` with every address of the default style's folder written as the flat address. */
const flattened = (text: string) => text.split(`${URL}/r/${styleFolder(DEFAULT_STYLE)}/`).join(`${URL}/r/`);

let shipped: Map<RegistryBuild, Map<string, string>>;
beforeAll(async () => {
  shipped = new Map(await Promise.all(builds.map(async (build) => [build, await shippedFiles(build)] as const)));
}, scaled(60_000));

describe('the names of a style', () => {
  it("are shadcn's: the base, a dash and the style, with t0 as the default", () => {
    expect(BASE).toBe('ui-sdk');
    expect(DEFAULT_STYLE).toBe('t0');
    // The docs app draws what a setup with no style asked for installs.
    expect(SITE_STYLE).toBe(DEFAULT_STYLE);
    expect(styleId('rhea')).toBe('ui-sdk-rhea');
    expect(styleFolder('nova')).toBe('styles/ui-sdk-nova');
    expect(styleIndex()).toEqual(STYLES.map((style) => ({ name: `ui-sdk-${style}`, label: style === 't0' ? 't0' : `${style[0]!.toUpperCase()}${style.slice(1)}` })));
  });

  it('address an item in the flat registry or in the folder of the style', () => {
    expect(itemUrl({ url: URL }, 'button')).toBe(`${URL}/r/button.json`);
    expect(itemUrl({ url: URL, style: 'nova' }, 'button')).toBe(`${URL}/r/button.json`);
    expect(itemUrl({ url: URL, style: 'nova', folder: 'style' }, 'button')).toBe(`${URL}/r/styles/ui-sdk-nova/button.json`);
    expect(itemUrl({ url: URL, folder: 'style' }, 'button')).toBe(`${URL}/r/styles/ui-sdk-t0/button.json`);
  });

  it('are what components.json holds, and the @t0 namespace follows the style of the app', () => {
    const config = JSON.parse(componentsJson(URL, 'nova')) as { style: string; registries: Record<string, string> };
    expect(config.style).toBe('ui-sdk-nova');
    expect(config.registries).toEqual({ '@t0': `${URL}/r/styles/{style}/{name}.json` });
    expect(namespaceUrl(URL).replace('{style}', config.style).replace('{name}', 'button')).toBe(itemUrl({ url: URL, style: 'nova', folder: 'style' }, 'button'));
    expect(JSON.parse(componentsJson(URL)).style).toBe('ui-sdk-t0');
    // The menu options of the preset the init writes, as shadcn's base item names them.
    expect(JSON.parse(componentsJson(URL))).toMatchObject({ menuColor: 'default-translucent', menuAccent: 'subtle' });
    expect(JSON.parse(componentsJson(URL, 'rhea'))).toMatchObject({ menuColor: 'default', menuAccent: 'subtle' });
  });
});

describe('the registries of this repo', () => {
  it('are the flat one and one per style', () => {
    expect(builds.map((build) => [build.style, build.folder])).toEqual([['t0', ''], ...STYLES.map((style) => [style, `styles/ui-sdk-${style}`])]);
  });

  it('hold the same items under the same names, with the same files at the same targets', () => {
    const shape = (build: RegistryBuild) => build.registry.items.map((item) => [item.name, item.type, (item.files ?? []).map((file) => [file.path, file.type, file.target])]);
    for (const build of styled) expect(shape(build), label(build)).toEqual(shape(flat));
  });

  it('have a flat registry that is the folder of the default style, item for item, but for the address of a dependency', () => {
    const own = of(DEFAULT_STYLE);
    expect(JSON.stringify(own.registry)).not.toBe(JSON.stringify(flat.registry));
    expect(flattened(JSON.stringify(own.registry))).toBe(JSON.stringify(flat.registry));
    expect([...shipped.get(own)!].map(([path, text]) => [path, flattened(text)])).toEqual([...shipped.get(flat)!]);
  });

  it('name every dependency inside their own folder, at an item the folder has', () => {
    for (const build of builds) {
      const names = new Set(build.registry.items.map((item) => item.name));
      const prefix = `${URL}/r/${build.folder ? `${build.folder}/` : ''}`;
      const wrong = build.registry.items.flatMap((item) =>
        (item.registryDependencies ?? []).filter((url) => !url.startsWith(prefix) || !names.has(url.slice(prefix.length, -'.json'.length))).map((url) => `${item.name}: ${url}`),
      );
      expect(wrong, label(build)).toEqual([]);
    }
  });

  it('would name a dependency that leaves the folder', () => {
    const stray = { ...of('nova').tree, folder: 'flat' as const };
    const button = buildRegistry(stray).items.find((item) => item.name === 'button')!;
    expect(button.registryDependencies).toEqual([`${URL}/r/utils.json`]);
    expect(button.registryDependencies!.every((url) => url.startsWith(`${URL}/r/styles/ui-sdk-nova/`))).toBe(false);
  });

  it('leak no tree: every path is where the file is written, and no shipped text names a tree folder', () => {
    for (const build of builds) {
      for (const item of build.registry.items)
        for (const file of item.files ?? []) {
          expect(file.path.startsWith(`${TREES_DIR}/`), `${label(build)} ${item.name} ${file.path}`).toBe(false);
          expect(`${file.path} ${file.target}`, `${label(build)} ${item.name}`).not.toMatch(/ui-sdk-|registry\/styles\//);
          if (item.type === 'registry:ui') {
            expect(file.path.startsWith(`${SOURCE_UI_DIR}/${item.name}/`), file.path).toBe(true);
            expect(file.target).toBe(`@ui/${file.path.slice(SOURCE_UI_DIR.length + 1)}`);
          }
        }
      for (const [path, text] of shipped.get(build)!) expect(text.includes(TREES_DIR), `${label(build)} ${path}`).toBe(false);
    }
    expect(UI_DIR).toBe(SOURCE_UI_DIR);
  });

  it("set an app up in their own style: init writes the style's name and the style's theme", () => {
    for (const build of builds) {
      const files = shipped.get(build)!;
      const config = JSON.parse(files.get('scripts/.generated/init/components.json')!) as { style: string; registries: Record<string, string> };
      expect(config.style, label(build)).toBe(styleId(build.style));
      expect(config.registries['@t0']).toBe(namespaceUrl(URL));
      expect(build.registry.items.find((item) => item.name === 'init')!.files!.map((file) => file.target)).toContain('~/components.json');
    }
    // HOOK (styles, phase 2): each of shadcn's styles has shadcn's default preset, and t0 its own.
    for (const style of STYLES) expect(presetOf(style)).toBe(style === 't0' ? DEFAULT_PRESET : SHADCN_PRESET);
  });

  it("carry shadcn's index item of the style, which installs what every component needs and extends nothing of shadcn's", () => {
    for (const build of builds) {
      const index = build.registry.items[0] as RegistryItem;
      expect([index.name, index.type, index.extends, index.title], label(build)).toEqual(['index', 'registry:style', 'none', styleId(build.style)]);
      expect(index.registryDependencies).toEqual(['motion', 'typeset', 'utils'].map((name) => itemUrl(build.tree, name)));
      expect(index.files).toBeUndefined();
    }
  });
});

describe('what a style ships', () => {
  const uiFiles = (build: RegistryBuild) => [...shipped.get(build)!].filter(([path]) => path.startsWith(`${UI_DIR}/`) && path.endsWith('.ts'));

  // shadcn's registry ships the two hooks of the menu color too, for its CLI to rewrite. Here they stay classes: scripts/style-transform.ts.
  const MENUS = ['combobox', 'context-menu', 'dropdown-menu', 'mention-input', 'menubar', 'morph-select', 'select'].map((name) => `${UI_DIR}/${name}/${name}.ts`);

  it('has no cn-* name left in any component but the hooks of the menu color, and keeps the imports the CLI rewrites', () => {
    for (const build of styled) {
      const files = uiFiles(build);
      expect(files.length).toBeGreaterThan(60);
      for (const [path, text] of files) {
        const names = [...new Set(text.match(/(?<![\w-])cn-[a-z][\w-]*/g) ?? [])].sort();
        expect(names, `${label(build)} ${path}`).toEqual(MENUS.includes(path) ? ['cn-menu-target', 'cn-menu-translucent'] : []);
        expect(text, `${label(build)} ${path}`).not.toMatch(/from '\.\.\//);
      }
      expect(shipped.get(build)!.get(`${UI_DIR}/dialog/dialog.ts`)).toContain(`from '@/components/ui/button/button'`);
    }
  });

  it('is formatted with the Prettier options of the repo', async () => {
    const options = (await resolveConfig(join(ROOT, UI_DIR, 'x.ts')))!;
    expect(options).toMatchObject({ printWidth: 100, singleQuote: true });
    for (const build of styled) for (const [path, text] of uiFiles(build)) expect(await check(text, { ...options, filepath: path }), `${label(build)} ${path}`).toBe(true);
  }, scaled(30_000));

  it('is the look of that style: a component differs from style to style, and what is not a component does not', () => {
    const button = (style: string) => shipped.get(of(style))!.get(`${UI_DIR}/button/button.ts`)!;
    expect(new Set(STYLES.map(button)).size).toBe(STYLES.length);
    for (const build of styled) {
      for (const [path, text] of shipped.get(build)!) {
        if (path.startsWith(`${UI_DIR}/`) || path.startsWith('scripts/.generated/')) continue;
        expect(text, `${label(build)} ${path}`).toBe(readFileSync(join(ROOT, path), 'utf8'));
        // It ships as it is written, so it may hold no name that only a style file can write out.
        expect(text.match(/(?<![\w-])cn-[a-z][\w-]*/g) ?? [], `${label(build)} ${path}`).toEqual([]);
      }
    }
  });

  // It formats every file of one tree: 3.7 and 4.1 s alone at load 6 to 10 on 2026-12-14, which the 5 s
  // of vitest did not hold under load.
  it('is, for nova, the tree the docs draw and the invariant holds, formatted and nothing else', async () => {
    ensureTrees();
    const options = (await resolveConfig(join(ROOT, UI_DIR, 'x.ts')))!;
    for (const [path, text] of uiFiles(of('nova'))) {
      const tree = readFileSync(join(ROOT, treeUiDir('nova'), path.slice(UI_DIR.length + 1)), 'utf8');
      expect(text, path).toBe(await format(tree, { ...options, filepath: path }));
    }
  }, scaled(30_000));
});

describe('the static registry', () => {
  let out: string;
  let stages: string;
  beforeAll(async () => {
    const work = mkdtempSync(join(tmpdir(), 't0-registry-'));
    out = join(work, 'r');
    stages = join(work, 'stages');
    await writeRegistries(builds, out, stages);
    return () => rmSync(work, { recursive: true, force: true });
  }, scaled(120_000));

  const items = (folder: string) =>
    readdirSync(join(out, folder))
      .filter((file) => file.endsWith('.json'))
      .sort();
  const read = (path: string) => readFileSync(join(out, path), 'utf8');

  it('has one file per item and a registry.json in r/ and in the folder of every style, and the list of styles', () => {
    const expected = [...flat.registry.items.map((item) => `${item.name}.json`), 'registry.json'].sort();
    expect(items('')).toEqual(expected);
    expect(readdirSync(join(out, 'styles')).sort()).toEqual(['index.json', ...STYLES.map(styleId)].sort());
    for (const style of STYLES) expect(items(styleFolder(style)), style).toEqual(expected);
    expect(JSON.parse(read('styles/index.json'))).toEqual(styleIndex());
  });

  it('serves in r/ the files of the default style, byte for byte but for the address of a dependency', () => {
    for (const file of items('')) expect(flattened(read(`${styleFolder(DEFAULT_STYLE)}/${file}`)), file).toBe(read(file));
    expect(read(`${styleFolder(DEFAULT_STYLE)}/button.json`)).not.toBe(read('button.json'));
    expect(read(`${styleFolder('nova')}/button.json`)).not.toBe(flattened(read(`${styleFolder(DEFAULT_STYLE)}/button.json`)));
  });

  it('carries in each item the text the style ships, at the path of the source and the target of the app', () => {
    for (const build of builds) {
      for (const name of ['button', 'dialog', 'dashboard-01', 'init', 'utils', 'theme', 'skill']) {
        const item = JSON.parse(read(join(build.folder, `${name}.json`))) as { files?: { path: string; target: string; content: string }[] };
        for (const file of item.files ?? []) {
          expect(file.content, `${label(build)} ${file.path}`).toBe(shipped.get(build)!.get(file.path));
          expect(file.path).not.toMatch(/ui-sdk-/);
        }
      }
      const button = JSON.parse(read(join(build.folder, 'button.json'))) as { files: { path: string; target: string }[]; registryDependencies: string[] };
      expect(button.files.map((file) => [file.path, file.target])).toEqual([[`${SOURCE_UI_DIR}/button/button.ts`, '@ui/button/button.ts']]);
      expect(button.registryDependencies).toEqual([itemUrl(build.tree, 'utils')]);
      expect(JSON.parse(read(join(build.folder, 'registry.json'))).homepage).toBe(URL);
    }
  });

  it('names no tree folder and no staging folder in any file', () => {
    const files = (readdirSync(out, { recursive: true }) as string[]).filter((path) => path.endsWith('.json'));
    expect(files.length).toBe((STYLES.length + 1) * (flat.registry.items.length + 1) + 1);
    for (const path of files) {
      const text = read(path);
      expect(text.includes(TREES_DIR), path).toBe(false);
      expect(text.includes(stages), path).toBe(false);
    }
  });

  it('leaves in a staging folder the manifest of the build, which is what the CLI read', () => {
    for (const build of builds) {
      const stage = join(stages, build.folder ? styleId(build.style) : 'flat');
      expect(JSON.parse(readFileSync(join(stage, 'registry.json'), 'utf8')), label(build)).toEqual(JSON.parse(JSON.stringify(build.registry)));
    }
  });
});

describe('a registry built for one style', () => {
  it('defaults to the flat registry of the default style', () => {
    const tree: SourceTree = { root: ROOT, url: URL, versions: flat.tree.versions };
    expect(JSON.stringify(buildRegistry(tree))).toBe(JSON.stringify(flat.registry));
  });
});
