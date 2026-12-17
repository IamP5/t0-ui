// The function that answers /r/init?preset=<code>, from its source and as scripts/build-init-function.ts bundles it.
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { describe, expect, it } from 'vitest';

import { DEFAULT_PRESET, STYLE_PRESETS, compileTheme, encodePreset, primaryOverrides, themeToCss, type ThemePreset } from '../packages/theme/src';
import { registryBuilds, shippedFiles } from './build-registry';
import { buildInitFunction } from './build-init-function';
import { answerInit, type BuiltItem, type InitSource } from './init-preset';

const URL_ = 'https://t0.example';
const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');

/** The flat init item with its contents, as `shadcn build` writes r/init.json. */
async function source(): Promise<InitSource> {
  const [flat] = registryBuilds(URL_, ROOT, []);
  const item = flat!.registry.items.find(({ name }) => name === 'init')!;
  const texts = await shippedFiles({ ...flat!, registry: { ...flat!.registry, items: [item] } });
  return { url: URL_, init: { ...item, files: item.files!.map((file) => ({ ...file, content: texts.get(file.path)! })) } };
}
const from = await source();

const ask = (query: string) => answerInit(from, new Request(`${URL_}/r/init${query}`));
const itemOf = async (preset: ThemePreset, primary = '') => (await ask(`?preset=${encodePreset(preset)}${primary}`).json()) as BuiltItem;
const fileOf = (item: BuiltItem, target: string) => item.files!.find((file) => file.target === target)!.content!;

describe('/r/init', () => {
  it('answers the default preset with the static init, but for the description', async () => {
    const { description, ...item } = await itemOf(DEFAULT_PRESET);
    const { description: _, ...fixed } = from.init;
    expect(description).toContain('your preset');
    expect(item).toEqual(JSON.parse(JSON.stringify(fixed)));
  });

  it('gives an app the style, the icon library, the theme and the fonts of the code', async () => {
    const preset: ThemePreset = { ...STYLE_PRESETS.sera, iconLibrary: 'phosphor', accent: 'blue', chartColor: 'blue', menuColor: 'inverted', motion: 'subtle' };
    const item = await itemOf(preset);
    expect(JSON.parse(fileOf(item, '~/components.json'))).toMatchObject({
      style: 'ui-sdk-sera',
      tailwind: { baseColor: 'taupe' },
      iconLibrary: 'phosphor',
      menuColor: 'inverted',
      registries: { '@t0': `${URL_}/r/styles/{style}/phosphor/{name}.json` },
    });
    const css = fileOf(item, '~/src/styles.css');
    expect(css).toContain(themeToCss(compileTheme(preset)));
    const fonts = ['@fontsource-variable/noto-sans', '@fontsource-variable/playfair-display'];
    for (const font of fonts) expect(css).toContain(`@import "${font}";`);
    expect(item.dependencies).toEqual(expect.arrayContaining(fonts));
    expect(item.dependencies).not.toContain('@fontsource-variable/inter');
    // The rest of the item is the static one.
    for (const target of ['~/src/styles/motion.css', '~/src/app/lib/utils.ts']) expect(fileOf(item, target)).toBe(fileOf(from.init, target));
  });

  it('takes the custom primary of the create page beside the code', async () => {
    const css = fileOf(await itemOf(DEFAULT_PRESET, '&primary=0.6+0.2+30'), '~/src/styles.css');
    expect(css).toContain(themeToCss(compileTheme(DEFAULT_PRESET, primaryOverrides('oklch(0.6 0.2 30)'))));
  });

  it('refuses what is no code or no color with a message the CLI prints', async () => {
    for (const query of ['', '?preset=', '?preset=zz!', `?preset=${encodePreset(DEFAULT_PRESET)}&primary=red;}`]) {
      const response = ask(query);
      expect(response.status, query).toBe(400);
      expect(response.headers.get('cache-control')).toBe('no-store');
      expect(await response.json()).toMatchObject({ error: 'invalid_preset', message: expect.any(String) });
    }
  });

  it('is one file that runs where no package is installed, and answers as its source does', async () => {
    const out = mkdtempSync(join(tmpdir(), 't0-init-'));
    try {
      const file = await buildInitFunction(from, out);
      const { GET } = (await import(/* @vite-ignore */ pathToFileURL(file).href)) as { GET(request: Request): Response };
      const query = `?preset=${encodePreset(STYLE_PRESETS.lyra)}&primary=0.6+0.2+30`;
      expect(await GET(new Request(`${URL_}/r/init${query}`)).json()).toEqual(await ask(query).json());
    } finally {
      rmSync(out, { recursive: true, force: true });
    }
  });
});
