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
    expect(code).toMatch(/^a[0-9A-Za-z]*$/);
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

  it('encodes index 0 of every axis as the bare version letter, and the default preset by its font', () => {
    expect(encodePreset(CODE_ZERO_PRESET)).toBe('a');
    expect(encodePreset(DEFAULT_PRESET)).toBe('a0001');
  });

  it('decodes a code written before the style axis as it was drawn then: Geist, in rhea', () => {
    expect(decodePreset('a')).toEqual({ ok: true, preset: { ...DEFAULT_PRESET, font: 'geist', style: 'rhea' } });
    const blue = encodePreset({ ...CODE_ZERO_PRESET, accent: 'blue' });
    expect(blue).toBe('a02');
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
    ['b12', { kind: 'unknown-version', version: 'b' }],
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
});
