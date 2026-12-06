import { describe, expect, it } from 'vitest';

import { motionLevelVars } from '../motion';
import { decodePreset, encodePreset } from './code';
import { MOTION_LEVEL_SELECTOR, compileTheme, themeToCss } from './compile';
import { DEFAULT_PRESET, MOTION_LEVELS } from './preset';

describe('motion axis', () => {
  it('adds nothing to the stylesheet at the default level', () => {
    const compiled = compileTheme(DEFAULT_PRESET);
    expect(compiled.motion).toEqual({});
    expect(themeToCss(compiled)).not.toContain('--motion-');
  });

  it.each(MOTION_LEVELS.filter((level) => level !== 'default'))(
    'sets the %s level only while no data-motion attribute is present',
    (level) => {
      const compiled = compileTheme({ ...DEFAULT_PRESET, motion: level });
      expect(compiled.motion).toEqual(motionLevelVars(level));
      const css = themeToCss(compiled);
      expect(css).toContain(`${MOTION_LEVEL_SELECTOR} {`);
      expect(css).toContain(`--motion-speed: ${motionLevelVars(level)['--motion-speed']};`);
    },
  );

  it('keeps codes written before the axis existed valid', () => {
    const before = encodePreset({ ...DEFAULT_PRESET, tracking: 'wide' });
    const decoded = decodePreset(before);
    expect(decoded).toEqual({ ok: true, preset: { ...DEFAULT_PRESET, tracking: 'wide' } });
  });
});
