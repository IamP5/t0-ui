// The text of the two files `init` computes, components.json and src/styles.css, for any preset.
// scripts/registry-manifest.ts writes the static `init` items with it, and scripts/init-preset.ts
// the one that /r/init answers. That one is bundled into a function, so nothing here reads a file.
import { FONT_DEFINITIONS, compileTheme, primaryOverrides, themeToCss, type IconLibrary, type ThemePreset } from '../packages/theme/src';
import { BASE } from '../verification/ui-dir';

/** The library of the flat items and of each style's own folder: shadcn's `DEFAULT_CONFIG.iconLibrary`, and what the sources draw. */
export const DEFAULT_ICON_LIBRARY = 'lucide' satisfies IconLibrary;

/** A style as components.json and the registry folders name it, such as `ui-sdk-rhea`. shadcn's `<base>-<style>`. */
export const styleId = (style: ThemePreset['style']) => `${BASE}-${style}`;

/** Where init puts things in the user's app. components.json's aliases must agree. */
export const APP_LAYOUT = {
  css: 'src/styles.css',
  stylesDir: 'src/styles',
  aliases: {
    components: '@/app/components',
    ui: '@/app/components/ui',
    lib: '@/app/lib',
    hooks: '@/app/hooks',
    utils: '@/app/lib/utils',
  },
  libDir: 'src/app/lib',
} as const;

export const STYLESHEETS = ['motion', 'typeset'] as const;

/**
 * The CLI dedupes an `@import` only when its text matches exactly, so init writes the same string.
 * It appends imports after the existing ones, so it cannot put layer.css first. Init does that.
 */
export const stylesheetImport = (name: string) => `@import "./styles/${name}.css"`;

/**
 * The `@t0` namespace of an app. The CLI writes the app's `style` for `{style}`, so `@t0/button`
 * is the button of the style components.json names, and changing that one value changes the style
 * of everything installed afterwards.
 */
export const namespaceUrl = (url: string, library: IconLibrary = DEFAULT_ICON_LIBRARY) =>
  library === DEFAULT_ICON_LIBRARY ? `${url}/r/styles/{style}/{name}.json` : `${url}/r/styles/{style}/${library}/{name}.json`;

/**
 * `style` is shadcn's name of the base and the style, such as `ui-sdk-rhea`, as in a shadcn project.
 * `iconLibrary` is shadcn's key too. The CLI reads it to rewrite the icons of a React file and
 * leaves an Angular file as it is, so the `@t0` namespace names the folder of the library as well.
 * shadcn's `registry:base` item gives components.json the base color, the menu color and the menu
 * accent of its preset (buildRegistryBase of apps/v4/registry/config.ts), and so does this.
 */
export function presetComponentsJson(url: string, preset: ThemePreset): string {
  const { style, iconLibrary, baseColor, menuColor, menuAccent } = preset;
  return `${JSON.stringify(
    {
      $schema: 'https://ui.shadcn.com/schema.json',
      style: styleId(style),
      rsc: false,
      tsx: true,
      tailwind: { config: '', css: APP_LAYOUT.css, baseColor, cssVariables: true },
      aliases: APP_LAYOUT.aliases,
      iconLibrary,
      menuColor,
      menuAccent,
      registries: { '@t0': namespaceUrl(url, iconLibrary) },
    },
    null,
    2,
  )}\n`;
}

/**
 * The fontsource packages of a preset's fonts: what shadcn's `registry:base` item installs through
 * its `font-<name>` and `font-heading-<name>` dependencies. A heading font that is the body font
 * is the body font's, as `buildRegistryBase` of apps/v4/registry/config.ts reads it.
 */
export function fontPackages(preset: ThemePreset): string[] {
  const heading = preset.fontHeading === 'inherit' ? [] : [FONT_DEFINITIONS[preset.fontHeading].package];
  return [...new Set([FONT_DEFINITIONS[preset.font].package, ...heading])];
}

/**
 * `@ui-sdk/core/layer.css` declares the layer order, so it must come before Tailwind. The fonts are
 * imported after the other imports, where the CLI puts the `@import` of a font item.
 */
export function presetStylesheet(preset: ThemePreset, primary: string | null = null): string {
  return [
    `@import "@ui-sdk/core/layer.css";`,
    `@import "tailwindcss";`,
    ...STYLESHEETS.map((s) => `${stylesheetImport(s)};`),
    ...fontPackages(preset).map((name) => `@import "${name}";`),
    '',
    themeToCss(compileTheme(preset, primaryOverrides(primary))),
  ].join('\n');
}
