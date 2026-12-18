import { describe, expect, it } from 'vitest';

import { CHART_TOKENS, COLOR_TOKENS, MENU_TRANSLUCENT_TOKENS, THEME_VARS, compileTheme, themeToCss } from './compile';
import { CONTRAST_PAIRS, contrastIssues, contrastRatio } from './contrast';
import { PALETTES } from './palette-data';
import { ACCENTS, BASE_COLORS, CHART_COLORS, DEFAULT_PRESET, SHADCN_PRESET, FONT_DEFINITIONS, MENU_COLORS, type Font, type ThemePreset } from './preset';

const presets: ThemePreset[] = BASE_COLORS.flatMap((baseColor) =>
  ACCENTS.map((accent) => ({ ...DEFAULT_PRESET, baseColor, accent })),
);

describe('compileTheme', () => {
  it.each(presets.map((p) => [`${p.baseColor}/${p.accent}`, p] as const))(
    '%s sets every token in light and dark',
    (_, preset) => {
      const { theme, light, dark } = compileTheme(preset);
      expect(Object.keys(light).sort()).toEqual([...COLOR_TOKENS, 'radius'].sort());
      expect(Object.keys(dark).sort()).toEqual([...COLOR_TOKENS].sort());
      expect(Object.keys(theme).sort()).toEqual(THEME_VARS.filter((name) => name !== 'font-serif').sort());
      for (const value of [
        ...Object.values(light),
        ...Object.values(dark),
        ...Object.values(theme),
      ]) {
        expect(value).toMatch(/\S/);
      }
    },
  );

  it('lets an accent change the primary color', () => {
    const neutral = compileTheme(DEFAULT_PRESET);
    const blue = compileTheme({ ...DEFAULT_PRESET, accent: 'blue' });
    expect(blue.light.primary).not.toBe(neutral.light.primary);
    expect(blue.light.background).toBe(neutral.light.background);
  });

  // shadcn's buildRegistryTheme of apps/v4/registry/config.ts: "Apply chart color override".
  it('draws the charts in the chart color, whatever the accent is', () => {
    const charts = (compiled: ReturnType<typeof compileTheme>, mode: 'light' | 'dark') => CHART_TOKENS.map((token) => compiled[mode][token]);
    const of = (name: keyof typeof PALETTES, mode: 'light' | 'dark') => CHART_TOKENS.map((token) => PALETTES[name][mode][token]);
    for (const mode of ['light', 'dark'] as const) {
      // `base` is the base color's own charts, also under an accent, which has charts of its own.
      expect(charts(compileTheme({ ...DEFAULT_PRESET, baseColor: 'stone' }), mode)).toEqual(of('stone', mode));
      expect(charts(compileTheme({ ...DEFAULT_PRESET, baseColor: 'stone', accent: 'blue' }), mode)).toEqual(of('stone', mode));
      expect(charts(compileTheme({ ...DEFAULT_PRESET, chartColor: 'emerald' }), mode)).toEqual(of('emerald', mode));
      expect(charts(compileTheme({ ...DEFAULT_PRESET, accent: 'blue', chartColor: 'emerald' }), mode)).toEqual(of('emerald', mode));
    }
    // Nothing else follows the chart color.
    const { light, dark } = compileTheme({ ...DEFAULT_PRESET, chartColor: 'emerald' });
    const plain = compileTheme(DEFAULT_PRESET);
    const rest = (colors: Record<string, string>) => Object.fromEntries(Object.entries(colors).filter(([token]) => !(CHART_TOKENS as readonly string[]).includes(token)));
    expect(rest(light)).toEqual(rest(plain.light));
    expect(rest(dark)).toEqual(rest(plain.dark));
    for (const chartColor of CHART_COLORS) expect(charts(compileTheme({ ...DEFAULT_PRESET, chartColor }), 'light').every((value) => /^oklch\(/.test(value))).toBe(true);
  });

  // The same function: "Apply menu accent transformation".
  it('makes the accent the primary for a bold menu accent, in light and dark, and leaves the sidebar accent', () => {
    for (const accent of ['base', 'violet'] as const) {
      const subtle = compileTheme({ ...DEFAULT_PRESET, accent });
      const bold = compileTheme({ ...DEFAULT_PRESET, accent, menuAccent: 'bold' });
      for (const mode of ['light', 'dark'] as const) {
        expect(bold[mode].accent).toBe(subtle[mode].primary);
        expect(bold[mode]['accent-foreground']).toBe(subtle[mode]['primary-foreground']);
        expect({ ...bold[mode], accent: '', 'accent-foreground': '' }).toEqual({ ...subtle[mode], accent: '', 'accent-foreground': '' });
      }
      expect(subtle.light.accent).not.toBe(subtle.light.primary);
    }
    // An overridden primary is the accent too, and an overridden accent stays.
    const custom = compileTheme({ ...DEFAULT_PRESET, menuAccent: 'bold' }, { light: { primary: 'red', 'primary-foreground': 'white' }, dark: { accent: 'green' } });
    expect(custom.light.accent).toBe('red');
    expect(custom.light['accent-foreground']).toBe('white');
    expect(custom.dark.accent).toBe('green');
  });

  it('names the menu color for the stylesheet', () => {
    for (const menuColor of MENU_COLORS) expect(compileTheme({ ...DEFAULT_PRESET, menuColor }).menuColor).toBe(menuColor);
  });

  it('maps radius, fonts, shadow and tracking', () => {
    const compiled = compileTheme({
      ...DEFAULT_PRESET,
      radius: 'none',
      font: 'inter',
      fontHeading: 'playfair-display',
      shadow: 'none',
      tracking: 'tight',
    });
    expect(compiled.light.radius).toBe('0');
    expect(compiled.theme['font-sans']).toBe(FONT_DEFINITIONS.inter.stack);
    expect(compiled.theme['font-heading']).toBe(FONT_DEFINITIONS['playfair-display'].stack);
    expect(compiled.theme['shadow-md']).toBe('0 0 #0000');
    expect(compiled.theme['tracking-normal']).toBe('-0.025em');
    expect(compiled.theme['tracking-tight']).toBe('-0.05em');
  });

  it('writes an inherited heading as var() of the body font, and a heading that is the body font as inherited', () => {
    expect(compileTheme({ ...DEFAULT_PRESET, font: 'lora' }).theme['font-heading']).toBe('var(--font-serif)');
    expect(compileTheme({ ...DEFAULT_PRESET, font: 'inter', fontHeading: 'inter' }).theme['font-heading']).toBe('var(--font-sans)');
  });

  // What shadcn writes for a font, as body and as heading. The body is the `registry:font` item
  // `font-<name>` (apps/v4/registry/fonts.ts), which sets the font's own variable, and the CLI's
  // `massageTreeForFonts` (@shadcn/registry 0.3.1) applies its utility to `html`. An inherited
  // heading is `getInheritedHeadingFontValue` of apps/v4/registry/config.ts, and a heading font
  // is `font-heading-<name>`, which sets `--font-heading` to the font. The serif and mono names are
  // the CLI's own lists (shadcn 4.24.1, dist/index.js), so the test does not read `type` back.
  const SERIF = ['eb-garamond', 'instrument-serif', 'lora', 'merriweather', 'playfair-display', 'noto-serif', 'roboto-slab'];
  const MONO = ['jetbrains-mono', 'geist-mono'];
  const fonts = Object.keys(FONT_DEFINITIONS) as Font[];

  it('has the 26 fonts of shadcn', () => {
    expect(fonts).toHaveLength(26);
    for (const name of [...SERIF, ...MONO]) expect(fonts).toContain(name);
  });

  it.each(fonts)('writes %s as body font in its own variable and applies its utility to html', (font) => {
    const utility = SERIF.includes(font) ? 'font-serif' : MONO.includes(font) ? 'font-mono' : 'font-sans';
    const compiled = compileTheme({ ...DEFAULT_PRESET, font, fontHeading: 'inherit' });
    const fonts = Object.fromEntries(Object.entries(compiled.theme).filter(([name]) => name.startsWith('font-')));
    expect(fonts).toEqual({
      [utility]: FONT_DEFINITIONS[font].stack,
      'font-heading': `var(--${utility})`,
      ...(utility === 'font-mono' ? {} : { 'font-mono': FONT_DEFINITIONS['geist-mono'].stack }),
    });
    expect(compiled.body).toBe(utility);
    expect(themeToCss(compiled)).toMatch(new RegExp(`  html \\{\\n    @apply ${utility};\\n  \\}\\n\\}\\n$`));
  });

  it.each(fonts)('writes %s as heading font as the font itself', (fontHeading) => {
    const font = fontHeading === 'inter' ? 'geist' : 'inter';
    const { theme, body } = compileTheme({ ...DEFAULT_PRESET, font, fontHeading });
    expect(theme['font-heading']).toBe(FONT_DEFINITIONS[fontHeading].stack);
    expect(theme['font-sans']).toBe(FONT_DEFINITIONS[font].stack);
    expect(body).toBe('font-sans');
  });

  it('applies overrides over the preset', () => {
    const { light, dark, theme } = compileTheme(DEFAULT_PRESET, {
      light: { primary: 'red', radius: '1rem' },
      dark: { primary: 'blue', foreground: undefined },
      theme: { 'font-mono': 'monospace' },
    });
    expect(light.primary).toBe('red');
    expect(light.radius).toBe('1rem');
    expect(dark.primary).toBe('blue');
    expect(dark.foreground).toBe(compileTheme(DEFAULT_PRESET).dark.foreground);
    expect(theme['font-mono']).toBe('monospace');
  });
});

describe('themeToCss', () => {
  const css = themeToCss(compileTheme({ ...DEFAULT_PRESET, accent: 'violet' }));

  it('renders light, dark, the dark variant and the Tailwind mapping', () => {
    expect(css).toContain('@custom-variant dark (&:is(.dark *));');
    expect(css).toMatch(/:root \{\n  color-scheme: light;/);
    expect(css).toMatch(/\.dark \{\n  color-scheme: dark;/);
    for (const token of COLOR_TOKENS) expect(css).toContain(`--color-${token}: var(--${token});`);
    for (const step of ['sm', 'md', 'lg', 'xl', '2xl', '3xl', '4xl'])
      expect(css).toContain(`--radius-${step}:`);
    expect(css).toContain('--font-heading:');
  });
});

describe('themeToCss, the menu color', () => {
  const of = (menuColor: ThemePreset['menuColor']) => themeToCss(compileTheme({ ...DEFAULT_PRESET, menuColor }));
  const plain = of('default');

  it('writes nothing for the default menu', () => {
    expect(plain).toBe(themeToCss(compileTheme(SHADCN_PRESET)));
    expect(plain).not.toContain('cn-menu');
  });

  it("gives an inverted menu the dark tokens and the dark variant, as shadcn's `dark` class on it does", () => {
    const css = of('inverted');
    expect(css).toContain('@custom-variant dark (&:is(.dark *, .cn-menu-target *));');
    expect(css).toMatch(/\.dark,\n\.cn-menu-target \{\n  color-scheme: dark;\n  --background: /);
    expect(css).not.toContain('cn-menu-translucent');
    // Nothing else differs from the default.
    expect(css.replace('.dark *, .cn-menu-target *', '.dark *').replace('.dark,\n.cn-menu-target {', '.dark {')).toBe(plain);
  });

  it("gives a translucent menu the classes shadcn's CLI writes on it, in a rule of no layer", () => {
    const css = of('default-translucent');
    const rule = `.cn-menu-translucent {\n  @apply ${MENU_TRANSLUCENT_TOKENS.join(' ')};\n}\n\n`;
    expect(css).toContain(rule);
    expect(css.replace(rule, '')).toBe(plain);
    expect(css.indexOf(rule)).toBeLessThan(css.indexOf('@theme inline'));
    expect(css.slice(0, css.indexOf(rule))).not.toContain('@layer');
    expect(MENU_TRANSLUCENT_TOKENS).toContain('bg-popover/70');
    expect(MENU_TRANSLUCENT_TOKENS).toContain('before:backdrop-blur-2xl');
  });

  it('writes both for an inverted translucent menu', () => {
    const css = of('inverted-translucent');
    expect(css).toContain('.dark,\n.cn-menu-target {');
    expect(css).toContain('.cn-menu-translucent {');
  });
});

describe('contrast', () => {
  it('keeps every text token at 4.5:1 or more on its surface', () => {
    const failures: string[] = [];
    for (const preset of presets) {
      const compiled = compileTheme(preset);
      for (const mode of ['light', 'dark'] as const) {
        for (const [text, surface] of CONTRAST_PAIRS) {
          const ratio = contrastRatio(compiled[mode][text], compiled[mode][surface]);
          if (ratio < 4.5) {
            failures.push(
              `${preset.baseColor}/${preset.accent} ${mode} ${text} on ${surface}: ${ratio.toFixed(2)}`,
            );
          }
        }
      }
    }
    expect(failures).toEqual([]);
  });

  it('changes only the one failing neutral value, and only its lightness', () => {
    const { light, dark } = compileTheme(DEFAULT_PRESET);
    expect(dark).toEqual(PALETTES.neutral.dark);
    // shadcn's neutral muted-foreground reads 4.34:1 on muted. Nothing else in neutral fails.
    expect(
      contrastRatio(PALETTES.neutral.light['muted-foreground'], PALETTES.neutral.light.muted),
    ).toBeLessThan(4.5);
    expect(light['muted-foreground']).toMatch(/^oklch\(0\.\d+ 0 0\)$/);
    expect({ ...light, radius: undefined, 'muted-foreground': undefined }).toEqual({
      ...PALETTES.neutral.light,
      radius: undefined,
      'muted-foreground': undefined,
    });
  });

  it.each([
    ['olive', 'base', 'light', 'muted-foreground', 'muted'],
    ['olive', 'base', 'light', 'muted-foreground', 'background'],
    ['neutral', 'yellow', 'light', 'sidebar-primary-foreground', 'sidebar-primary'],
    ['neutral', 'yellow', 'dark', 'sidebar-primary-foreground', 'sidebar-primary'],
    ['neutral', 'lime', 'dark', 'primary-foreground', 'primary'],
  ] as const)('fixes %s/%s %s %s on %s', (baseColor, accent, mode, text, surface) => {
    const palette = {
      ...PALETTES[baseColor][mode],
      ...(accent === 'base' ? {} : PALETTES[accent][mode]),
    };
    expect(contrastRatio(palette[text], palette[surface])).toBeLessThan(4.5);
    const compiled = compileTheme({ ...DEFAULT_PRESET, baseColor, accent });
    expect(contrastRatio(compiled[mode][text], compiled[mode][surface])).toBeGreaterThanOrEqual(
      4.5,
    );
  });

  it('never changes an override, and reports it when it fails', () => {
    const compiled = compileTheme(DEFAULT_PRESET, {
      light: { 'muted-foreground': 'oklch(0.8 0 0)' },
    });
    expect(compiled.light['muted-foreground']).toBe('oklch(0.8 0 0)');
    const issues = contrastIssues(compiled);
    expect(issues.map((i) => `${i.mode} ${i.text} on ${i.surface}`)).toEqual([
      'light muted-foreground on muted',
      'light muted-foreground on background',
      'light muted-foreground on card',
    ]);
    for (const issue of issues) expect(issue.ratio).toBeLessThan(issue.min);
  });

  it('raises palette text against an overridden surface', () => {
    const compiled = compileTheme(DEFAULT_PRESET, { light: { muted: 'oklch(0.75 0 0)' } });
    expect(compiled.light.muted).toBe('oklch(0.75 0 0)');
    expect(contrastIssues(compiled)).toEqual([]);
  });

  it('reports nothing for any palette theme', () => {
    for (const preset of presets) expect(contrastIssues(compileTheme(preset))).toEqual([]);
  });

  it('reports nothing for any palette theme with a bold menu accent: its pair is the primary pair', () => {
    for (const preset of presets) expect(contrastIssues(compileTheme({ ...preset, menuAccent: 'bold' }))).toEqual([]);
  });
});
