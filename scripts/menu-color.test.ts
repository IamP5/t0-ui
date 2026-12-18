// The menu color of a preset, from the classes of the parts to the stylesheets that draw them.
// shadcn's CLI rewrites `cn-menu-target` and `cn-menu-translucent` when it adds a React part
// (`transformMenu` of @shadcn/registry). Here the two stay classes, and three stylesheets give
// them their meaning: the theme of an app (`themeToCss`), the style files, and the stylesheets
// the preview of the create page compiles from those.
import { readFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import postcss from 'postcss';
import { describe, expect, it } from 'vitest';

import { MENU_TARGET_CLASS, MENU_TRANSLUCENT_CLASS, MENU_TRANSLUCENT_TOKENS, compileTheme, themeToCss } from '../packages/theme/src/theme/compile';
import { DEFAULT_PRESET, MENU_COLORS } from '../packages/theme/src/theme/preset';
import { scaled } from '../projects/registry/testing/timeouts';
import { TRANSLUCENT_GATE, compileStyle, gated } from './create-preview';
import { KEPT } from './style-transform';
import type { PatchFile } from './style-patches';
import { STYLES, createStyleMap, styleCssPath } from './styles';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const read = (path: string) => readFileSync(join(ROOT, path), 'utf8');

// The constant `T` of node_modules/.pnpm/@shadcn+registry@0.3.1/node_modules/@shadcn/registry/dist/chunk-WEOWLCYM.js,
// the classes its `transformMenu` writes on a translucent menu.
const SHADCN_TRANSLUCENT =
  'animate-none! relative bg-popover/70 before:pointer-events-none before:absolute before:inset-0 before:-z-1 before:rounded-[inherit] before:backdrop-blur-2xl before:backdrop-saturate-150 **:data-[slot$=-item]:focus:bg-foreground/10 **:data-[slot$=-item]:data-highlighted:bg-foreground/10 **:data-[slot$=-separator]:bg-foreground/5 **:data-[slot$=-trigger]:focus:bg-foreground/10 **:data-[slot$=-trigger]:aria-expanded:bg-foreground/10! **:data-[variant=destructive]:focus:bg-foreground/10! **:data-[variant=destructive]:text-accent-foreground! **:data-[variant=destructive]:**:text-accent-foreground!';

describe('the menu color', () => {
  it('keeps exactly the two hooks of the menu color as classes', () => {
    expect([...KEPT].sort()).toEqual([MENU_TARGET_CLASS, MENU_TRANSLUCENT_CLASS]);
    expect([MENU_TARGET_CLASS, MENU_TRANSLUCENT_CLASS]).toEqual(['cn-menu-target', 'cn-menu-translucent']);
  });

  it("draws a translucent menu with shadcn's classes, but for the one a patch gives a reason for", () => {
    const patches = (JSON.parse(read('projects/registry/style-patches.json')) as PatchFile).patches.filter((patch) => patch.name === MENU_TRANSLUCENT_CLASS);
    expect(patches).toHaveLength(1);
    expect(patches[0]).toMatchObject({ kind: 'tokens', remove: ['animate-none!'], add: ['transition-none!'] });
    expect(MENU_TRANSLUCENT_TOKENS.join(' ')).toBe(SHADCN_TRANSLUCENT.replace('animate-none!', 'transition-none!'));
  });

  it('has the same rule in the theme of an app and in every style file', () => {
    for (const style of STYLES) expect(createStyleMap(read(styleCssPath(style))).get(MENU_TRANSLUCENT_CLASS), style).toEqual([...MENU_TRANSLUCENT_TOKENS]);
  });

  it('writes a rule for a hook only in the theme of a menu color that draws it', () => {
    const selectors = (css: string) => {
      const found = new Set<string>();
      postcss.parse(css).walkRules((rule) => {
        for (const hook of KEPT) if (rule.selector.includes(hook)) found.add(hook);
      });
      return [...found].sort();
    };
    const of = Object.fromEntries(MENU_COLORS.map((menuColor) => [menuColor, selectors(themeToCss(compileTheme({ ...DEFAULT_PRESET, menuColor })))]));
    expect(of).toEqual({
      default: [],
      inverted: ['cn-menu-target'],
      'default-translucent': ['cn-menu-translucent'],
      'inverted-translucent': ['cn-menu-target', 'cn-menu-translucent'],
    });
    expect(read('projects/registry/src/styles/theme.css')).not.toContain('cn-menu');
  });

  it('draws the menus of the docs app as the default preset does, and leaves the preview of the create page its own', () => {
    expect(DEFAULT_PRESET.menuColor).toBe('default-translucent');
    const rules: string[] = [];
    postcss.parse(read('projects/docs/src/content.css')).walkRules((rule) => {
      if (rule.selector.includes('cn-menu')) rules.push(`${rule.selector} { ${rule.nodes.join(';')} }`);
    });
    expect(rules).toEqual([`.${MENU_TRANSLUCENT_CLASS}:where(:not([data-menu-color] *)) { @apply ${MENU_TRANSLUCENT_TOKENS.join(' ')} }`]);
  });
});

describe('the menu color in the preview of the create page', () => {
  it('holds every rule of a translucent menu under the gate, at the weight it had', () => {
    expect(gated('.style-x .cn-menu-translucent{a:b}.style-x .cn-menu-translucent:before{c:d}:is(.style-x .cn-menu-translucent *)[data-slot$=-item]:focus{e:f}')).toBe(
      `.style-x .cn-menu-translucent${TRANSLUCENT_GATE}{a:b}.style-x .cn-menu-translucent${TRANSLUCENT_GATE}:before{c:d}:is(.style-x .cn-menu-translucent${TRANSLUCENT_GATE} *)[data-slot$=-item]:focus{e:f}`,
    );
    // Another name that starts the same is left.
    expect(gated('.cn-menu-translucent-aria{a:b}')).toBe('.cn-menu-translucent-aria{a:b}');
    expect(TRANSLUCENT_GATE).toBe(':where([data-menu-color$=translucent] *)');
  });

  it(
    'compiles no rule of a translucent menu that holds outside the gate',
    async () => {
      const css = await compileStyle('rhea', ROOT);
      const selectors: string[] = [];
      postcss.parse(css).walkRules((rule) => {
        if (rule.selector.includes(MENU_TRANSLUCENT_CLASS)) selectors.push(rule.selector);
      });
      expect(selectors.length).toBeGreaterThan(8);
      expect(selectors.filter((selector) => !selector.includes(`.${MENU_TRANSLUCENT_CLASS}${TRANSLUCENT_GATE}`))).toEqual([]);
      expect(css).toContain('backdrop-filter');
    },
    scaled(60_000),
  );
});
