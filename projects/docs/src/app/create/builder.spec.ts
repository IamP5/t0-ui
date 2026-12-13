import { contrastIssues, encodePreset } from '@t0/theme';
import {
  DEFAULT_STATE,
  compileState,
  parsePresetInput,
  parseUrl,
  pickerRows,
  presetCommand,
  previewContext,
  setAxis,
  shadcnAddCommand,
  shuffle,
  themeStyle,
  toUrl,
  v0Url,
  type BuilderState,
} from './builder';

describe('theme builder state', () => {
  it('changes the applied variables and the code when an axis changes', () => {
    const next = setAxis(DEFAULT_STATE, 'radius', 'large');
    expect(themeStyle(compileState(next), 'light')['--radius']).toBe('0.875rem');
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
    expect(add(setAxis(DEFAULT_STATE, 'radius', 'large'))).toBeNull();
    expect(add(setAxis(setAxis(DEFAULT_STATE, 'accent', 'blue'), 'motion', 'subtle'))).toBeNull();
    expect(add(setPrimary('oklch(0.6 0.2 30)'))).toBeNull();
  });

  it('opens in v0 only a preset the registry publishes', () => {
    const open = (state: BuilderState) => v0Url(state, 'https://t0.dev');
    const url = new URL(open(setAxis(DEFAULT_STATE, 'accent', 'blue'))!);
    expect(url.origin + url.pathname).toBe('https://v0.dev/chat/api/open');
    expect(url.searchParams.get('url')).toBe('https://t0.dev/r/theme-blue.json');
    expect(open(setAxis(DEFAULT_STATE, 'radius', 'large'))).toBeNull();
    expect(open(setPrimary('oklch(0.6 0.2 30)'))).toBeNull();
  });

  it('tells a previewed block the fonts and the corners of the preset', () => {
    expect(previewContext(DEFAULT_STATE)).toEqual({
      styleTitle: 'Nova',
      font: 'Geist',
      fontHeading: null,
      rounded: true,
    });
    const preset = presetWith({ font: 'inter', fontHeading: 'lora', radius: 'none' });
    expect(previewContext({ preset, primary: null })).toEqual({
      styleTitle: 'Nova',
      font: 'Inter',
      fontHeading: 'Lora',
      rounded: false,
    });
  });

  it("lists upstream's rows first and in upstream's order, each with the axis it stands for", () => {
    const rows = pickerRows(DEFAULT_STATE);
    expect(rows.map((row) => row.label)).toEqual(['Style', 'Base Color', 'Theme', 'Chart Color', 'Heading', 'Font', 'Icon Library', 'Radius', 'Menu', 'Menu Accent', 'Shadow', 'Tracking', 'Motion']);
    expect(rows.filter((row) => row.axis).map((row) => row.key)).toEqual(['baseColor', 'accent', 'fontHeading', 'font', 'radius', 'shadow', 'tracking', 'motion']);
    // A row with no axis offers its one value.
    for (const row of rows.filter((row) => !row.axis)) expect(row.groups.flatMap((group) => group.options)).toHaveLength(1);
  });

  it('names the value of a row as its menu does', () => {
    const rows = pickerRows(setAxis(setAxis(DEFAULT_STATE, 'radius', 'large'), 'accent', 'blue'));
    const shown = (label: string) => rows.find((row) => row.label === label)?.valueLabel;
    expect(shown('Radius')).toBe('Large');
    expect(shown('Theme')).toBe('Blue');
    // The heading inherits the body font until it is given one.
    expect(shown('Heading')).toBe(shown('Font'));
  });

  it('shuffles every axis of the preset and drops the custom primary', () => {
    const first = shuffle(() => 0);
    const last = shuffle(() => 0.999);
    expect(first.primary).toBeNull();
    expect(toUrl(first).preset).not.toBe(toUrl(last).preset);
    expect(parseUrl(toUrl(last))).toEqual({ ok: true, state: last });
  });

  it('writes the preset as a flag and reads it back with or without the flag', () => {
    const state = setAxis(DEFAULT_STATE, 'radius', 'large');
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
