// K3 and K4 for color-picker.
//
// K3 property: for every combination of space, disabled, read-only and user class, each part renders
// with its role, name, data-slot, the state attributes of that combination and every class of the nova
// style. The same holds for the inputs in an input group, and for both sizes of a swatch and both
// orientations of a slider. Harm: a locked picker that reads as an open one, a thumb off its track, or a
// hue slider with one color from end to end.
//
// K4 property: from the first render, every state the steps below can reach agrees with the reference
// model, and the invariants hold in each. Harm: a thumb, a field and a preset that show three colors, or
// a list of presets with two tab stops.
// K4 scope: an alpha slider, a text field and two presets that edit one color an app binds, between two
// buttons, in jsdom. Not covered: the area, the arrow keys, Space, typed colors and forms
// (color-picker.spec.ts), and the drag and the motion (verification/motion/color-picker.test.ts).
import {
  ColorPicker as ColorPickerPrimitive,
  ColorPickerSlider as ColorPickerSliderPrimitive,
} from '@ui-sdk/angular/color-picker';
import { InputGroup } from '@/components/ui/input-group/input-group';
import { override } from '@/lib/utils';
import { click, explore, press, type Model } from '../../../testing/explore';
import { COMMON, type Invariant } from '../../../testing/invariants';
import { attrs, forkPart, mount, swap, withHost, withoutInput, withoutOutput } from '../../../testing/mount';
import { catches, holds } from '../../../testing/rule';
import { scaled } from '../../../testing/timeouts';
import { allOf, checkVariants, type Combination, type PartContract } from '../../../testing/variants';
import {
  ColorPicker,
  ColorPickerArea,
  ColorPickerAreaCanvas,
  ColorPickerAreaThumb,
  ColorPickerChannelInput,
  ColorPickerEyeDropper,
  ColorPickerInput,
  ColorPickerSlider,
  ColorPickerSliderThumb,
  ColorPickerSwatch,
  ColorPickerSwatches,
  ColorPickerSwatchItem,
  type ColorPickerSwatchSize,
} from './color-picker';

// ---- K3 ----------------------------------------------------------------------------------

const AREA = 'rounded-lg group/color-picker-track isolate h-40 w-full bg-muted [background-image:var(--color-area-background)] forced-color-adjust-none select-none after:pointer-events-none after:absolute after:inset-0 after:rounded-[inherit] after:inset-ring-1 after:inset-ring-foreground/10 data-disabled:opacity-50';
const THUMB = 'forced-color-adjust-none [--color-picker-checker:repeating-conic-gradient(color-mix(in_oklab,var(--foreground)_18%,var(--background))_0_25%,var(--background)_0_50%)_0_0/8px_8px] [background:linear-gradient(var(--color-picker-color),var(--color-picker-color)),var(--color-picker-checker)] ring-ring/50 rounded-full hover:ring-3 focus-visible:ring-3 focus-visible:outline-hidden focus-visible:ring-ring active:ring-3 border-2 border-white shadow-[0_0_0_1px_rgb(0_0_0/0.25),0_1px_4px_rgb(0_0_0/0.25)] size-4 z-1 block shrink-0 -translate-x-1/2 rtl:translate-x-1/2 [--color-picker-glide:calc(var(--motion-duration-morph)*var(--motion-speed)*var(--motion-movement))] transition-[inset,box-shadow,scale] [transition-duration:var(--color-picker-glide),calc(var(--motion-duration-effects)*var(--motion-speed))] [transition-timing-function:var(--motion-ease-morph),var(--motion-ease-effects)] select-none group-data-dragging/color-picker-track:[--color-picker-glide:0s] group-data-dragging/color-picker-track:scale-[calc(1+0.2*var(--motion-intensity)*var(--motion-movement))] data-disabled:pointer-events-none';
const TRACK = 'forced-color-adjust-none [--color-picker-checker:repeating-conic-gradient(color-mix(in_oklab,var(--foreground)_18%,var(--background))_0_25%,var(--background)_0_50%)_0_0/8px_8px] rounded-full [--color-picker-end:--spacing(2)] data-[orientation=horizontal]:h-2.5 data-[orientation=vertical]:w-2.5 group/color-picker-track shrink-0 data-[orientation=horizontal]:mx-(--color-picker-end) data-[orientation=horizontal]:w-[calc(100%-2*var(--color-picker-end))] data-[orientation=vertical]:my-(--color-picker-end) data-[orientation=vertical]:h-[calc(100%-2*var(--color-picker-end))] data-hues:[--color-picker-hues:linear-gradient(var(--color-picker-toward)_in_hsl_longer_hue,red,red)] [--color-picker-toward:to_right] rtl:[--color-picker-toward:to_left] data-[orientation=vertical]:[--color-picker-toward:to_top] select-none before:absolute before:-inset-2 after:absolute after:rounded-[inherit] after:inset-ring-1 after:inset-ring-foreground/10 after:[background:var(--color-picker-hues,var(--color-slider-background)),var(--color-picker-checker)] data-[orientation=horizontal]:after:inset-x-[calc(-1*var(--color-picker-end))] data-[orientation=horizontal]:after:inset-y-0 data-[orientation=vertical]:after:inset-x-0 data-[orientation=vertical]:after:inset-y-[calc(-1*var(--color-picker-end))] data-disabled:opacity-50 data-[orientation=vertical]:min-h-[calc(--spacing(40)-2*var(--color-picker-end))]';
const ITEM = 'forced-color-adjust-none [--color-picker-checker:repeating-conic-gradient(color-mix(in_oklab,var(--foreground)_18%,var(--background))_0_25%,var(--background)_0_50%)_0_0/8px_8px] [background:linear-gradient(var(--color-picker-color),var(--color-picker-color)),var(--color-picker-checker)] size-6 rounded-md focus-visible:ring-3 focus-visible:ring-ring data-selected:focus-visible:ring-6 motion-press shrink-0 outline-none inset-ring-1 inset-ring-foreground/10 data-disabled:pointer-events-none data-selected:outline-2 data-selected:outline-solid data-selected:outline-offset-2 data-selected:outline-foreground';
const FIELD = 'dark:bg-input/30 border-input focus-visible:border-ring focus-visible:ring-ring/50 aria-invalid:ring-destructive/20 dark:aria-invalid:ring-destructive/40 aria-invalid:border-destructive dark:aria-invalid:border-destructive/50 disabled:bg-input/50 dark:disabled:bg-input/80 h-8 rounded-lg border bg-transparent px-2.5 py-1 text-base transition-colors file:h-6 file:text-sm file:font-medium focus-visible:ring-3 aria-invalid:ring-3 md:text-sm w-full min-w-0 duration-motion-effects ease-motion-effects outline-none file:inline-flex file:border-0 file:bg-transparent file:text-foreground placeholder:text-muted-foreground disabled:pointer-events-none disabled:cursor-not-allowed disabled:opacity-50';
const SWATCH: Readonly<Record<ColorPickerSwatchSize, string>> = { default: 'forced-color-adjust-none [--color-picker-checker:repeating-conic-gradient(color-mix(in_oklab,var(--foreground)_18%,var(--background))_0_25%,var(--background)_0_50%)_0_0/8px_8px] [background:linear-gradient(var(--color-picker-color),var(--color-picker-color)),var(--color-picker-checker)] block shrink-0 inset-ring-1 inset-ring-foreground/10 data-disabled:opacity-50 size-8 rounded-lg', sm: 'forced-color-adjust-none [--color-picker-checker:repeating-conic-gradient(color-mix(in_oklab,var(--foreground)_18%,var(--background))_0_25%,var(--background)_0_50%)_0_0/8px_8px] [background:linear-gradient(var(--color-picker-color),var(--color-picker-color)),var(--color-picker-checker)] block shrink-0 inset-ring-1 inset-ring-foreground/10 data-disabled:opacity-50 size-4 rounded-[4px]' };

const imports = [
  ColorPicker,
  ColorPickerArea,
  ColorPickerAreaCanvas,
  ColorPickerAreaThumb,
  ColorPickerChannelInput,
  ColorPickerEyeDropper,
  ColorPickerInput,
  ColorPickerSlider,
  ColorPickerSliderThumb,
  ColorPickerSwatch,
  ColorPickerSwatches,
  ColorPickerSwatchItem,
];
const flag = (on: boolean | undefined) => (on ? '' : null);
const aria = (on: boolean | undefined) => (on ? 'true' : null);

const axes = {
  space: [undefined, 'oklch'],
  disabled: [false, true],
  readOnly: [false, true],
  userClass: [undefined, 'rounded-none gap-6 h-20'],
} as const;
type Inputs = Combination<typeof axes>;
const template = ({ space, disabled, readOnly, userClass }: Inputs) => {
  const own = attrs({ class: userClass });
  return `<div t0ColorPicker aria-label="Accent" defaultValue="#ff0000" ${attrs({ space, disabled, readOnly, class: userClass })}>
    <div t0ColorPickerArea ${own}><canvas t0ColorPickerAreaCanvas></canvas><div t0ColorPickerAreaThumb></div></div>
    <div t0ColorPickerSlider channel="hue" ${own}><div t0ColorPickerSliderThumb></div></div>
    <input t0ColorPickerInput aria-label="Color" ${own} />
    <input t0ColorPickerChannelInput channel="alpha" ${own} />
    <div t0ColorPickerSwatches aria-label="Presets" ${own}>
      <button t0ColorPickerSwatchItem value="#ff0000" ${own}></button>
      <button t0ColorPickerSwatchItem value="#0000ff"></button>
    </div>
    <button t0ColorPickerEyeDropper></button>
  </div>`;
};
const slot = (name: string) => `[data-slot="color-picker${name && `-${name}`}"]`;
const parts = ({ space, disabled, readOnly, userClass }: Inputs): PartContract[] => {
  const state = { 'data-disabled': flag(disabled), 'data-readonly': flag(readOnly) };
  const widget = { ...state, 'aria-disabled': aria(disabled), 'aria-readonly': aria(readOnly) };
  const classes = (own: string) => override(own, userClass).split(' ');
  return [
    { part: 'ColorPicker', selector: slot(''), role: 'group', name: 'Accent', slot: 'color-picker', attributes: state, classes: classes('flex w-full min-w-0 flex-col gap-3') },
    { part: 'ColorPickerArea', selector: slot('area'), attributes: { ...state, 'data-dragging': null }, classes: classes(AREA), absent: userClass ? ['rounded-lg', 'h-40'] : [] },
    { part: 'ColorPickerAreaCanvas', selector: slot('area-canvas'), attributes: { 'aria-hidden': 'true' }, classes: ['rounded-[inherit]'] },
    { part: 'ColorPickerAreaThumb', selector: slot('area-thumb'), role: 'slider', attributes: { ...widget, tabindex: disabled ? '-1' : '0' }, classes: `${THUMB} -translate-y-1/2`.split(' ') },
    {
      part: 'ColorPickerSlider',
      selector: slot('slider'),
      attributes: { ...state, 'data-channel': 'hue', 'data-orientation': 'horizontal', 'data-hues': flag(space !== 'oklch'), 'data-dragging': null },
      classes: classes(TRACK),
    },
    { part: 'ColorPickerSliderThumb', selector: slot('slider-thumb'), role: 'slider', name: 'Hue', attributes: { ...widget, tabindex: disabled ? '-1' : '0' }, classes: THUMB.split(' ') },
    { part: 'ColorPickerInput', selector: slot('input'), role: 'textbox', name: 'Color', attributes: { ...state, disabled: flag(disabled), readonly: flag(readOnly) }, classes: classes(FIELD) },
    { part: 'ColorPickerChannelInput', selector: slot('channel-input'), role: 'spinbutton', name: 'Alpha', attributes: { ...state, disabled: flag(disabled), readonly: flag(readOnly) }, classes: classes(`${FIELD} tabular-nums`) },
    { part: 'ColorPickerSwatches', selector: slot('swatches'), role: 'listbox', name: 'Presets', attributes: widget, classes: classes('flex flex-wrap gap-2 data-disabled:opacity-50') },
    {
      part: 'ColorPickerSwatchItem',
      selector: `${slot('swatch-item')}:first-of-type`,
      role: 'option',
      name: 'vivid red',
      attributes: { ...state, 'aria-selected': 'true', 'data-selected': '', 'aria-disabled': aria(disabled || readOnly) },
      classes: classes(ITEM),
    },
    { part: 'ColorPickerSwatchItem', selector: `${slot('swatch-item')}:last-of-type`, role: 'option', attributes: { 'aria-selected': 'false', 'data-selected': null }, classes: ITEM.split(' ') },
    { part: 'ColorPickerEyeDropper', selector: slot('eye-dropper'), attributes: { hidden: '', 'aria-label': 'Pick a color from the screen', 'data-variant': 'outline', 'data-size': 'icon' } },
  ];
};

const lookAxes = {
  size: [undefined, ...allOf<ColorPickerSwatchSize>()(['default', 'sm'])],
  orientation: [undefined, ...allOf<'horizontal' | 'vertical'>()(['horizontal', 'vertical'])],
} as const;
type Look = Combination<typeof lookAxes>;
const lookTemplate = ({ size, orientation }: Look) =>
  `<div t0ColorPicker aria-label="Accent" defaultValue="#0000ff80"><span t0ColorPickerSwatch ${attrs({ size })}></span>
    <div t0ColorPickerSlider channel="alpha" ${attrs({ orientation })}><div t0ColorPickerSliderThumb></div></div></div>`;
const lookParts = ({ size, orientation }: Look): PartContract[] => [
  { part: 'ColorPickerSwatch', selector: slot('swatch'), role: 'img', name: /blue/, attributes: { 'data-size': size ?? 'default' }, classes: SWATCH[size ?? 'default'].split(' ') },
  { part: 'ColorPickerSlider', selector: slot('slider'), attributes: { 'data-orientation': orientation ?? 'horizontal', 'data-hues': null }, classes: TRACK.split(' ') },
  { part: 'ColorPickerSliderThumb', selector: slot('slider-thumb'), role: 'slider', name: 'Alpha', attributes: { 'aria-orientation': orientation ?? 'horizontal', 'data-orientation': orientation ?? 'horizontal' } },
];

const groupAxes = { grouped: [false, true] } as const;
type Grouped = Combination<typeof groupAxes>;
const groupTemplate = ({ grouped }: Grouped) =>
  `<div t0ColorPicker aria-label="Accent"><div ${grouped ? 't0InputGroup' : ''}><input t0ColorPickerInput aria-label="Color" /><input t0ColorPickerChannelInput channel="alpha" /></div></div>`;
const groupParts = ({ grouped }: Grouped): PartContract[] =>
  ['input', 'channel-input'].map((name) => ({
    part: name === 'input' ? 'ColorPickerInput' : 'ColorPickerChannelInput',
    selector: slot(name),
    classes: grouped ? ['border-0', 'bg-transparent', 'flex-1'] : ['border', 'border-input'],
    absent: grouped ? ['border'] : ['border-0', 'flex-1'],
  }));

const state = (using: readonly unknown[]) => checkVariants({ component: 'color-picker', axes, imports: using, template, parts });
const look = (using: readonly unknown[]) => checkVariants({ component: 'color-picker', axes: lookAxes, imports: using, template: lookTemplate, parts: lookParts });
const group = (using: readonly unknown[]) => checkVariants({ component: 'color-picker', axes: groupAxes, imports: [...using, InputGroup], template: groupTemplate, parts: groupParts });

describe('ColorPicker rules: K3', { timeout: scaled(30_000) }, () => {
  it('K3: each part holds its contract for every combination of state inputs, and a user class wins', async ({ task }) => {
    holds(task, await state(imports));
  });

  it('K3: a swatch draws its size and a slider its orientation', async ({ task }) => {
    holds(task, await look(imports));
  });

  it('K3: an input draws its own box, and none in an input group', async ({ task }) => {
    holds(task, await group(imports));
  });

  it('catches a broken read-only input: a ColorPicker that does not forward `readOnly`', async ({ task }) => {
    const Broken = forkPart(ColorPicker, withoutInput(ColorPickerPrimitive, 'readOnly'));
    catches(task, await state(swap(imports, ColorPicker, Broken)), /readOnly=true, .*data-readonly is null, expected ""/);
  });

  it('catches a broken hue slider: one that never shows the hues', async ({ task }) => {
    const Broken = forkPart(ColorPickerSlider, withHost('[attr.data-hues]', undefined));
    catches(task, await state(swap(imports, ColorPickerSlider, Broken)), /ColorPickerSlider \[.*data-hues is null, expected ""/);
  });

  it('catches a broken orientation input: a ColorPickerSlider that does not forward it', async ({ task }) => {
    const Broken = forkPart(ColorPickerSlider, withoutInput(ColorPickerSliderPrimitive, 'orientation'));
    catches(task, await look(swap(imports, ColorPickerSlider, Broken)), /ColorPickerSlider \[.*orientation=vertical\].*data-orientation is "horizontal"/);
  });

  it('catches a broken class binding: an input in a group that keeps its own box', async ({ task }) => {
    const Broken = forkPart(ColorPickerInput, withHost('[class]', 'classes()'));
    catches(task, await group(swap(imports, ColorPickerInput, Broken)), /ColorPickerInput \[grouped=true\].*border/);
  });
});

// ---- K4 ----------------------------------------------------------------------------------

const PRESETS = { Red: '#ff0000', Blue: '#0000ff' } as const;
type Preset = keyof typeof PRESETS;
const fixture = (parts: readonly unknown[]) =>
  mount(
    `<button>Before</button>
    <div t0ColorPicker aria-label="Accent" [(value)]="value">
      <div t0ColorPickerSlider channel="alpha"><div t0ColorPickerSliderThumb></div></div>
      <input t0ColorPickerInput aria-label="Color" />
      <div t0ColorPickerSwatches aria-label="Presets">
        <button t0ColorPickerSwatchItem value="#ff0000" aria-label="Red"></button>
        <button t0ColorPickerSwatchItem value="#0000ff" aria-label="Blue"></button>
      </div>
    </div>
    <output>{{ value }}</output>
    <button>After</button>`,
    parts,
    { value: '#ff0000' },
  );

// The reference model, from the WAI-ARIA slider and listbox patterns. The thumb, the field and the list
// are one tab stop each. Home and End take all light away from the color or give it back on the thumb,
// and move the focus between the presets in the list. Enter and a press pick a preset, which is opaque.
type Focus = 'page' | 'Before' | 'Alpha' | 'Color' | Preset | 'After';
interface State {
  readonly preset: Preset;
  readonly alpha: 0 | 100;
  readonly focus: Focus;
}
const isPreset = (focus: Focus): focus is Preset => focus in PRESETS;
const focusOf = (body: HTMLElement): Focus => {
  const active = body.ownerDocument.activeElement;
  if (!active || active === body) return 'page';
  return (active.getAttribute('aria-label') ?? active.textContent!.trim()) as Focus;
};
const pick = (preset: Preset): State => ({ preset, alpha: 100, focus: preset });
const tab = ({ preset, alpha, focus }: State, way: 1 | -1): Focus => {
  // Tab goes to the chosen preset, and to the first one when none is.
  const stops: Focus[] = ['Before', 'Alpha', 'Color', alpha === 100 ? preset : 'Red', 'After'];
  if (focus === 'page') return way === 1 ? 'Before' : 'After';
  return stops[(isPreset(focus) ? 3 : stops.indexOf(focus)) + way] ?? 'page';
};
const model: Model<State> = {
  initial: { preset: 'Red', alpha: 100, focus: 'Before' },
  next(state, step) {
    if (step === 'press Tab') return { ...state, focus: tab(state, 1) };
    if (step === 'press Shift+Tab') return { ...state, focus: tab(state, -1) };
    if (step === 'click Blue') return pick('Blue');
    if (step === 'press Enter') return isPreset(state.focus) ? pick(state.focus) : state;
    const end = step === 'press End';
    if (state.focus === 'Alpha') return { ...state, alpha: end ? 100 : 0 };
    return isPreset(state.focus) ? { ...state, focus: end ? 'Blue' : 'Red' } : state;
  },
  view: (body) => ({
    preset: body.querySelector('output')!.textContent!.startsWith(PRESETS.Red) ? 'Red' : 'Blue',
    alpha: Number(body.querySelector('[role="slider"]')!.getAttribute('aria-valuenow')) as 0 | 100,
    focus: focusOf(body),
  }),
};

const onePartOneColor: Invariant = {
  name: 'the thumb, the field, the chosen preset and the app hold one color',
  check: ({ body }) => {
    const held = body.querySelector('output')!.textContent!.trim();
    const typed = body.querySelector<HTMLInputElement>('[data-slot="color-picker-input"]')!.value;
    const alpha = Number(body.querySelector('[role="slider"]')!.getAttribute('aria-valuenow'));
    const chosen = [...body.querySelectorAll('[role="option"][aria-selected="true"]')].map((item) => PRESETS[item.getAttribute('aria-label') as Preset]);
    if (typed !== held) return `the field shows ${typed} and the app holds ${held}`;
    if ((alpha === 0) !== (held.length === 9)) return `the thumb is at ${alpha} and the app holds ${held}`;
    return chosen.join() === (held.length === 9 ? '' : held) ? undefined : `${chosen.join() || 'no preset'} is chosen and the app holds ${held}`;
  },
};
const run = (parts: readonly unknown[]) => ({
  component: 'color-picker',
  mount: () => fixture(parts),
  start: [press('Tab')],
  steps: [
    ...['Tab', 'Shift+Tab', 'Home', 'End', 'Enter'].map((key) => press(key)),
    click('Blue', (body) => body.querySelector('[role="option"][aria-label="Blue"]')),
  ],
  model,
  invariants: [...COMMON, onePartOneColor],
});

describe('ColorPicker rules: K4', { timeout: scaled(60_000) }, () => {
  it('K4: every reachable state agrees with the model and keeps the focus and ARIA invariants', async ({ task }) => {
    holds(task, await explore(run(imports)));
  });

  it('catches a broken value output: a ColorPicker that does not tell the app the color', async ({ task }) => {
    const Broken = forkPart(ColorPicker, withoutOutput(ColorPickerPrimitive, 'valueChange'));
    catches(task, await explore(run(swap(imports, ColorPicker, Broken))), /expects \{"preset":"Blue","alpha":100,"focus":"Blue"\}, the page shows \{"preset":"Red"/);
  });

  it('catches a broken channel input: a ColorPickerSlider that does not forward it', async ({ task }) => {
    const Broken = forkPart(ColorPickerSlider, withoutInput(ColorPickerSliderPrimitive, 'channel'));
    catches(task, await explore(run(swap(imports, ColorPickerSlider, Broken))), /reference model: the model expects \{"preset":"Red","alpha":0/);
  });
});
