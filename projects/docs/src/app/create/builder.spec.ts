import { DEFAULT_PRESET, STYLE_PRESETS, contrastIssues, encodePreset } from '@t0/theme';
import {
  DEFAULT_STATE,
  compileState,
  parsePresetInput,
  parseUrl,
  pickerRows,
  presetCommand,
  previewContext,
  resetState,
  setAxis,
  shadcnAddCommand,
  shuffle,
  themeStyle,
  toUrl,
  v0Url,
  type BuilderState,
} from './builder';
import { SHUFFLE_PRESETS } from './shuffle-presets';

describe('theme builder state', () => {
  it('changes the applied variables and the code when an axis changes', () => {
    const next = setAxis(DEFAULT_STATE, 'radius', 'small');
    expect(themeStyle(compileState(next), 'light')['--radius']).toBe('0.45rem');
    expect(themeStyle(compileState(DEFAULT_STATE), 'light')['--radius']).toBe('0.625rem');
    expect(toUrl(next).preset).not.toBe(toUrl(DEFAULT_STATE).preset);
  });

  it('applies dark colors over light ones for the dark preview', () => {
    const compiled = compileState(DEFAULT_STATE);
    expect(themeStyle(compiled, 'dark')['--background']).toBe(compiled.dark.background);
    expect(themeStyle(compiled, 'light')['--background']).toBe(compiled.light.background);
  });

  it('restores a preset and a custom primary from URL parameters', () => {
    const state: BuilderState = {
      preset: presetWith({ accent: 'teal', font: 'lora', shadow: 'hard' }),
      primary: 'oklch(0.6 0.2 30)',
    };
    const parsed = parseUrl(toUrl(state));
    expect(parsed).toEqual({ ok: true, state });
  });

  it('rejects a malformed code without touching the state', () => {
    expect(parseUrl({ preset: 'zz!' })).toMatchObject({
      ok: false,
      error: { kind: 'unknown-version' },
    });
    expect(parseUrl({ preset: 'a!' })).toMatchObject({
      ok: false,
      error: { kind: 'invalid-character' },
    });
  });

  it('picks a primary foreground that passes contrast for any custom color', () => {
    for (let h = 0; h < 360; h += 30) {
      for (const l of [0.25, 0.45, 0.6, 0.75, 0.92]) {
        for (const c of [0.02, 0.12, 0.25]) {
          const state = setPrimary(`oklch(${l} ${c} ${h})`);
          const issues = contrastIssues(compileState(state)).filter((i) =>
            i.surface.endsWith('primary'),
          );
          expect(issues, `oklch(${l} ${c} ${h})`).toEqual([]);
        }
      }
    }
  });

  it('drops the custom primary when a named accent is picked', () => {
    const state = setAxis(setPrimary('oklch(0.6 0.2 30)'), 'accent', 'blue');
    expect(state.primary).toBeNull();
    expect(encodePreset(state.preset)).toBe(toUrl(state).preset);
  });

  it('offers a shadcn add command only for presets the registry publishes', () => {
    const add = (state: BuilderState) => shadcnAddCommand(state, 'https://t0.dev');
    expect(add(DEFAULT_STATE)).toBe('npx shadcn@4.24.1 add https://t0.dev/r/theme.json');
    expect(add(setAxis(DEFAULT_STATE, 'accent', 'blue'))).toContain('/r/theme-blue.json');
    expect(add(setAxis(DEFAULT_STATE, 'baseColor', 'olive'))).toContain('/r/theme-olive.json');
    expect(add(setAxis(DEFAULT_STATE, 'motion', 'subtle'))).toContain(
      '/r/theme-motion-subtle.json',
    );
    expect(add(setAxis(DEFAULT_STATE, 'radius', 'small'))).toBeNull();
    // A theme item holds tokens, and a style changes none.
    expect(add(setAxis(DEFAULT_STATE, 'style', 'nova'))).toContain('/r/theme.json');
    expect(add(setAxis(DEFAULT_STATE, 'style', 'lyra'))).toBeNull();
    expect(add(setAxis(setAxis(DEFAULT_STATE, 'accent', 'blue'), 'motion', 'subtle'))).toBeNull();
    expect(add(setPrimary('oklch(0.6 0.2 30)'))).toBeNull();
  });

  it('opens in v0 only a preset the registry publishes', () => {
    const open = (state: BuilderState) => v0Url(state, 'https://t0.dev');
    const url = new URL(open(setAxis(DEFAULT_STATE, 'accent', 'blue'))!);
    expect(url.origin + url.pathname).toBe('https://v0.dev/chat/api/open');
    expect(url.searchParams.get('url')).toBe('https://t0.dev/r/theme-blue.json');
    expect(open(setAxis(DEFAULT_STATE, 'radius', 'small'))).toBeNull();
    expect(open(setPrimary('oklch(0.6 0.2 30)'))).toBeNull();
  });

  it('tells a previewed block the fonts and the corners of the preset', () => {
    expect(previewContext(DEFAULT_STATE)).toEqual({
      styleTitle: 'Rhea',
      font: 'Inter',
      fontHeading: null,
      rounded: true,
    });
    const preset = presetWith({ style: 'nova', font: 'geist', fontHeading: 'lora', radius: 'none' });
    expect(previewContext({ preset, primary: null })).toEqual({
      styleTitle: 'Nova',
      font: 'Geist',
      fontHeading: 'Lora',
      rounded: false,
    });
  });

  it("lists upstream's rows first and in upstream's order, each with the axis it stands for", () => {
    const rows = pickerRows(DEFAULT_STATE);
    expect(rows.map((row) => row.label)).toEqual(['Style', 'Base Color', 'Theme', 'Chart Color', 'Heading', 'Font', 'Icon Library', 'Radius', 'Menu', 'Menu Accent', 'Shadow', 'Tracking', 'Motion']);
    expect(rows.filter((row) => row.axis).map((row) => row.key)).toEqual(['style', 'baseColor', 'accent', 'fontHeading', 'font', 'radius', 'shadow', 'tracking', 'motion']);
    // A row with no axis offers its one value.
    for (const row of rows.filter((row) => !row.axis)) expect(row.groups.flatMap((group) => group.options)).toHaveLength(1);
  });

  it("draws Aa in the font rows in the card's own font, as upstream's page does at every preset", () => {
    for (const state of [DEFAULT_STATE, setAxis(setAxis(DEFAULT_STATE, 'font', 'lora'), 'fontHeading', 'geist-mono')]) {
      const glyphs = pickerRows(state).filter((row) => row.key === 'font' || row.key === 'fontHeading').map((row) => row.glyph);
      expect(glyphs).toEqual([{ kind: 'font' }, { kind: 'font' }]);
    }
  });

  it('names the value of a row as its menu does', () => {
    const rows = pickerRows(setAxis(setAxis(DEFAULT_STATE, 'radius', 'small'), 'accent', 'blue'));
    const shown = (label: string) => rows.find((row) => row.label === label)?.valueLabel;
    expect(shown('Style')).toBe('Rhea');
    expect(shown('Radius')).toBe('Small');
    expect(shown('Theme')).toBe('Blue');
    // The heading inherits the body font until it is given one.
    expect(shown('Heading')).toBe(shown('Font'));
  });

  it("offers the eight styles in upstream's order, and a style changes only the style and the radius upstream takes from it", () => {
    const row = (state: BuilderState, label: string) => pickerRows(state).find((found) => found.label === label)!;
    const options = (state: BuilderState, label: string) => row(state, label).groups.flatMap((group) => group.options);
    expect(options(DEFAULT_STATE, 'Style').map((option) => option.value)).toEqual(['vega', 'nova', 'maia', 'lyra', 'mira', 'luma', 'sera', 'rhea']);

    const chosen: BuilderState = { preset: presetWith({ accent: 'teal', font: 'lora', radius: 'small', shadow: 'hard' }), primary: 'oklch(0.6 0.2 30)' };
    expect(setAxis(chosen, 'style', 'vega')).toEqual({ ...chosen, preset: { ...chosen.preset, style: 'vega' } });
    // design-system-provider.tsx: lyra and sera have square corners only.
    for (const style of ['lyra', 'sera'] as const) {
      const square = setAxis(chosen, 'style', style);
      expect(square).toEqual({ ...chosen, preset: { ...chosen.preset, style, radius: 'none' } });
      expect(setAxis(square, 'radius', 'large').preset.radius).toBe('none');
      expect(row(square, 'Radius').disabled).toBe(true);
    }
    // The radius a square style took is not given back, as upstream does not.
    expect(setAxis(setAxis(chosen, 'style', 'lyra'), 'style', 'vega').preset.radius).toBe('none');

    // radius-picker.tsx: rhea has no large radius.
    expect(row(DEFAULT_STATE, 'Radius').disabled).toBe(false);
    expect(options(DEFAULT_STATE, 'Radius').filter((option) => option.disabled).map((option) => option.value)).toEqual(['large']);
    expect(setAxis(DEFAULT_STATE, 'radius', 'large').preset.radius).toBe('default');
    const large = setAxis(setAxis(DEFAULT_STATE, 'style', 'nova'), 'radius', 'large');
    expect(large.preset.radius).toBe('large');
    expect(options(large, 'Radius').some((option) => option.disabled)).toBe(false);
    expect(setAxis(large, 'style', 'rhea').preset.radius).toBe('default');
  });

  it("resets to the preset of the chosen style, which for rhea is the default preset", () => {
    const changed = setAxis(setAxis({ ...DEFAULT_STATE, primary: 'oklch(0.6 0.2 30)' }, 'font', 'lora'), 'shadow', 'hard');
    expect(resetState(changed)).toEqual(DEFAULT_STATE);
    expect(DEFAULT_STATE.preset).toEqual(DEFAULT_PRESET);
    // use-reset.tsx keeps the style and takes the rest from that style's preset.
    expect(resetState(setAxis(changed, 'style', 'sera'))).toEqual({ preset: STYLE_PRESETS.sera, primary: null });
    expect(resetState(setAxis(changed, 'style', 'nova')).preset).toMatchObject({ style: 'nova', font: 'geist' });
  });

  it('shuffles to a preset of the upstream list, as decoded, and drops the custom primary', () => {
    const presets = SHUFFLE_PRESETS.map((code) => parseUrl({ preset: code })).map((parsed) => (parsed.ok ? parsed.state.preset : null));
    const from = setPrimary('oklch(0.6 0.2 250)');
    const first = shuffle(from, () => 0);
    const last = shuffle(from, () => 0.999);
    expect(first).toEqual({ preset: presets[0], primary: null });
    expect(last).toEqual({ preset: presets[SHUFFLE_PRESETS.length - 1], primary: null });
    for (let i = 0; i < SHUFFLE_PRESETS.length; i++)
      expect(shuffle(DEFAULT_STATE, () => (i + 0.5) / SHUFFLE_PRESETS.length).preset).toEqual(presets[i]);
  });

  it('keeps shadow, tracking and motion, which upstream has no axis for', () => {
    const from: BuilderState = { preset: presetWith({ shadow: 'hard', tracking: 'wide', motion: 'none' }), primary: null };
    const next = shuffle(from, () => 0.5);
    expect(next.preset).toMatchObject({ shadow: 'hard', tracking: 'wide', motion: 'none' });
    expect(next.preset.style).not.toBe(from.preset.style);
  });

  it('never shuffles to the preset that is applied', () => {
    const applied = parseUrl({ preset: SHUFFLE_PRESETS[0] });
    if (!applied.ok) throw new Error('upstream code');
    // 0 would pick the first code, which is the applied one: the list without it starts at the second.
    expect(shuffle(applied.state, () => 0).preset).toEqual(shuffle(DEFAULT_STATE, () => 1.5 / SHUFFLE_PRESETS.length).preset);
    for (let i = 0; i < 200; i++) {
      const random = Math.random();
      expect(shuffle(applied.state, () => random).preset).not.toEqual(applied.state.preset);
    }
  });

  it('decodes the upstream list into presets t0 draws, each different', () => {
    const codes = SHUFFLE_PRESETS.map((code) => {
      const parsed = parseUrl({ preset: code });
      return parsed.ok ? toUrl(parsed.state).preset : `invalid ${code}`;
    });
    expect(SHUFFLE_PRESETS).toHaveLength(25);
    expect(new Set(codes).size).toBe(SHUFFLE_PRESETS.length);
    expect(codes.filter((code) => !code.startsWith('b'))).toEqual([]);
  });

  it('writes the preset as a flag and reads it back with or without the flag', () => {
    const state = setAxis(DEFAULT_STATE, 'radius', 'small');
    const code = toUrl(state).preset;
    expect(presetCommand(state)).toBe(`--preset ${code}`);
    expect(parsePresetInput(presetCommand(state), DEFAULT_STATE)).toEqual(state);
    expect(parsePresetInput(` ${code} `, DEFAULT_STATE)).toEqual(state);
    expect(parsePresetInput('zz!', DEFAULT_STATE)).toBeNull();
    expect(parsePresetInput('', DEFAULT_STATE)).toBeNull();
    expect(parsePresetInput(code, setPrimary('oklch(0.6 0.2 250)'))?.primary).toBe('oklch(0.6 0.2 250)');
  });
});

function presetWith(change: Partial<BuilderState['preset']>): BuilderState['preset'] {
  return { ...DEFAULT_STATE.preset, ...change };
}

function setPrimary(primary: string): BuilderState {
  return { ...DEFAULT_STATE, primary };
}
