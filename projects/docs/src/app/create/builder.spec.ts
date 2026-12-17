import { DEFAULT_PRESET, MENU_COLORS, SHADCN_PRESET, STYLE_ORDER, STYLE_PRESETS, contrastIssues, encodePreset, isTranslucentMenu } from '@t0/theme';
import {
  DEFAULT_STATE,
  LOCKABLE,
  compileState,
  parsePresetInput,
  parseUrl,
  pickerRows,
  presetCommand,
  previewContext,
  previewOf,
  resetState,
  setAxis,
  setMenuChoice,
  initCommand,
  shadcnAddCommand,
  shuffle,
  themeItemName,
  themeStyle,
  toUrl,
  v0Url,
  type BuilderState,
  type LockKey,
} from './builder';
import { SHUFFLE_PRESETS } from './shuffle-presets';

/** shadcn's default, rhea with a solid menu, which its own pickers start from. */
const SOLID: BuilderState = { preset: SHADCN_PRESET, primary: null };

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

  // Upstream's design-system-provider.tsx sets `--font-sans` to the body font whatever its type, and
  // `--font-heading` to the heading font or the body font. The theme names a serif or mono body in
  // its own variable, which the preview does not read.
  it('draws the body font as --font-sans and an inherited heading as the body font, of every type', () => {
    const fonts = (font: 'inter' | 'lora' | 'jetbrains-mono', fontHeading: 'inherit' | 'playfair-display' = 'inherit') => {
      const style = themeStyle(compileState(setAxis(setAxis(DEFAULT_STATE, 'font', font), 'fontHeading', fontHeading)), 'light');
      return [style['--font-sans'], style['--font-heading'], style['--font-mono'], style['--font-serif']];
    };
    const geistMono = "'Geist Mono Variable', monospace";
    expect(fonts('inter')).toEqual(["'Inter Variable', sans-serif", "'Inter Variable', sans-serif", geistMono, undefined]);
    expect(fonts('lora')).toEqual(["'Lora Variable', serif", "'Lora Variable', serif", geistMono, undefined]);
    expect(fonts('jetbrains-mono')).toEqual(["'JetBrains Mono Variable', monospace", "'JetBrains Mono Variable', monospace", "'JetBrains Mono Variable', monospace", undefined]);
    expect(fonts('lora', 'playfair-display')[1]).toBe("'Playfair Display Variable', serif");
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

  it('gives one command that sets an app up with everything the state holds', () => {
    const address = (state: BuilderState) => {
      const [, url] = /^npx shadcn@4\.24\.1 add "([^"]+)" --overwrite$/.exec(initCommand(state, 'https://t0.dev')) ?? [];
      return new URL(url!);
    };
    expect(initCommand(DEFAULT_STATE, 'https://t0.dev')).toBe(
      `npx shadcn@4.24.1 add "https://t0.dev/r/init?preset=${encodePreset(DEFAULT_PRESET)}" --overwrite`,
    );
    const state: BuilderState = { ...setAxis(setAxis(setPrimary('oklch(0.6 0.2 30)'), 'style', 'maia'), 'shadow', 'hard') };
    // The address takes the parameters of the page, so reading it back gives the state.
    const { searchParams } = address(state);
    expect(parseUrl({ preset: searchParams.get('preset'), primary: searchParams.get('primary') })).toEqual({ ok: true, state });
    expect(address(DEFAULT_STATE).searchParams.has('primary')).toBe(false);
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
      styleTitle: 't0',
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
    expect(rows.map((row) => row.key)).toEqual([
      'style',
      'baseColor',
      'accent',
      'chartColor',
      'fontHeading',
      'font',
      'iconLibrary',
      'radius',
      'menuColor',
      'menuAccent',
      'shadow',
      'tracking',
      'motion',
    ]);
  });

  // icon-library-picker.tsx.
  it("offers shadcn's five icon libraries in its order, by their titles, and draws the mark of the chosen one", () => {
    const row = (state: BuilderState) => pickerRows(state).find((row) => row.key === 'iconLibrary')!;
    expect(row(DEFAULT_STATE).groups).toEqual([
      {
        options: [
          { value: 'lucide', label: 'Lucide' },
          { value: 'tabler', label: 'Tabler Icons' },
          { value: 'hugeicons', label: 'HugeIcons' },
          { value: 'phosphor', label: 'Phosphor Icons' },
          { value: 'remixicon', label: 'Remix Icon' },
        ],
      },
    ]);
    expect(row(DEFAULT_STATE)).toMatchObject({ value: 'lucide', valueLabel: 'Lucide', glyph: { kind: 'logo', library: 'lucide' } });
    const phosphor = setAxis(DEFAULT_STATE, 'iconLibrary', 'phosphor');
    expect(row(phosphor)).toMatchObject({ value: 'phosphor', valueLabel: 'Phosphor Icons', glyph: { kind: 'logo', library: 'phosphor' } });
    // The library is in the code, and a highlighted one is previewed as any axis is.
    expect(parseUrl({ preset: toUrl(phosphor).preset })).toEqual({ ok: true, state: phosphor });
    expect(previewOf(DEFAULT_STATE, { key: 'iconLibrary', value: 'tabler' }).preset.iconLibrary).toBe('tabler');
    // registry/config.ts: the preset of maia and of mira draws Hugeicons, and that of lyra Phosphor.
    expect(STYLE_ORDER.map((style) => resetState(setAxis(phosphor, 'style', style)).preset.iconLibrary)).toEqual(
      STYLE_ORDER.map((style) => ({ maia: 'hugeicons', mira: 'hugeicons', lyra: 'phosphor' })[style as string] ?? 'lucide'),
    );
    // A theme item holds tokens, so the library does not make a state one the registry lacks.
    expect(themeItemName(phosphor)).toBe(themeItemName(DEFAULT_STATE));
  });

  it("takes the icon library of each of upstream's Shuffle presets, and writes it back", () => {
    // What decodePreset of shadcn/preset 4.24.1 reads from each code of SHUFFLE_PRESETS, in order.
    const upstream = 'lucide,lucide,lucide,remixicon,remixicon,remixicon,phosphor,hugeicons,lucide,phosphor,phosphor,lucide,lucide,hugeicons,hugeicons,remixicon,lucide,phosphor,lucide,hugeicons,lucide,lucide,phosphor,remixicon,lucide'.split(',');
    const states = SHUFFLE_PRESETS.map((code) => parseUrl({ preset: code }));
    expect(states.map((parsed) => parsed.ok && parsed.state.preset.iconLibrary)).toEqual(upstream);
    expect(states.map((parsed) => parsed.ok && parseUrl({ preset: toUrl(parsed.state).preset })).map((parsed) => parsed && parsed.ok && parsed.state.preset.iconLibrary)).toEqual(upstream);
    // Shuffle draws the library with the rest of the preset.
    expect(SHUFFLE_PRESETS.map((_, i) => shuffle(DEFAULT_STATE, () => (i + 0.5) / SHUFFLE_PRESETS.length).preset.iconLibrary)).toEqual(upstream);
  });

  // chart-color-picker.tsx.
  it('offers the charts the colors the theme has, and names the base color first', () => {
    const row = (state: BuilderState) => pickerRows(state).find((row) => row.key === 'chartColor')!;
    const theme = (state: BuilderState) => pickerRows(state).find((row) => row.key === 'accent')!;
    expect(row(DEFAULT_STATE).valueLabel).toBe('Neutral');
    expect(row(DEFAULT_STATE).groups).toEqual(theme(DEFAULT_STATE).groups);
    expect(row(DEFAULT_STATE).groups.map((group) => group.options.length)).toEqual([1, 17]);
    // The charts of the base color follow the base color, as upstream's fall back to it.
    const stone = setAxis(DEFAULT_STATE, 'baseColor', 'stone');
    expect(row(stone).valueLabel).toBe('Stone');
    expect(stone.preset.chartColor).toBe('base');
    // A chart color is the charts alone: the theme stays, and the swatch is the color's primary, as the theme's row draws it.
    const emerald = setAxis(setAxis(DEFAULT_STATE, 'accent', 'blue'), 'chartColor', 'emerald');
    expect(emerald.preset).toMatchObject({ accent: 'blue', chartColor: 'emerald' });
    expect(row(emerald).valueLabel).toBe('Emerald');
    expect(row(emerald).glyph).toEqual(theme(setAxis(DEFAULT_STATE, 'accent', 'emerald')).glyph);
    expect(row(DEFAULT_STATE).glyph).toEqual(theme(DEFAULT_STATE).glyph);
    const compiled = compileState(emerald);
    const charts = (state: BuilderState) => compileState(state).light['chart-1'];
    expect(charts(emerald)).toBe(charts(setAxis(DEFAULT_STATE, 'chartColor', 'emerald')));
    expect(charts(emerald)).not.toBe(charts(DEFAULT_STATE));
    expect(compiled.light.primary).toBe(compileState(setAxis(DEFAULT_STATE, 'accent', 'blue')).light.primary);
    // theme-picker.tsx sets the theme alone: the charts stay in their own color.
    expect(charts(setAxis(DEFAULT_STATE, 'accent', 'emerald'))).toBe(charts(DEFAULT_STATE));
  });

  // menu-picker.tsx.
  it("asks the menu's color and its surface apart, and names the two as one value", () => {
    const row = (state: BuilderState, dark = false) => pickerRows(state, dark).find((row) => row.key === 'menuColor')!;
    const menu = (menuColor: BuilderState['preset']['menuColor']): BuilderState => ({ preset: presetWith({ menuColor }), primary: null });
    expect(MENU_COLORS.map((menuColor) => row(menu(menuColor)).valueLabel)).toEqual(['Default / Solid', 'Inverted / Solid', 'Default / Translucent', 'Inverted / Translucent']);
    expect(row(SOLID).groups).toEqual([
      {
        label: 'Color',
        choice: { name: 'color', value: 'default' },
        options: [
          { value: 'default', label: 'Default' },
          { value: 'inverted', label: 'Inverted', disabled: false },
        ],
      },
      {
        label: 'Appearance',
        choice: { name: 'surface', value: 'solid' },
        options: [
          { value: 'solid', label: 'Solid' },
          { value: 'translucent', label: 'Translucent' },
        ],
      },
    ]);
    expect(row(menu('inverted-translucent')).groups.map((group) => group.choice?.value)).toEqual(['inverted', 'translucent']);
    // Every menu of a dark page is dark, so upstream offers no inverted one there.
    expect(row(SOLID, true).groups[0]!.options[1]).toEqual({ value: 'inverted', label: 'Inverted', disabled: true });
  });

  it('sets one half of the menu color and keeps the other', () => {
    const inverted = setMenuChoice(SOLID, 'color', 'inverted', 'subtle');
    expect(inverted.preset.menuColor).toBe('inverted');
    const both = setMenuChoice(inverted, 'surface', 'translucent', 'subtle');
    expect(both.preset.menuColor).toBe('inverted-translucent');
    expect(setMenuChoice(both, 'color', 'default', 'subtle').preset.menuColor).toBe('default-translucent');
    expect(setMenuChoice(both, 'surface', 'solid', 'subtle').preset.menuColor).toBe('inverted');
    expect(setMenuChoice(SOLID, 'surface', 'frosted', 'subtle')).toBe(SOLID);
    expect(setMenuChoice(SOLID, 'color', 'solid', 'subtle')).toBe(SOLID);
    expect({ ...both.preset, menuColor: 'default' }).toEqual(SOLID.preset);
  });

  it('gives a translucent menu the subtle accent, and a menu made solid again the accent it had', () => {
    const bold = setAxis(SOLID, 'menuAccent', 'bold');
    expect(bold.preset.menuAccent).toBe('bold');
    // The page hands in the accent the solid menu had last.
    const translucent = setMenuChoice(bold, 'surface', 'translucent', 'bold');
    expect(translucent.preset).toMatchObject({ menuColor: 'default-translucent', menuAccent: 'subtle' });
    expect(setMenuChoice(translucent, 'color', 'inverted', 'bold').preset).toMatchObject({ menuColor: 'inverted-translucent', menuAccent: 'subtle' });
    expect(setMenuChoice(translucent, 'surface', 'solid', 'bold').preset).toMatchObject({ menuColor: 'default', menuAccent: 'bold' });
    // The color of a solid menu leaves its accent.
    expect(setMenuChoice(bold, 'color', 'inverted', 'subtle').preset).toMatchObject({ menuColor: 'inverted', menuAccent: 'bold' });
    // accent-picker.tsx: Bold is not offered for a translucent menu, and is not taken for one.
    const accent = (state: BuilderState) => pickerRows(state).find((row) => row.key === 'menuAccent')!;
    expect(accent(SOLID).groups).toEqual([{ options: [{ value: 'subtle', label: 'Subtle' }, { value: 'bold', label: 'Bold', disabled: false }] }]);
    expect(accent(translucent).groups[0]!.options[1]!.disabled).toBe(true);
    expect(setAxis(translucent, 'menuAccent', 'bold').preset.menuAccent).toBe('subtle');
    // Its mark is filled for the bold accent.
    expect(accent(SOLID).glyph).toEqual({ kind: 'icon', name: 'menu-accent', fill: 'faint' });
    expect(accent(bold).glyph).toEqual({ kind: 'icon', name: 'menu-accent', fill: 'full' });
    expect(accent(bold).valueLabel).toBe('Bold');
  });

  it('draws the bold accent as the primary, and carries the three options in the code and the link', () => {
    const state: BuilderState = { preset: presetWith({ style: 'rhea', accent: 'violet', menuColor: 'inverted', menuAccent: 'bold', chartColor: 'emerald' }), primary: null };
    const compiled = compileState(state);
    expect(compiled.light.accent).toBe(compiled.light.primary);
    expect(compiled.dark['accent-foreground']).toBe(compiled.dark['primary-foreground']);
    expect(compiled.menuColor).toBe('inverted');
    // shadcn's own code for this preset: packages/theme/src/theme/code.test.ts holds where it is from.
    expect(toUrl(state).preset).toBe('b2DcW8Pcn');
    expect(parseUrl(toUrl(state))).toEqual({ ok: true, state });
    expect(parsePresetInput('--preset b2DcW8Pcn', DEFAULT_STATE)).toEqual(state);
    // A custom primary is the bold accent too.
    const custom = compileState({ ...state, primary: 'oklch(0.6 0.2 250)' });
    expect(custom.light.accent).toBe('oklch(0.6 0.2 250)');
    expect(custom.light['accent-foreground']).toBe(custom.light['primary-foreground']);
    // The registry publishes no item for a menu or a chart option: the page gives the CSS.
    expect(themeItemName(state)).toBeNull();
    expect(themeItemName({ preset: presetWith({ menuColor: 'inverted' }), primary: null })).toBeNull();
    expect(themeItemName({ preset: presetWith({ chartColor: 'blue' }), primary: null })).toBeNull();
  });

  it("draws Aa in the font rows in the card's own font, as upstream's page does at every preset", () => {
    for (const state of [DEFAULT_STATE, setAxis(setAxis(DEFAULT_STATE, 'font', 'lora'), 'fontHeading', 'geist-mono')]) {
      const glyphs = pickerRows(state).filter((row) => row.key === 'font' || row.key === 'fontHeading').map((row) => row.glyph);
      expect(glyphs).toEqual([{ kind: 'font' }, { kind: 'font' }]);
    }
  });

  it("lists upstream's fonts in the Font and Heading pickers, grouped by type as font-picker.tsx groups them", () => {
    const groups = (key: 'font' | 'fontHeading') =>
      pickerRows(DEFAULT_STATE)
        .find((row) => row.key === key)!
        .groups.map((group) => [group.label ?? null, group.options.map((option) => option.label)]);
    const fonts = [
      ['Sans', ['Geist', 'Inter', 'Noto Sans', 'Nunito Sans', 'Figtree', 'Roboto', 'Raleway', 'DM Sans', 'Public Sans', 'Outfit', 'Oxanium', 'Manrope', 'Space Grotesk', 'Montserrat', 'IBM Plex Sans', 'Source Sans 3', 'Instrument Sans']],
      ['Mono', ['Geist Mono', 'JetBrains Mono']],
      ['Serif', ['Noto Serif', 'Roboto Slab', 'Merriweather', 'Lora', 'Playfair Display', 'EB Garamond', 'Instrument Serif']],
    ];
    expect(groups('font')).toEqual(fonts);
    // The heading's first item is the body font it inherits.
    expect(groups('fontHeading')).toEqual([[null, ['Inter']], ...fonts]);
  });

  // shadcn's decoder on each code of the list: its font and its heading font.
  it('reads the fonts of every code of the Shuffle list as upstream does', () => {
    const upstream = [
      ['geist', 'inherit'], ['dm-sans', 'outfit'], ['inter', 'inherit'], ['raleway', 'inherit'], ['geist-mono', 'instrument-sans'],
      ['noto-sans', 'eb-garamond'], ['oxanium', 'geist'], ['outfit', 'raleway'], ['inter', 'inherit'], ['public-sans', 'inherit'],
      ['roboto-slab', 'public-sans'], ['ibm-plex-sans', 'inherit'], ['inter', 'inherit'], ['outfit', 'oxanium'], ['geist', 'inherit'],
      ['noto-serif', 'public-sans'], ['inter', 'inherit'], ['ibm-plex-sans', 'space-grotesk'], ['inter', 'inherit'], ['ibm-plex-sans', 'merriweather'],
      ['dm-sans', 'noto-serif'], ['inter', 'inherit'], ['ibm-plex-sans', 'source-sans-3'], ['jetbrains-mono', 'merriweather'], ['inter', 'inherit'],
    ];
    expect(SHUFFLE_PRESETS).toHaveLength(upstream.length);
    const fonts = SHUFFLE_PRESETS.map((code) => {
      const parsed = parseUrl({ preset: code });
      return parsed.ok ? [parsed.state.preset.font, parsed.state.preset.fontHeading] : null;
    });
    expect(fonts).toEqual(upstream);
  });

  it("gives t0 the fonts of the default, and each other style preset upstream's: sera is in Noto Sans with Playfair Display headings", () => {
    expect(Object.fromEntries(Object.entries(STYLE_PRESETS).map(([style, preset]) => [style, [preset.font, preset.fontHeading]]))).toEqual({
      t0: ['inter', 'inherit'],
      vega: ['inter', 'inherit'],
      nova: ['geist', 'inherit'],
      maia: ['figtree', 'inherit'],
      lyra: ['jetbrains-mono', 'inherit'],
      mira: ['inter', 'inherit'],
      luma: ['inter', 'inherit'],
      rhea: ['inter', 'inherit'],
      sera: ['noto-sans', 'playfair-display'],
    });
  });

  it('names the value of a row as its menu does', () => {
    const rows = pickerRows(setAxis(setAxis(DEFAULT_STATE, 'radius', 'small'), 'accent', 'blue'));
    const shown = (label: string) => rows.find((row) => row.label === label)?.valueLabel;
    expect(shown('Style')).toBe('t0');
    expect(shown('Radius')).toBe('Small');
    expect(shown('Theme')).toBe('Blue');
    // The heading inherits the body font until it is given one.
    expect(shown('Heading')).toBe(shown('Font'));
  });

  it("offers t0 and then the eight styles of upstream in its order, and a style changes only the style and the radius upstream takes from it", () => {
    const row = (state: BuilderState, label: string) => pickerRows(state).find((found) => found.label === label)!;
    const options = (state: BuilderState, label: string) => row(state, label).groups.flatMap((group) => group.options);
    expect(options(DEFAULT_STATE, 'Style').map((option) => option.value)).toEqual(['t0', 'vega', 'nova', 'maia', 'lyra', 'mira', 'luma', 'sera', 'rhea']);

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
    expect(row(SOLID, 'Radius').disabled).toBe(false);
    expect(options(SOLID, 'Radius').filter((option) => option.disabled).map((option) => option.value)).toEqual(['large']);
    expect(setAxis(SOLID, 'radius', 'large').preset.radius).toBe('default');
    const large = setAxis(setAxis(SOLID, 'style', 'nova'), 'radius', 'large');
    expect(large.preset.radius).toBe('large');
    expect(options(large, 'Radius').some((option) => option.disabled)).toBe(false);
    expect(setAxis(large, 'style', 'rhea').preset.radius).toBe('default');
  });

  it("resets to the preset of the chosen style, which for t0 is the default preset", () => {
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

  it('keeps each locked axis over the drawn preset, as use-random.tsx does, and takes the rest from it', () => {
    const from: BuilderState = {
      preset: presetWith({ style: 'maia', baseColor: 'stone', accent: 'teal', chartColor: 'rose', font: 'lora', fontHeading: 'geist', radius: 'small', menuColor: 'inverted', menuAccent: 'bold', iconLibrary: 'tabler' }),
      primary: null,
    };
    const unlocked = shuffle(from, () => 0.3);
    for (const key of LOCKABLE) {
      const locked = shuffle(from, () => 0.3, new Set<LockKey>([key]));
      // A bold accent gives way on a drawn translucent menu, as upstream's normalizeDesignSystemParams has it.
      const kept = key === 'menuAccent' && isTranslucentMenu(unlocked.preset.menuColor) ? 'subtle' : from.preset[key];
      expect(locked.preset[key]).toBe(kept);
      // The other axes are the drawn preset's, settled as a pick would settle them.
      const others = Object.keys(from.preset).filter((k) => k !== key && k !== 'radius' && k !== 'menuAccent');
      for (const other of others) expect(locked.preset[other as keyof typeof locked.preset]).toBe(unlocked.preset[other as keyof typeof unlocked.preset]);
    }
    // Every axis locked: the state stays, though the draw skipped only the applied preset.
    const all = shuffle(from, () => 0.3, new Set(LOCKABLE));
    expect(all).toEqual(from);
    // The drawn preset has another library than the state, so the lock is what keeps it.
    expect(unlocked.preset.iconLibrary).not.toBe('tabler');
    expect(shuffle(from, () => 0.3, new Set<LockKey>(['iconLibrary'])).preset.iconLibrary).toBe('tabler');
  });

  it('skips the applied preset before the locks, as upstream compares the code of the state', () => {
    const applied = parseUrl({ preset: SHUFFLE_PRESETS[0] });
    if (!applied.ok) throw new Error('upstream code');
    const locks = new Set<LockKey>(['style']);
    // 0 still skips the applied code, so it draws the second one, and keeps the style.
    const second = parseUrl({ preset: SHUFFLE_PRESETS[1] });
    if (!second.ok) throw new Error('upstream code');
    const next = shuffle(applied.state, () => 0, locks);
    expect(next.preset).toMatchObject({ ...second.state.preset, style: applied.state.preset.style, radius: next.preset.radius, menuAccent: next.preset.menuAccent });
  });

  it('keeps a custom primary only when the theme is locked', () => {
    const from = setPrimary('oklch(0.6 0.2 250)');
    expect(shuffle(from, () => 0.5, new Set<LockKey>(['accent']))).toMatchObject({ primary: from.primary, preset: { accent: from.preset.accent } });
    expect(shuffle(from, () => 0.5, new Set<LockKey>(['style'])).primary).toBeNull();
  });

  it('settles a locked value the drawn preset cannot hold, as a pick does', () => {
    const large: BuilderState = { preset: presetWith({ style: 'nova', radius: 'large' }), primary: null };
    const squareCodes = SHUFFLE_PRESETS.map((code, i) => [i, parseUrl({ preset: code })] as const).filter(
      ([, parsed]) => parsed.ok && (parsed.state.preset.style === 'lyra' || parsed.state.preset.style === 'sera'),
    );
    expect(squareCodes.length).toBeGreaterThan(0);
    for (const [i] of squareCodes) {
      const next = shuffle(large, () => (i + 0.5) / SHUFFLE_PRESETS.length, new Set<LockKey>(['radius']));
      expect(next.preset.radius).toBe('none');
    }
  });

  it('previews the state a click would commit, and the state itself with nothing highlighted', () => {
    const from: BuilderState = { preset: presetWith({ menuColor: 'default', menuAccent: 'bold' }), primary: 'oklch(0.6 0.2 30)' };
    expect(previewOf(from, null)).toBe(from);
    expect(previewOf(from, { key: 'radius', value: 'small' })).toEqual(setAxis(from, 'radius', 'small'));
    expect(previewOf(from, { key: 'accent', value: 'blue' }).primary).toBeNull();
    // menu-picker.tsx previewSurface: a translucent menu has the subtle accent, a solid one the last solid accent.
    expect(previewOf(from, { choice: 'surface', value: 'translucent', solidAccent: 'bold' }).preset).toMatchObject({ menuColor: 'default-translucent', menuAccent: 'subtle' });
    const translucent: BuilderState = { preset: presetWith({ menuColor: 'default-translucent', menuAccent: 'subtle' }), primary: null };
    expect(previewOf(translucent, { choice: 'surface', value: 'solid', solidAccent: 'bold' }).preset).toMatchObject({ menuColor: 'default', menuAccent: 'bold' });
    expect(previewOf(translucent, { choice: 'color', value: 'inverted', solidAccent: 'bold' }).preset).toMatchObject({ menuColor: 'inverted-translucent', menuAccent: 'subtle' });
  });

  it('resets the menu and the charts with the rest', () => {
    const changed: BuilderState = { preset: presetWith({ style: 'maia', menuColor: 'inverted-translucent', menuAccent: 'subtle', chartColor: 'rose' }), primary: null };
    expect(resetState(changed).preset).toEqual(STYLE_PRESETS.maia);
    expect(resetState(changed).preset).toMatchObject({ menuColor: 'default', menuAccent: 'subtle', chartColor: 'base' });
  });

  // What shadcn's own decoder reads from each code of the list, after its normalizeDesignSystemParams
  // (apps/v4/app/(app)/(create)/lib/search-params.ts): a chart color the base color does not have is
  // the base color's own. Read with `s` of @shadcn/registry@0.3.1 dist/chunk-POUOXUYL.js. A chart
  // color that is the base color is t0's `base`.
  const UPSTREAM_MENU_AND_CHART: Readonly<Record<string, readonly [string, string, string]>> = {
    b6sUj34d9: ['inverted-translucent', 'subtle', 'base'],
    b2tqYzpa88: ['default', 'subtle', 'base'],
    b1W4tDrk: ['default', 'subtle', 'base'],
    b1aIuQ2XC: ['default-translucent', 'subtle', 'blue'],
    b7jsW1RxJ5: ['inverted-translucent', 'subtle', 'base'],
    b870VEw0in: ['inverted', 'bold', 'lime'],
    b3Zheoix4U: ['default-translucent', 'subtle', 'cyan'],
    b1x9M2c4aI: ['default-translucent', 'subtle', 'amber'],
    b1W7jDEW: ['default', 'subtle', 'base'],
    b51GFh7y6: ['default-translucent', 'subtle', 'rose'],
    b2fms620zo: ['default', 'bold', 'violet'],
    b1Q5GC: ['default', 'subtle', 'base'],
    buKEvLs: ['default', 'subtle', 'base'],
    b5rR41Mtnc: ['default', 'subtle', 'orange'],
    b6tOz2I0x: ['inverted-translucent', 'subtle', 'base'],
    b2hNTREGRN: ['inverted', 'subtle', 'base'],
    bdIJ7Sq: ['default', 'subtle', 'base'],
    b6TqMNb5Wb: ['inverted', 'subtle', 'emerald'],
    bJIirQ: ['default', 'subtle', 'base'],
    b4aRK5K0fb: ['inverted-translucent', 'subtle', 'red'],
    b5HCiD38LI: ['default', 'subtle', 'base'],
    bdHjvCi: ['default', 'subtle', 'base'],
    b7QDHijUjj: ['inverted-translucent', 'subtle', 'base'],
    b4ZVZIPi9h: ['inverted', 'subtle', 'orange'],
    b1W4bcno: ['default', 'subtle', 'base'],
  };

  it("shuffles to the menu and the charts of each preset of upstream's list", () => {
    expect(Object.keys(UPSTREAM_MENU_AND_CHART)).toEqual([...SHUFFLE_PRESETS]);
    SHUFFLE_PRESETS.forEach((code, i) => {
      const { menuColor, menuAccent, chartColor } = shuffle(DEFAULT_STATE, () => (i + 0.5) / SHUFFLE_PRESETS.length).preset;
      expect([menuColor, menuAccent, chartColor], code).toEqual(UPSTREAM_MENU_AND_CHART[code]);
    });
    // 15 of the 25 name a menu or a chart option that is not the default.
    expect(Object.values(UPSTREAM_MENU_AND_CHART).filter((row) => row.join() !== 'default,subtle,base')).toHaveLength(15);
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
