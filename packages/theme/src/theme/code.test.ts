import { describe, expect, it } from 'vitest';

import { decodePreset, encodePreset } from './code';
import { DEFAULT_PRESET, PRESET_AXES, type ThemePreset } from './preset';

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
    };
    const code = encodePreset(preset);
    expect(code.length).toBeLessThanOrEqual(1 + PRESET_AXES.length);
    expect(decodePreset(code)).toEqual({ ok: true, preset });
  });

  it('encodes the default preset as the bare version letter', () => {
    expect(encodePreset(DEFAULT_PRESET)).toBe('a');
  });

  it('decodes a code written before later axes existed, defaulting the missing axes', () => {
    const blue = encodePreset({ ...DEFAULT_PRESET, accent: 'blue' });
    expect(blue).toBe('a02');
    expect(decodePreset('a02')).toEqual({
      ok: true,
      preset: { ...DEFAULT_PRESET, accent: 'blue' },
    });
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

  it('keeps every axis within one base62 digit', () => {
    for (const axis of PRESET_AXES) expect(axis.values.length).toBeLessThanOrEqual(62);
  });
});
