import { describe, expect, it } from 'vitest';

import { COLOR_TOKENS, THEME_VARS, compileTheme, themeToCss } from './compile';
import { CONTRAST_PAIRS, contrastIssues, contrastRatio } from './contrast';
import { PALETTES } from './palette-data';
import { ACCENTS, BASE_COLORS, DEFAULT_PRESET, FONT_DEFINITIONS, type ThemePreset } from './preset';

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
      expect(Object.keys(theme).sort()).toEqual([...THEME_VARS].sort());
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

  it('uses the body font for headings when fontHeading is inherit', () => {
    const { theme } = compileTheme({ ...DEFAULT_PRESET, font: 'lora' });
    expect(theme['font-heading']).toBe(FONT_DEFINITIONS.lora.stack);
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
});
