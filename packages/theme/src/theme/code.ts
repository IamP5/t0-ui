import { PRESET_AXES, type ThemePreset } from './preset';

// Layout: a version letter, then one base62 digit per axis in PRESET_AXES order, holding
// the value's index. Trailing zeros are dropped. Codes stay valid when values or axes are
// appended: a missing digit decodes to index 0, which is the value the axis had before it could
// be chosen. So `a` is CODE_ZERO_PRESET, the default until 2026-12: Geist, in the rhea style the
// create page drew then. Today's DEFAULT_PRESET has Inter and is `a0001`.

export const PRESET_CODE_VERSION = 'a';

const DIGITS = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz';

export type PresetCodeError =
  | { readonly kind: 'empty' }
  | { readonly kind: 'unknown-version'; readonly version: string }
  | { readonly kind: 'too-long'; readonly length: number }
  | { readonly kind: 'invalid-character'; readonly position: number; readonly character: string }
  | { readonly kind: 'unknown-value'; readonly axis: string; readonly index: number };

export type DecodePresetResult =
  | { readonly ok: true; readonly preset: ThemePreset }
  | { readonly ok: false; readonly error: PresetCodeError };

export function encodePreset(preset: ThemePreset): string {
  const digits = PRESET_AXES.map((axis) => {
    const index = (axis.values as readonly string[]).indexOf(preset[axis.key]);
    if (index < 0) throw new RangeError(`${axis.key}: unknown value ${String(preset[axis.key])}`);
    return DIGITS[index];
  });
  return PRESET_CODE_VERSION + digits.join('').replace(/0+$/, '');
}

export function decodePreset(code: string): DecodePresetResult {
  if (code.length === 0) return fail({ kind: 'empty' });
  if (code[0] !== PRESET_CODE_VERSION) return fail({ kind: 'unknown-version', version: code[0] });
  const digits = code.slice(1);
  if (digits.length > PRESET_AXES.length) return fail({ kind: 'too-long', length: code.length });

  const preset: Record<string, string> = {};
  for (const [i, axis] of PRESET_AXES.entries()) {
    const character = digits[i] ?? '0';
    const index = DIGITS.indexOf(character);
    if (index < 0) return fail({ kind: 'invalid-character', position: i + 1, character });
    const value = axis.values[index];
    if (value === undefined) return fail({ kind: 'unknown-value', axis: axis.key, index });
    preset[axis.key] = value;
  }
  return { ok: true, preset: preset as ThemePreset };
}

const fail = (error: PresetCodeError): DecodePresetResult => ({ ok: false, error });
