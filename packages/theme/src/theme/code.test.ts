import { describe, expect, it } from 'vitest';

import { decodePreset, encodePreset } from './code';
import { CODE_ZERO_PRESET, DEFAULT_PRESET, PRESET_AXES, STYLES, STYLE_ORDER, STYLE_PRESETS, radiusAllowed, settlePreset, type ThemePreset } from './preset';

const everyAxisValue = PRESET_AXES.flatMap((axis) =>
  axis.values.map(
    (value) =>
      [`${axis.key}=${value}`, { ...DEFAULT_PRESET, [axis.key]: value } as ThemePreset] as const,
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
    };
    const code = encodePreset(preset);
    expect(code.length).toBeLessThanOrEqual(1 + PRESET_AXES.length);
    expect(decodePreset(code)).toEqual({ ok: true, preset });
  });

  it("encodes the default preset as shadcn's default code, and still reads the codes it had before", () => {
    expect(encodePreset(DEFAULT_PRESET)).toBe('b27GcrRo');
    expect(decodePreset('a')).toEqual({ ok: true, preset: CODE_ZERO_PRESET });
    expect(decodePreset('a0001')).toEqual({ ok: true, preset: DEFAULT_PRESET });
  });

  it('decodes a code written before the style axis as it was drawn then: Geist, in rhea', () => {
    expect(decodePreset('a')).toEqual({ ok: true, preset: { ...DEFAULT_PRESET, font: 'geist', style: 'rhea' } });
    expect(decodePreset('a02')).toEqual({
      ok: true,
      preset: { ...CODE_ZERO_PRESET, accent: 'blue' },
    });
    // Every axis a code could name before, at a value other than its first.
    expect(decodePreset('a11231111')).toEqual({
      ok: true,
      preset: { baseColor: 'stone', accent: 'amber', radius: 'small', font: 'dm-sans', fontHeading: 'geist', shadow: 'none', tracking: 'tight', motion: 'subtle', style: 'rhea' },
    });
  });

  it('keeps the values of every axis that had a code where they were', () => {
    expect(PRESET_AXES.map((axis) => axis.key)).toEqual(['baseColor', 'accent', 'radius', 'font', 'fontHeading', 'shadow', 'tracking', 'motion', 'style']);
    expect(PRESET_AXES.map((axis) => axis.values[0])).toEqual(['neutral', 'base', 'default', 'geist', 'inherit', 'default', 'normal', 'default', 'rhea']);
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

  it('names the default of shadcn: rhea, neutral, Inter, a heading that inherits, the default radius', () => {
    expect(DEFAULT_PRESET).toMatchObject({ style: 'rhea', baseColor: 'neutral', accent: 'base', font: 'inter', fontHeading: 'inherit', radius: 'default' });
  });

  it('has a preset for each style, which is the default preset for rhea and is settled', () => {
    expect([...STYLE_ORDER].sort()).toEqual([...STYLES].sort());
    expect(STYLE_PRESETS.rhea).toEqual(DEFAULT_PRESET);
    for (const style of STYLES) {
      expect(STYLE_PRESETS[style].style).toBe(style);
      expect(settlePreset(STYLE_PRESETS[style])).toBe(STYLE_PRESETS[style]);
      expect(decodePreset(encodePreset(STYLE_PRESETS[style]))).toEqual({ ok: true, preset: STYLE_PRESETS[style] });
    }
    expect(STYLE_PRESETS.sera).toMatchObject({ baseColor: 'taupe', accent: 'base', fontHeading: 'playfair-display' });
  });

  it('gives lyra and sera no radius and rhea no large one, as shadcn does, and changes nothing else', () => {
    const large = { ...DEFAULT_PRESET, radius: 'large' } as const;
    expect(settlePreset({ ...large, style: 'lyra' })).toEqual({ ...large, style: 'lyra', radius: 'none' });
    expect(settlePreset({ ...large, style: 'sera' })).toEqual({ ...large, style: 'sera', radius: 'none' });
    expect(settlePreset({ ...DEFAULT_PRESET, style: 'sera' }).radius).toBe('none');
    expect(settlePreset(large)).toEqual({ ...large, radius: 'default' });
    expect(settlePreset({ ...DEFAULT_PRESET, radius: 'small' }).radius).toBe('small');
    for (const style of ['vega', 'nova', 'maia', 'mira', 'luma'] as const) {
      const preset = { ...large, style };
      expect(settlePreset(preset)).toBe(preset);
      expect(radiusAllowed(style, 'large')).toBe(true);
    }
    expect(radiusAllowed('rhea', 'large')).toBe(false);
    expect(radiusAllowed('lyra', 'small')).toBe(false);
  });

  it('keeps every axis within one base62 digit', () => {
    for (const axis of PRESET_AXES) expect(axis.values.length).toBeLessThanOrEqual(62);
  });

  // Every value below that is called shadcn's was written by shadcn's own encoder and decoder:
  // `encodePreset`, `decodePreset` and `isPresetCode` of @shadcn/registry 0.3.1,
  // dist/chunk-POUOXUYL.js, which the shadcn 4.24.1 CLI ships, run in a script on PRESETS and
  // DEFAULT_CONFIG of shadcn's apps/v4/registry/config.ts. The same script compared `encodePreset`
  // here with shadcn's on all 362,880 presets of the six axes shadcn has, and they agreed on each.
  describe("shadcn's codes", () => {
    const withoutExtras = (preset: ThemePreset) =>
      preset.shadow === DEFAULT_PRESET.shadow && preset.tracking === DEFAULT_PRESET.tracking && preset.motion === DEFAULT_PRESET.motion;

    // PRESETS of registry/config.ts that t0 holds in full: Lucide icons, a font t0 lists.
    it.each([
      ['vega', 'bIkeymG'],
      ['nova', 'b2fA'],
      ['luma', 'b1VlIttI'],
      ['rhea', 'b27GcrRo'],
    ] as const)("writes shadcn's code for shadcn's preset of %s", (style, code) => {
      expect(encodePreset(STYLE_PRESETS[style])).toBe(code);
      expect(decodePreset(code)).toEqual({ ok: true, preset: STYLE_PRESETS[style] });
    });

    // The rest of PRESETS: maia and mira draw Hugeicons, lyra Phosphor, and sera is set in Noto
    // Sans. shadcn writes the radius `default` for lyra and sera and draws none.
    it.each([
      ['maia', 'bbVKFP6'],
      ['lyra', 'buFznsW'],
      ['mira', 'b1D0eCA4'],
      ['sera', 'b4xFeBLg4O'],
    ] as const)("reads shadcn's preset of %s as t0's preset of it, which has another code", (style, code) => {
      const decoded = decodePreset(code);
      expect(decoded.ok && settlePreset(decoded.preset)).toEqual(STYLE_PRESETS[style]);
      expect(encodePreset(STYLE_PRESETS[style])).not.toBe(code);
    });

    // shadcn's code of the same preset with Lucide icons, the default menu and charts in the base color.
    it.each([
      ['b27I2r68', { ...DEFAULT_PRESET, accent: 'blue' }],
      ['b4wbiC4vNg', { ...DEFAULT_PRESET, style: 'maia', baseColor: 'olive', accent: 'lime', radius: 'large', font: 'ibm-plex-sans', fontHeading: 'playfair-display' }],
      ['b3LKKjVudM', { ...DEFAULT_PRESET, style: 'lyra', baseColor: 'taupe', accent: 'yellow', radius: 'none', font: 'jetbrains-mono', fontHeading: 'jetbrains-mono' }],
      ['b4xFeBLfou', STYLE_PRESETS.sera],
      ['buFyykS', STYLE_PRESETS.lyra],
    ] as const)("writes %s, shadcn's code of the preset", (code, preset) => {
      expect(encodePreset(preset)).toBe(code);
      expect(decodePreset(code)).toEqual({ ok: true, preset });
    });

    it('reads a value t0 has no option for as the nearest it draws', () => {
      // menuColor inverted-translucent, menuAccent bold, radius medium, font roboto, iconLibrary tabler,
      // theme gray, baseColor gray, style maia, chartColor blue, fontHeading merriweather.
      expect(decodePreset('b4XJk706FX')).toEqual({ ok: true, preset: { ...DEFAULT_PRESET, style: 'maia' } });
      // The same with theme stone on baseColor zinc, radius small, font lora and fontHeading geist.
      expect(decodePreset('b3ZN5uEjLH')).toEqual({
        ok: true,
        preset: { ...DEFAULT_PRESET, style: 'maia', baseColor: 'zinc', accent: 'base', radius: 'small', font: 'lora', fontHeading: 'geist' },
      });
      // Every field past the end of its list, which shadcn reads as the first value of each but
      // the font, noto-serif, and the theme, lime.
      expect(decodePreset('bzzzzzzzzz')).toEqual({ ok: true, preset: { ...DEFAULT_PRESET, style: 'nova', accent: 'lime' } });
    });

    it("writes shadcn's code for exactly the presets that leave shadow, tracking and motion alone", () => {
      for (const [, preset] of everyAxisValue) expect(encodePreset(preset)[0]).toBe(withoutExtras(preset) ? 'b' : 't');
      expect(encodePreset({ ...DEFAULT_PRESET, shadow: 'hard' })).toBe('t000103');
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

  it('decodes a code of the old letter and of the new one alike', () => {
    for (const preset of everyPreset()) {
      const code = encodePreset(preset);
      if (code[0] !== 't') continue;
      expect(decodePreset(`a${code.slice(1)}`)).toEqual(decodePreset(code));
    }
  });
});
