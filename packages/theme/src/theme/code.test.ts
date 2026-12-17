import { describe, expect, it } from 'vitest';

import { decodePreset, encodePreset } from './code';
import {
  CODE_ZERO_PRESET,
  DEFAULT_PRESET, SHADCN_PRESET,
  FONTS,
  FONT_HEADINGS,
  ICON_LIBRARIES,
  ICON_LIBRARY_ORDER,
  MENU_COLORS,
  PRESET_AXES,
  STYLES,
  STYLE_ORDER,
  STYLE_PRESETS,
  isInvertedMenu,
  isTranslucentMenu,
  menuAccentAllowed,
  menuColorOf,
  radiusAllowed,
  settlePreset,
  type ThemePreset,
} from './preset';

const everyAxisValue = PRESET_AXES.flatMap((axis) =>
  axis.values.map(
    (value) =>
      [`${axis.key}=${value}`, { ...SHADCN_PRESET, [axis.key]: value } as ThemePreset] as const,
  ),
);

describe('preset codes', () => {
  it.each(everyAxisValue)('round-trips %s', (_, preset) => {
    const code = encodePreset(preset);
    expect(code).toMatch(/^[bt][0-9A-Za-z]*$/);
    expect(decodePreset(code)).toEqual({ ok: true, preset });
  });

  it('round-trips a preset that sets every axis', () => {
    const preset: ThemePreset = {
      baseColor: 'olive',
      accent: 'lime',
      radius: 'large',
      font: 'inter',
      fontHeading: 'playfair-display',
      shadow: 'hard',
      tracking: 'wide',
      motion: 'expressive',
      style: 'maia',
      menuColor: 'inverted',
      menuAccent: 'bold',
      chartColor: 'rose',
      iconLibrary: 'phosphor',
    };
    const code = encodePreset(preset);
    expect(code).toBe('t48317322311D3');
    expect(code.length).toBeLessThanOrEqual(1 + PRESET_AXES.length);
    expect(decodePreset(code)).toEqual({ ok: true, preset });
  });

  it("encodes the default preset as shadcn's default code, and still reads the codes it had before", () => {
    expect(encodePreset(SHADCN_PRESET)).toBe('b27GcrRo');
    expect(decodePreset('a')).toEqual({ ok: true, preset: CODE_ZERO_PRESET });
    expect(decodePreset('a0001')).toEqual({ ok: true, preset: SHADCN_PRESET });
  });

  it('decodes a code written before the style axis as it was drawn then: Geist, in rhea', () => {
    expect(decodePreset('a')).toEqual({ ok: true, preset: { ...SHADCN_PRESET, font: 'geist', style: 'rhea' } });
    // The charts were those of the accent before the chart color had an axis.
    expect(decodePreset('a02')).toEqual({
      ok: true,
      preset: { ...CODE_ZERO_PRESET, accent: 'blue', chartColor: 'blue' },
    });
    // Every axis a code could name before, at a value other than its first.
    expect(decodePreset('a11231111')).toEqual({
      ok: true,
      preset: {
        baseColor: 'stone', accent: 'amber', radius: 'small', font: 'dm-sans', fontHeading: 'geist', shadow: 'none', tracking: 'tight', motion: 'subtle', style: 'rhea',
        menuColor: 'default', menuAccent: 'subtle', chartColor: 'amber', iconLibrary: 'lucide',
      },
    });
  });

  it('keeps the fonts that had a code at their indexes, and has the fonts added since after them', () => {
    const before = ['geist', 'inter', 'figtree', 'dm-sans', 'ibm-plex-sans', 'lora', 'playfair-display', 'geist-mono', 'jetbrains-mono'];
    expect(FONTS.slice(0, before.length)).toEqual(before);
    expect(FONT_HEADINGS.slice(0, before.length + 1)).toEqual(['inherit', ...before]);
    // A `t` code of each: the font digit, and the heading digit.
    expect(decodePreset('t0008')).toEqual({ ok: true, preset: { ...CODE_ZERO_PRESET, font: 'jetbrains-mono' } });
    expect(decodePreset('t0006')).toEqual({ ok: true, preset: { ...CODE_ZERO_PRESET, font: 'playfair-display' } });
    expect(decodePreset('t00009')).toEqual({ ok: true, preset: { ...CODE_ZERO_PRESET, fontHeading: 'jetbrains-mono' } });
    expect(decodePreset('t000P')).toEqual({ ok: true, preset: { ...CODE_ZERO_PRESET, font: 'instrument-serif' } });
  });

  it('keeps the values of every axis that had a code where they were, and has the axes added since after them', () => {
    expect(PRESET_AXES.map((axis) => axis.key)).toEqual([
      'baseColor', 'accent', 'radius', 'font', 'fontHeading', 'shadow', 'tracking', 'motion', 'style', 'menuColor', 'menuAccent', 'chartColor', 'iconLibrary',
    ]);
    expect(PRESET_AXES.map((axis) => axis.values[0])).toEqual(['neutral', 'base', 'default', 'geist', 'inherit', 'default', 'normal', 'default', 'rhea', 'default', 'subtle', 'base', 'lucide']);
  });

  it('reads a `t` code with no chart color digit as the charts of its accent, and writes the digit for any other chart color', () => {
    const hard = { ...SHADCN_PRESET, shadow: 'hard' } as const;
    // Written before the chart color had an axis: an accent, and the charts it drew.
    expect(decodePreset('t020103')).toEqual({ ok: true, preset: { ...hard, accent: 'blue', chartColor: 'blue' } });
    expect(decodePreset('t000103')).toEqual({ ok: true, preset: hard });
    // The charts of the base color under an accent need the digit, which is 0.
    expect(encodePreset({ ...hard, accent: 'blue' })).toBe('t020103000000');
    expect(decodePreset('t020103000000')).toEqual({ ok: true, preset: { ...hard, accent: 'blue' } });
    expect(encodePreset({ ...hard, accent: 'blue', chartColor: 'blue' })).toBe('t020103000002');
    expect(encodePreset({ ...hard, chartColor: 'blue' })).toBe('t000103000002');
    expect(encodePreset({ ...hard, menuColor: 'inverted-translucent' })).toBe('t0001030003');
    expect(encodePreset({ ...hard, menuAccent: 'bold' })).toBe('t00010300001');
  });

  const TOO_LONG = 'a' + '0'.repeat(PRESET_AXES.length + 1);

  it.each([
    ['', { kind: 'empty' }],
    ['c12', { kind: 'unknown-version', version: 'c' }],
    ['b', { kind: 'too-short', length: 1 }],
    ['b0123456789', { kind: 'too-long', length: 11 }],
    ['b1-', { kind: 'invalid-character', position: 2, character: '-' }],
    ['t' + '0'.repeat(PRESET_AXES.length + 1), { kind: 'too-long', length: PRESET_AXES.length + 2 }],
    ['tz', { kind: 'unknown-value', axis: 'baseColor', index: 61 }],
    [TOO_LONG, { kind: 'too-long', length: TOO_LONG.length }],
    ['a0-', { kind: 'invalid-character', position: 2, character: '-' }],
    ['az', { kind: 'unknown-value', axis: 'baseColor', index: 61 }],
  ])('rejects %j with a typed error', (code, error) => {
    expect(decodePreset(code)).toEqual({ ok: false, error });
  });

  it("has t0 with translucent menus as the default, and shadcn's default on every other axis", () => {
    expect(DEFAULT_PRESET).toEqual({ ...SHADCN_PRESET, style: 't0', menuColor: 'default-translucent' });
    expect(STYLE_PRESETS.t0).toBe(DEFAULT_PRESET);
    expect(encodePreset(DEFAULT_PRESET)).toBe('t0001000082');
    expect(decodePreset('t0001000082')).toEqual({ ok: true, preset: DEFAULT_PRESET });
  });

  it('names the default of shadcn: rhea, neutral, Inter, a heading that inherits, the default radius', () => {
    expect(SHADCN_PRESET).toMatchObject({ style: 'rhea', baseColor: 'neutral', accent: 'base', font: 'inter', fontHeading: 'inherit', radius: 'default' });
  });

  it('has a preset for each style, which is the default preset for rhea and is settled', () => {
    expect([...STYLE_ORDER].sort()).toEqual([...STYLES].sort());
    expect(STYLE_PRESETS.rhea).toEqual(SHADCN_PRESET);
    for (const style of STYLES) {
      expect(STYLE_PRESETS[style].style).toBe(style);
      expect(settlePreset(STYLE_PRESETS[style])).toBe(STYLE_PRESETS[style]);
      expect(decodePreset(encodePreset(STYLE_PRESETS[style]))).toEqual({ ok: true, preset: STYLE_PRESETS[style] });
    }
    expect(STYLE_PRESETS.sera).toMatchObject({ baseColor: 'taupe', accent: 'base', fontHeading: 'playfair-display' });
  });

  it('gives lyra and sera no radius and rhea no large one, as shadcn does, and changes nothing else', () => {
    const large = { ...SHADCN_PRESET, radius: 'large' } as const;
    expect(settlePreset({ ...large, style: 'lyra' })).toEqual({ ...large, style: 'lyra', radius: 'none' });
    expect(settlePreset({ ...large, style: 'sera' })).toEqual({ ...large, style: 'sera', radius: 'none' });
    expect(settlePreset({ ...SHADCN_PRESET, style: 'sera' }).radius).toBe('none');
    expect(settlePreset(large)).toEqual({ ...large, radius: 'default' });
    // Both rules at once.
    expect(settlePreset({ ...large, menuColor: 'inverted-translucent', menuAccent: 'bold' })).toEqual({ ...large, radius: 'default', menuColor: 'inverted-translucent', menuAccent: 'subtle' });
    expect(settlePreset({ ...SHADCN_PRESET, radius: 'small' }).radius).toBe('small');
    for (const style of ['vega', 'nova', 'maia', 'mira', 'luma'] as const) {
      const preset = { ...large, style };
      expect(settlePreset(preset)).toBe(preset);
      expect(radiusAllowed(style, 'large')).toBe(true);
    }
    expect(radiusAllowed('rhea', 'large')).toBe(false);
    expect(radiusAllowed('lyra', 'small')).toBe(false);
  });

  it('gives a translucent menu the subtle accent, as shadcn does, and leaves a solid one its accent', () => {
    const bold = { ...SHADCN_PRESET, menuAccent: 'bold' } as const;
    expect(settlePreset(bold)).toBe(bold);
    expect(settlePreset({ ...bold, menuColor: 'inverted' }).menuAccent).toBe('bold');
    expect(settlePreset({ ...bold, menuColor: 'default-translucent' })).toEqual({ ...SHADCN_PRESET, menuColor: 'default-translucent' });
    expect(settlePreset({ ...bold, menuColor: 'inverted-translucent' })).toEqual({ ...SHADCN_PRESET, menuColor: 'inverted-translucent' });
    for (const menuColor of MENU_COLORS) {
      expect(menuAccentAllowed(menuColor, 'subtle')).toBe(true);
      expect(menuAccentAllowed(menuColor, 'bold')).toBe(!isTranslucentMenu(menuColor));
      expect(menuColorOf(isInvertedMenu(menuColor), isTranslucentMenu(menuColor))).toBe(menuColor);
    }
  });

  it('keeps every axis within one base62 digit', () => {
    for (const axis of PRESET_AXES) expect(axis.values.length).toBeLessThanOrEqual(62);
  });

  // Every value below that is called shadcn's was written by shadcn's own encoder and decoder:
  // `encodePreset`, `decodePreset` and `isPresetCode` of @shadcn/registry 0.3.1,
  // dist/chunk-POUOXUYL.js, which the shadcn 4.24.1 CLI ships, run in a script on PRESETS and
  // DEFAULT_CONFIG of shadcn's apps/v4/registry/config.ts. The same script compared `encodePreset`
  // here with shadcn's on all 52,254,720 presets of the nine axes shadcn has, and they agreed on each.
  describe("shadcn's codes", () => {
    // The three fields t0 once left at shadcn's defaults: each value, as shadcn's encoder writes it
    // on DEFAULT_CONFIG.
    it.each([
      ['b27GcrRp', { menuColor: 'inverted' }],
      ['b27GcrRq', { menuColor: 'default-translucent' }],
      ['b27GcrRr', { menuColor: 'inverted-translucent' }],
      ['b27GcrRw', { menuAccent: 'bold' }],
      ['b1au68YWO', { chartColor: 'blue' }],
      ['b1au7YYAi', { accent: 'blue', chartColor: 'blue' }],
      ['b2DcW8Pcn', { menuColor: 'inverted', menuAccent: 'bold', accent: 'violet', chartColor: 'emerald' }],
    ] as const)("writes %s, shadcn's code of the default with %j", (code, changed) => {
      const preset = { ...SHADCN_PRESET, ...changed };
      expect(encodePreset(preset)).toBe(code);
      expect(decodePreset(code)).toEqual({ ok: true, preset });
    });

    it("writes shadcn's code of a preset that sets every field shadcn has", () => {
      // menuColor inverted-translucent, menuAccent subtle, radius large, font dm-sans, iconLibrary
      // lucide, theme lime, baseColor olive, style maia, chartColor rose, fontHeading lora.
      const preset: ThemePreset = {
        ...SHADCN_PRESET, style: 'maia', baseColor: 'olive', accent: 'lime', radius: 'large', font: 'dm-sans', fontHeading: 'lora',
        menuColor: 'inverted-translucent', chartColor: 'rose',
      };
      expect(encodePreset(preset)).toBe('b4GlnvZqCp');
      expect(decodePreset('b4GlnvZqCp')).toEqual({ ok: true, preset });
    });

    // Codes of upstream's Shuffle list, apps/v4/app/(app)/(create)/lib/shuffle-presets.ts, that name
    // only what t0 draws. The first two come back from `encodePreset` as they are.
    it.each([
      ['b6sUj34d9', { style: 'maia', baseColor: 'olive', font: 'geist', menuColor: 'inverted-translucent' }],
      ['b1Q5GC', { style: 'nova', accent: 'blue', radius: 'none', font: 'ibm-plex-sans' }],
    ] as const)('reads %s of the Shuffle list in full', (code, changed) => {
      const preset = { ...SHADCN_PRESET, ...changed };
      expect(decodePreset(code)).toEqual({ ok: true, preset });
      expect(encodePreset(preset)).toBe(code);
    });

    const withoutExtras = (preset: ThemePreset) =>
      preset.shadow === SHADCN_PRESET.shadow && preset.tracking === SHADCN_PRESET.tracking && preset.motion === SHADCN_PRESET.motion;

    // PRESETS of registry/config.ts that t0 holds in full: its icon library, a font t0 lists.
    it.each([
      ['vega', 'bIkeymG'],
      ['nova', 'b2fA'],
      ['maia', 'bbVKFP6'],
      ['mira', 'b1D0eCA4'],
      ['luma', 'b1VlIttI'],
      ['rhea', 'b27GcrRo'],
    ] as const)("writes shadcn's code for shadcn's preset of %s", (style, code) => {
      expect(encodePreset(STYLE_PRESETS[style])).toBe(code);
      expect(decodePreset(code)).toEqual({ ok: true, preset: STYLE_PRESETS[style] });
    });

    // The rest of PRESETS: shadcn writes the radius `default` for lyra and sera and draws none.
    it.each([
      ['lyra', 'buFznsW'],
      ['sera', 'b4xFeBLg4O'],
    ] as const)("reads shadcn's preset of %s as t0's preset of it, which has another code", (style, code) => {
      const decoded = decodePreset(code);
      expect(decoded.ok && settlePreset(decoded.preset)).toEqual(STYLE_PRESETS[style]);
      expect(encodePreset(STYLE_PRESETS[style])).not.toBe(code);
    });

    // shadcn's code of the same preset. The menu is the default and the charts are in the base color.
    it.each([
      ['b27I2r68', { ...SHADCN_PRESET, accent: 'blue' }],
      ['b4wbiC4vNg', { ...SHADCN_PRESET, style: 'maia', baseColor: 'olive', accent: 'lime', radius: 'large', font: 'ibm-plex-sans', fontHeading: 'playfair-display' }],
      ['b3LKKjVudM', { ...SHADCN_PRESET, style: 'lyra', baseColor: 'taupe', accent: 'yellow', radius: 'none', font: 'jetbrains-mono', fontHeading: 'jetbrains-mono' }],
      ['b4xFeBLg5Q', STYLE_PRESETS.sera],
      ['buFyykS', { ...STYLE_PRESETS.lyra, iconLibrary: 'lucide' }],
      ['buFzntY', STYLE_PRESETS.lyra],
    ] as const)("writes %s, shadcn's code of the preset", (code, preset) => {
      expect(encodePreset(preset)).toBe(code);
      expect(decodePreset(code)).toEqual({ ok: true, preset });
    });

    it('reads a value t0 has no option for as the nearest it draws', () => {
      // menuColor inverted-translucent, menuAccent bold, radius medium, font roboto, iconLibrary tabler,
      // theme gray, baseColor gray, style maia, chartColor blue, fontHeading merriweather. The menu,
      // the chart color and the fonts are read as they are: `settlePreset` gives the translucent menu its accent.
      const menu = { menuColor: 'inverted-translucent', menuAccent: 'bold', chartColor: 'blue', iconLibrary: 'tabler' } as const;
      expect(decodePreset('b4XJk706FX')).toEqual({ ok: true, preset: { ...SHADCN_PRESET, style: 'maia', font: 'roboto', fontHeading: 'merriweather', ...menu } });
      expect(settlePreset({ ...SHADCN_PRESET, style: 'maia', ...menu }).menuAccent).toBe('subtle');
      // The same with theme stone on baseColor zinc, radius small, font lora and fontHeading geist.
      expect(decodePreset('b3ZN5uEjLH')).toEqual({
        ok: true,
        preset: { ...SHADCN_PRESET, style: 'maia', baseColor: 'zinc', accent: 'base', radius: 'small', font: 'lora', fontHeading: 'geist', ...menu },
      });
      // A chart color that is another base color than the preset's is the preset's own, as the theme is:
      // theme blue, baseColor stone, chartColor neutral, of the Shuffle list.
      expect(decodePreset('b1W4tDrk')).toEqual({ ok: true, preset: { ...SHADCN_PRESET, style: 'luma', baseColor: 'stone', accent: 'blue', chartColor: 'base' } });
      // Every field past the end of its list, which shadcn reads as the first value of each but
      // the font, noto-serif, and the theme, lime.
      expect(decodePreset('bzzzzzzzzz')).toEqual({ ok: true, preset: { ...SHADCN_PRESET, style: 'nova', accent: 'lime', font: 'noto-serif' } });
    });

    // shadcn's encoder on DEFAULT_CONFIG with each of its fonts as the font, and as the heading font.
    const FONT_CODES = [
      ['geist', 'b27Gcu6y', 'b3XpoFP53A'],
      ['inter', 'b27GcrRo', 'bK0zty9aq'],
      ['figtree', 'b27GcsFM', 'b1Hxdo021w'],
      ['dm-sans', 'b27Gct2u', 'b2FuHi1uT2'],
      ['ibm-plex-sans', 'b27Gcx2e', 'b75dVEBIeW'],
      ['lora', 'b27Gcue0', 'b4BnZW5fLE'],
      ['playfair-display', 'b27GcvB2', 'b4plKmmFdI'],
      ['geist-mono', 'b27GcuNU', 'b3rogskNCC'],
      ['jetbrains-mono', 'b27GctqS', 'b3Dqvc3mu8'],
      ['noto-sans', 'b27GcriK', 'bdzsXJRjs'],
      ['nunito-sans', 'b27Gcryq', 'bxylAejsu'],
      ['roboto', 'b27GcsVs', 'b1bwWRLKAy'],
      ['raleway', 'b27GcsmO', 'b1vvP4gcK0'],
      ['public-sans', 'b27GctJQ', 'b2ZtALNCc4'],
      ['outfit', 'b27GctZw', 'b2ts2yiUl6'],
      ['oxanium', 'b27Gcvya', 'b5nhygo84O'],
      ['manrope', 'b27GcwF6', 'b67grK9QDQ'],
      ['space-grotesk', 'b27GcwVc', 'b6RfjxUiMS'],
      ['montserrat', 'b27Gcwm8', 'b6lecaq0VU'],
      ['source-sans-3', 'b27GcxJA', 'b7PcNrWanY'],
      ['instrument-sans', 'b27GcxZg', 'b7jbGUrswa'],
      ['noto-serif', 'b27GcvRY', 'b59kDQ7XmK'],
      ['roboto-slab', 'b27Gcvi4', 'b5Tj63SpvM'],
      ['merriweather', 'b27GcuuW', 'b4VmS9QxUG'],
      ['eb-garamond', 'b27GcxqC', 'b83a98DB5c'],
      ['instrument-serif', 'b27Gcy6i', 'b8NZ1lYTEe'],
    ] as const;

    it.each(FONT_CODES)("writes shadcn's codes for %s as the font and as the heading font", (font, code, headingCode) => {
      expect(encodePreset({ ...SHADCN_PRESET, font })).toBe(code);
      expect(decodePreset(code)).toEqual({ ok: true, preset: { ...SHADCN_PRESET, font } });
      expect(encodePreset({ ...SHADCN_PRESET, fontHeading: font })).toBe(headingCode);
      expect(decodePreset(headingCode)).toEqual({ ok: true, preset: { ...SHADCN_PRESET, fontHeading: font } });
    });

    it("lists every font of shadcn's code, so no font or heading font of a shadcn code falls back", () => {
      expect([...FONTS].sort()).toEqual(FONT_CODES.map(([font]) => font).sort());
    });

    // shadcn's code of each of PRESETS, from shadcn's own encoder. t0's preset of the style is
    // that preset, but for the radius `default` shadcn writes for lyra and sera and draws as none.
    it.each([
      ['vega', 'bIkeymG'],
      ['nova', 'b2fA'],
      ['maia', 'bbVKFP6'],
      ['lyra', 'buFznsW'],
      ['mira', 'b1D0eCA4'],
      ['luma', 'b1VlIttI'],
      ['sera', 'b4xFeBLg4O'],
      ['rhea', 'b27GcrRo'],
    ] as const)("writes shadcn's code of its preset of %s, fonts and icon library included", (style, code) => {
      expect(encodePreset({ ...STYLE_PRESETS[style], radius: 'default' })).toBe(code);
    });

    it("writes shadcn's code for exactly the presets of shadcn's styles that leave shadow, tracking and motion alone", () => {
      expect(encodePreset(STYLE_PRESETS.t0)[0]).toBe('t');
      for (const [, preset] of everyAxisValue) expect(encodePreset(preset)[0]).toBe(withoutExtras(preset) && preset.style !== 't0' ? 'b' : 't');
      expect(encodePreset({ ...SHADCN_PRESET, shadow: 'hard' })).toBe('t000103');
    });

    it('writes no code shadcn reads as another preset: a `b` code has at most ten characters, and no code starts with `a`', () => {
      for (const preset of everyPreset()) {
        const code = encodePreset(preset);
        expect(code[0]).not.toBe('a');
        if (code[0] === 'b') expect(code.length).toBeLessThanOrEqual(10);
      }
    });
  });

  // Every pair of values of every two axes on the default, and every style preset under them.
  function* everyPreset(): Generator<ThemePreset> {
    for (const base of Object.values(STYLE_PRESETS))
      for (const [i, first] of PRESET_AXES.entries())
        for (const second of PRESET_AXES.slice(i + 1))
          for (const a of first.values) for (const b of second.values) yield { ...base, [first.key]: a, [second.key]: b } as ThemePreset;
  }

  it('decodes every code it encodes to the preset it encoded', () => {
    let count = 0;
    for (const preset of everyPreset()) {
      count++;
      const decoded = decodePreset(encodePreset(preset));
      if (!decoded.ok || !PRESET_AXES.every((axis) => decoded.preset[axis.key] === preset[axis.key])) expect(decoded).toEqual({ ok: true, preset });
    }
    expect(count).toBeGreaterThan(10_000);
  });

  // Every code below is what shadcn's own `encodePreset` of shadcn/preset, 4.24.1, writes. A script
  // compared it with `encodePreset` here on 161,280 presets, each icon library under every style,
  // base color, theme, radius, menu color and menu accent, and both decoders read every code alike.
  describe('the icon library', () => {
    it("has shadcn's five libraries in the order of its code, and Lucide first", () => {
      expect(ICON_LIBRARIES).toEqual(['lucide', 'hugeicons', 'tabler', 'phosphor', 'remixicon']);
      expect([...ICON_LIBRARY_ORDER].sort()).toEqual([...ICON_LIBRARIES].sort());
      expect(SHADCN_PRESET.iconLibrary).toBe('lucide');
    });

    it.each([
      ['b27GcrRo', 'lucide'],
      ['b27Gd8Uq', 'hugeicons'],
      ['b27GdPXs', 'tabler'],
      ['b27Gdgau', 'phosphor'],
      ['b27Gdxdw', 'remixicon'],
    ] as const)("writes %s, shadcn's code of the default drawn in %s, and reads it back", (code, iconLibrary) => {
      const preset = { ...SHADCN_PRESET, iconLibrary };
      expect(encodePreset(preset)).toBe(code);
      expect(decodePreset(code)).toEqual({ ok: true, preset });
    });

    it("gives each style the library of shadcn's preset of it: Hugeicons for maia and mira, Phosphor for lyra", () => {
      expect(Object.fromEntries(STYLES.map((style) => [style, STYLE_PRESETS[style].iconLibrary]))).toEqual({
        t0: 'lucide', rhea: 'lucide', vega: 'lucide', nova: 'lucide', maia: 'hugeicons', lyra: 'phosphor', mira: 'hugeicons', luma: 'lucide', sera: 'lucide',
      });
    });

    it('reads a code written before the axis as Lucide, and writes no digit for Lucide', () => {
      // `t` and `a` codes of a preset with a hard shadow: the digits end where they ended before.
      expect(decodePreset('t000103')).toEqual({ ok: true, preset: { ...SHADCN_PRESET, shadow: 'hard' } });
      expect(decodePreset('a0001')).toEqual({ ok: true, preset: SHADCN_PRESET });
      expect(encodePreset({ ...SHADCN_PRESET, shadow: 'hard' })).toBe('t000103');
      // Another library is the thirteenth digit, after the chart color's.
      expect(encodePreset({ ...SHADCN_PRESET, shadow: 'hard', iconLibrary: 'tabler' })).toBe('t0001030000002');
      expect(decodePreset('t0001030000002')).toEqual({ ok: true, preset: { ...SHADCN_PRESET, shadow: 'hard', iconLibrary: 'tabler' } });
      expect(decodePreset('t0001030000005')).toEqual({ ok: false, error: { kind: 'unknown-value', axis: 'iconLibrary', index: 5 } });
    });
  });

  it('decodes a code of the old letter and of the new one alike', () => {
    for (const preset of everyPreset()) {
      const code = encodePreset(preset);
      if (code[0] !== 't') continue;
      expect(decodePreset(`a${code.slice(1)}`)).toEqual(decodePreset(code));
    }
  });
});
