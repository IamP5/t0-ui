// The registry serves every style in every icon library of shadcn. The sources draw Lucide, and
// `pnpm registry:build` writes each style once more for Tabler, Hugeicons, Phosphor and Remix Icon
// under r/styles/ui-sdk-<style>/<library>/. shadcn's CLI does that rewrite itself for a React
// file, from `iconLibrary` of components.json. It leaves an Angular file as it is, and its
// registry address takes `{style}` and `{name}` only, so here the registry serves the result and
// the `@t0` namespace of an app names the folder. These tests hold what an app that installs from
// such a folder relies on: it gets the same items, every item stays inside the folder, no file that
// upstream draws through its IconPlaceholder still names Lucide, each item asks for the package of
// its library, and what ships compiles, templates included.
import { NgtscProgram, readConfiguration } from '@angular/compiler-cli';
import { mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { check, resolveConfig } from 'prettier';
import ts from 'typescript';
import { beforeAll, describe, expect, it } from 'vitest';

import { scaled } from '../projects/registry/testing/timeouts';
import { registryBuilds, shippedFiles, writeRegistries, type RegistryBuild } from './build-registry';
import { DATA_LIBRARIES, ICON_PACKAGES, packageVersion, type DataLibrary } from './icon-libraries';
import type { IconMap } from './icon-transform';
import {
  DEFAULT_ICON_LIBRARY,
  GENERATED_DIR,
  ICON_MAP,
  LIB_DIR,
  STYLES,
  UI_DIR,
  buildRegistry,
  componentsJson,
  itemUrl,
  libraryFolder,
  namespaceUrl,
  styleFolder,
  withIcons,
  type RegistryItem,
} from './registry-manifest';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const SRC = 'projects/registry/src';
const URL = 'https://t0.example';
const map = JSON.parse(readFileSync(join(ROOT, ICON_MAP), 'utf8')) as IconMap & { lucideOnly: Record<string, unknown> };

const builds = registryBuilds(URL);
const lucide = (style: string) => builds.find((build) => build.folder === styleFolder(style as never))!;
const libraryBuilds = builds.filter((build) => build.iconLibrary !== DEFAULT_ICON_LIBRARY);
const label = (build: RegistryBuild) => build.folder || 'flat';
const item = (build: RegistryBuild, name: string) => build.registry.items.find((entry) => entry.name === name) as RegistryItem;

/** One build per library, each in another style: the files a test reads the text of. */
const SAMPLE: Readonly<Record<DataLibrary, RegistryBuild>> = {
  tabler: libraryBuilds.find((build) => build.style === 'vega' && build.iconLibrary === 'tabler')!,
  hugeicons: libraryBuilds.find((build) => build.style === 'maia' && build.iconLibrary === 'hugeicons')!,
  phosphor: libraryBuilds.find((build) => build.style === 'lyra' && build.iconLibrary === 'phosphor')!,
  remixicon: libraryBuilds.find((build) => build.style === 'nova' && build.iconLibrary === 'remixicon')!,
};
const samples = Object.values(SAMPLE);

let shipped: Map<RegistryBuild, Map<string, string>>;
beforeAll(async () => {
  const read = [...samples, ...samples.map((build) => lucide(build.style))];
  shipped = new Map(await Promise.all(read.map(async (build) => [build, await shippedFiles(build)] as const)));
}, scaled(60_000));

/** The path of a shipped file as icon-map.json names it. */
const mapped = (path: string) => path.slice(SRC.length + 1);
const drawsIcons = (path: string) => path.startsWith(`${SRC}/`) && Object.hasOwn(map.uses, mapped(path));

describe('the registries of the icon libraries', () => {
  it('are one per style and library, each in a folder of the style, after the registries that draw Lucide', () => {
    expect(builds.slice(0, STYLES.length + 1).map((build) => [build.iconLibrary, build.folder])).toEqual([
      ['lucide', ''],
      ...STYLES.map((style) => ['lucide', `styles/ui-sdk-${style}`]),
    ]);
    expect(libraryBuilds.map((build) => [build.style, build.iconLibrary, build.folder])).toEqual(
      STYLES.flatMap((style) => DATA_LIBRARIES.map((library) => [style, library, `styles/ui-sdk-${style}/${library}`])),
    );
    expect(libraryFolder('lyra')).toBe(styleFolder('lyra'));
    expect(libraryFolder('lyra', 'lucide')).toBe(styleFolder('lyra'));
    expect(libraryFolder('lyra', 'phosphor')).toBe('styles/ui-sdk-lyra/phosphor');
  });

  it('hold the items of the style, under the same names, with the same files at the same targets', () => {
    const shape = (build: RegistryBuild) => build.registry.items.map((entry) => [entry.name, entry.type, (entry.files ?? []).map((file) => [file.path, file.type, file.target])]);
    for (const build of libraryBuilds) expect(shape(build), label(build)).toEqual(shape(lucide(build.style)));
  });

  it('name every dependency inside their own folder, at an item the folder has', () => {
    for (const build of libraryBuilds) {
      const names = new Set(build.registry.items.map((entry) => entry.name));
      const prefix = `${URL}/r/${build.folder}/`;
      const wrong = build.registry.items.flatMap((entry) =>
        (entry.registryDependencies ?? []).filter((url) => !url.startsWith(prefix) || !names.has(url.slice(prefix.length, -'.json'.length))).map((url) => `${entry.name}: ${url}`),
      );
      expect(wrong, label(build)).toEqual([]);
    }
    expect(itemUrl(SAMPLE.phosphor.tree, 'button')).toBe(`${URL}/r/styles/ui-sdk-lyra/phosphor/button.json`);
  });

  it('set an app up for their library: components.json names it as shadcn does, and sends @t0 to the folder of the library', () => {
    for (const build of samples) {
      const config = JSON.parse(shipped.get(build)!.get(`${GENERATED_DIR}/init/components.json`)!) as { style: string; iconLibrary: string; registries: Record<string, string> };
      expect(config.iconLibrary, label(build)).toBe(build.iconLibrary);
      expect(config.registries['@t0']).toBe(`${URL}/r/styles/{style}/${build.iconLibrary}/{name}.json`);
      // What the CLI asks for when the app adds @t0/button: the button of the app's style, in the folder of its library.
      expect(config.registries['@t0']!.replace('{style}', config.style).replace('{name}', 'button')).toBe(itemUrl(build.tree, 'button'));
    }
    const config = JSON.parse(componentsJson(URL, 'lyra')) as { iconLibrary: string; registries: Record<string, string> };
    expect(config.iconLibrary).toBe('lucide');
    expect(config.registries['@t0']).toBe(namespaceUrl(URL));
    expect(namespaceUrl(URL, 'lucide')).toBe(`${URL}/r/styles/{style}/{name}.json`);
  });

  it("ask for the package of their library where the Lucide build asks for Lucide's, and for the renderer", () => {
    for (const build of libraryBuilds) {
      const pkg = `${ICON_PACKAGES[build.iconLibrary]}@^${packageVersion(ROOT, ICON_PACKAGES[build.iconLibrary])}`;
      for (const name of ['select', 'dropdown-menu', 'accordion', 'dialog', 'sidebar', 'spinner', 'preview', 'preview-02']) {
        const entry = item(build, name);
        const before = item(lucide(build.style), name);
        expect(before.dependencies!.some((dependency) => dependency.startsWith('@lucide/angular@')), `${label(build)} ${name}`).toBe(true);
        expect(entry.dependencies, `${label(build)} ${name}`).toEqual([...before.dependencies!.filter((dependency) => !dependency.startsWith('@lucide/angular@')), pkg].sort());
        expect([...entry.registryDependencies!].sort(), `${label(build)} ${name}`).toEqual([...new Set([...(before.registryDependencies ?? []), itemUrl(lucide(build.style).tree, 'icon')])].map((url) => url.replace(`/${styleFolder(build.style)}/`, `/${build.folder}/`)).sort());
      }
      // An item that draws no icon asks for the same packages in every library.
      for (const name of ['button', 'utils', 'init', 'index', 'theme']) expect(item(build, name).dependencies, `${label(build)} ${name}`).toEqual(item(lucide(build.style), name).dependencies);
    }
  });

  it('keep Lucide only in the blocks that upstream writes with Lucide itself, which no icon library changes there', () => {
    const blocks = [...new Set(Object.keys(map.lucideOnly).map((path) => path.split('/')[1]!))].sort();
    expect(Object.keys(map.lucideOnly).every((path) => path.startsWith('blocks/'))).toBe(true);
    for (const build of libraryBuilds) {
      const left = build.registry.items.filter((entry) => (entry.dependencies ?? []).some((dependency) => dependency.startsWith('@lucide/angular@'))).map((entry) => entry.name);
      expect(left.sort(), label(build)).toEqual(blocks);
    }
  });

  it('carry the renderer as the icon item, with the declaration that types the text of an SVG file', () => {
    for (const build of [lucide('rhea'), ...samples]) {
      const icon = item(build, 'icon');
      expect(icon.type).toBe('registry:lib');
      expect(icon.files!.map((file) => [file.path, file.target])).toEqual([
        [`${LIB_DIR}/icon.ts`, '@lib/icon.ts'],
        [`${LIB_DIR}/svg.d.ts`, '@lib/svg.d.ts'],
      ]);
      expect(icon.dependencies).toEqual([]);
      expect(build.registry.items.some((entry) => entry.name === 'svg.d' || entry.name === 'svg')).toBe(false);
    }
  });
});

describe('what an icon library ships', () => {
  it('draws no Lucide icon in a file that upstream draws through its IconPlaceholder, and the icons of the library in its place', () => {
    for (const build of samples) {
      const files = [...shipped.get(build)!].filter(([path]) => drawsIcons(path));
      expect(files.length, label(build)).toBe(Object.keys(map.uses).length);
      for (const [path, text] of files) {
        expect(text, `${label(build)} ${path}`).not.toMatch(/@lucide\/angular|\blucide[A-Z]\w*|\bLucide[A-Z]\w*/);
        expect(text, `${label(build)} ${path}`).toContain(`from '@/lib/icon'`);
      }
      // All but the chart, which holds the type of an icon and draws the one its config gives it.
      const importing = files.filter(([, text]) => text.includes(build.iconLibrary === 'hugeicons' ? `from '@hugeicons/core-free-icons'` : `from '${ICON_PACKAGES[build.iconLibrary]}/`));
      expect(files.filter((file) => !importing.includes(file)).map(([path]) => path), label(build)).toEqual([`${UI_DIR}/chart/chart.ts`]);
    }
    const select = (library: DataLibrary) => shipped.get(SAMPLE[library])!.get(`${UI_DIR}/select/select.ts`)!;
    expect(select('tabler')).toContain(`import IconSelector from '@tabler/icons/outline/selector.svg' with { loader: 'text' };`);
    expect(select('tabler')).toContain(`<svg [t0Icon]="IconSelector" `);
    expect(select('hugeicons')).toContain(`import { Tick02Icon, UnfoldMoreIcon } from '@hugeicons/core-free-icons';`);
    expect(select('phosphor')).toContain(`import CaretDownIcon from '@phosphor-icons/core/regular/caret-down.svg' with { loader: 'text' };`);
    expect(select('remixicon')).toContain(`import RiArrowDownSLine from 'remixicon/icons/Arrows/arrow-down-s-line.svg' with { loader: 'text' };`);
    expect(shipped.get(lucide('vega'))!.get(`${UI_DIR}/select/select.ts`)).toContain(`<svg lucideChevronDown `);
  });

  it('is the Lucide build of the style in every other file, byte for byte but for the address of a dependency and the init files', () => {
    for (const build of samples) {
      const before = shipped.get(lucide(build.style))!;
      const changed = [...shipped.get(build)!].filter(([path, text]) => text !== before.get(path)).map(([path]) => path);
      const expected = [...Object.keys(map.uses).map((path) => `${SRC}/${path}`), `${GENERATED_DIR}/init/components.json`, `${GENERATED_DIR}/skill/SKILL.md`];
      expect(changed.filter((path) => !expected.includes(path)), label(build)).toEqual([]);
      expect(changed).toContain(`${GENERATED_DIR}/init/components.json`);
    }
  });

  it('is formatted with the Prettier options of the repo where the icons were rewritten', async () => {
    const options = (await resolveConfig(join(ROOT, UI_DIR, 'x.ts')))!;
    for (const build of samples)
      for (const [path, text] of shipped.get(build)!) if (drawsIcons(path)) expect(await check(text, { ...options, filepath: path }), `${label(build)} ${path}`).toBe(true);
  }, scaled(60_000));

  it('leaves a file of a Lucide build, and a file outside the folders that draw icons, as it is', () => {
    const text = `import { LucideCheck } from '@lucide/angular';\n`;
    expect(withIcons(text, `${UI_DIR}/select/select.ts`, { root: ROOT })).toBe(text);
    expect(withIcons(text, `${UI_DIR}/select/select.ts`, { root: ROOT, iconLibrary: 'lucide' })).toBe(text);
    expect(withIcons(text, `${LIB_DIR}/icons.ts`, { root: ROOT, iconLibrary: 'tabler' })).toBe(text);
    expect(withIcons(text, `${LIB_DIR}/svg.d.ts`, { root: ROOT, iconLibrary: 'tabler' })).toBe(text);
  });

  it('fails on a file that draws a Lucide icon the map has no names for', () => {
    const text = `import { LucideCheck } from '@lucide/angular';\n`;
    expect(() => withIcons(text, `${UI_DIR}/nope/nope.ts`, { root: ROOT, iconLibrary: 'tabler' })).toThrow(/ui\/nope\/nope\.ts/);
  });

  // Angular's compiler reads the templates too, so an icon a template names and its class does not hold fails here.
  it(
    'compiles in every library, templates included',
    () => {
      mkdirSync(join(ROOT, GENERATED_DIR), { recursive: true });
      // Inside the repo, so that an import of a package resolves as it does in the sources.
      const work = mkdtempSync(join(ROOT, GENERATED_DIR, 'icons-'));
      try {
        const config = readConfiguration(join(ROOT, 'projects/docs/tsconfig.app.json'));
        for (const build of samples) {
          const dir = join(work, build.iconLibrary);
          const src = join(dir, SRC);
          const roots: string[] = [];
          for (const [path, text] of shipped.get(build)!) {
            if (!path.startsWith(`${SRC}/`)) continue;
            mkdirSync(dirname(join(dir, path)), { recursive: true });
            writeFileSync(join(dir, path), text);
            if (path.endsWith('.ts')) roots.push(join(dir, path));
          }
          const options = {
            ...config.options,
            noEmit: true,
            strictTemplates: true,
            incremental: false,
            composite: false,
            paths: {
              ...config.options.paths,
              '@/lib/*': [`${src}/lib/*`],
              '@/components/ui/*': [`${src}/ui/*`],
              '@/components/example': [`${src}/components/example`],
              '@/blocks/*': [`${src}/blocks/*`],
              '@/examples/*': [`${src}/examples/*`],
            },
          };
          const program = new NgtscProgram(roots, options, ts.createCompilerHost(options));
          const found = [...program.getTsSyntacticDiagnostics(), ...program.getTsSemanticDiagnostics(), ...program.getNgStructuralDiagnostics(), ...program.getNgSemanticDiagnostics()]
            .filter((diagnostic) => !diagnostic.file?.fileName.includes('/node_modules/'))
            .map((diagnostic) => `${diagnostic.file?.fileName.slice(dir.length + 1) ?? ''}: ${ts.flattenDiagnosticMessageText(diagnostic.messageText, ' ')}`);
          expect(roots.length, label(build)).toBeGreaterThan(200);
          expect(found, label(build)).toEqual([]);
        }
      } finally {
        rmSync(work, { recursive: true, force: true });
      }
    },
    scaled(180_000),
  );
});

describe('the static registry of an icon library', () => {
  const written = [builds[0]!, lucide('lyra'), SAMPLE.phosphor, builds.find((build) => build.style === 'lyra' && build.iconLibrary === 'tabler')!];
  let out: string;
  beforeAll(async () => {
    const work = mkdtempSync(join(tmpdir(), 't0-registry-icons-'));
    out = join(work, 'r');
    await writeRegistries(written, out, join(work, 'stages'));
    return () => rmSync(work, { recursive: true, force: true });
  }, scaled(120_000));

  const items = (folder: string) =>
    readdirSync(join(out, folder))
      .filter((file) => file.endsWith('.json'))
      .sort();

  it('is a folder of the style that holds one file per item, beside the items of the style, which stay', () => {
    const expected = [...builds[0]!.registry.items.map((entry) => `${entry.name}.json`), 'registry.json'].sort();
    expect(items('styles/ui-sdk-lyra')).toEqual(expected);
    expect(items('styles/ui-sdk-lyra/phosphor')).toEqual(expected);
    expect(items('styles/ui-sdk-lyra/tabler')).toEqual(expected);
    expect(readdirSync(join(out, 'styles/ui-sdk-lyra')).filter((entry) => !entry.endsWith('.json')).sort()).toEqual(['phosphor', 'tabler']);
  });

  it('carries in each item the text the library ships and the packages it asks for', () => {
    for (const build of [SAMPLE.phosphor, lucide('lyra')]) {
      for (const name of ['select', 'spinner', 'preview-02', 'init', 'icon']) {
        const entry = JSON.parse(readFileSync(join(out, build.folder, `${name}.json`), 'utf8')) as { dependencies?: string[]; files?: { path: string; content: string }[] };
        for (const file of entry.files ?? []) expect(file.content, `${label(build)} ${file.path}`).toBe(shipped.get(build)!.get(file.path));
        expect(entry.dependencies ?? [], `${label(build)} ${name}`).toEqual(item(build, name).dependencies ?? []);
      }
    }
    const select = readFileSync(join(out, 'styles/ui-sdk-lyra/phosphor/select.json'), 'utf8');
    expect(select).toContain('@phosphor-icons/core/regular/caret-down.svg');
    expect(select).not.toContain('@lucide/angular');
    expect(readFileSync(join(out, 'styles/ui-sdk-lyra/select.json'), 'utf8')).toContain('@lucide/angular');
  });
});

describe('a registry built with no icon library named', () => {
  it('draws Lucide, as the sources do', () => {
    const { tree } = lucide('nova');
    expect(tree.iconLibrary).toBe('lucide');
    const { iconLibrary: _, ...unnamed } = tree;
    expect(JSON.stringify(buildRegistry(unnamed))).toBe(JSON.stringify(lucide('nova').registry));
  });
});
