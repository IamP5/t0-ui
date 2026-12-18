// K3 and K4 for slider.
//
// K3 property: for every combination of orientation, first value, controlled value, disabled,
// readOnly, required and user class, the Slider renders a group with data-slot="slider", a control,
// a track, an indicator and one thumb for each number in its value, each with the state attributes
// that match the inputs and the classes shadcn's slider.tsx gives it, and the user class on top.
// Each thumb holds a range input with the slider role, and a hidden input carries the form value.
// Harm: a range that draws one thumb, a vertical or disabled slider a consumer cannot style, or a
// thumb that assistive tech and agents cannot name or tell disabled.
// K3 scope: `min`, `max`, `step`, `name`, `form` and `thumbAlignment` are sampled in their own
// product. `largeStep` and `minStepsBetweenThumbs` show only in what a key does, so K4 has them.
// The bubble and the bars have a product of their own.
// `format`, `locale`, `controller` and `debug` take objects and are not in a product.
//
// K4 property: from the first render, every state the steps below can reach agrees with the
// reference models, and the invariants hold in each. Harm: a value that moves while the slider is
// read-only or disabled, a key that steps the wrong way or past a bound or a neighbouring thumb, or
// a thumb, a position and a form value that disagree.
// K4 scope: two fixtures in jsdom. One form with a single, a read-only and a disabled slider and a
// Reset button, and one range of two thumbs kept a step apart. Not covered: a drag and a press on
// the track, since jsdom has no layout and every pointer lands at the origin. The pointer steps
// are a press on Reset and on the range input of a thumb, which is where a pointer over a thumb
// lands in a browser, and which grabs the thumb without moving it. Also not covered: a vertical
// slider, right to left, a controlled value, a canceled change, a controller, a Field around the
// slider and what the form submits. Where focus lands after a press on a disabled thumb is
// user-event's answer, not a browser's.
import { Slider as SliderPrimitive } from '@ui-sdk/angular/slider';
import { click, explore, press, type Model, type Step } from '../../../testing/explore';
import { COMMON, type Invariant } from '../../../testing/invariants';
import { attrs, forkPart, mount, swap, withHost, withoutInput, withTemplate } from '../../../testing/mount';
import { catches, holds } from '../../../testing/rule';
import { checkVariants, type Combination, type PartContract } from '../../../testing/variants';
import { Slider, SliderHistogram, SliderTooltip } from './slider';
import { scaled } from '../../../testing/timeouts';

// A K3 test renders up to 576 sliders, and a K4 test mounts its fixture several hundred times.
// Beside other suites both pass the default five seconds, so they get more.
const RULE_TIMEOUT_MS = scaled(120_000);

// ---- K3 ----------------------------------------------------------------------------------

// The classes of shadcn's slider.tsx with the `.cn-slider*` rules of style-nova.css, part by
// part, with `data-horizontal:` and `data-vertical:` written as the `data-[orientation=…]:`
// variants that slider.meta.json records. The other recorded differences are listed apart.
const ROOT =
  'data-[orientation=horizontal]:w-full data-[orientation=vertical]:h-full [--slider-glide:calc(var(--motion-duration-morph)*var(--motion-speed)*var(--motion-movement))] data-dragging:[--slider-glide:0s] data-settling:[--slider-glide:0s]';
const CONTROL =
  'relative flex w-full touch-none data-[orientation=horizontal]:touch-pan-y! items-center select-none data-disabled:opacity-50 data-[orientation=vertical]:h-full data-[orientation=vertical]:w-auto data-[orientation=vertical]:flex-col ' +
  'data-[orientation=vertical]:min-h-40';
const TRACK =
  'relative grow overflow-hidden select-none ' +
  'bg-muted rounded-full data-[orientation=horizontal]:h-1 data-[orientation=horizontal]:w-full data-[orientation=vertical]:h-full data-[orientation=vertical]:w-1';
const INDICATOR =
  'select-none data-[orientation=horizontal]:h-full data-[orientation=vertical]:w-full bg-primary transition-[inset,width,height] [transition-duration:var(--slider-glide)] ease-motion-morph ' +
  'data-[orientation=horizontal]:[inset-inline-start:calc(var(--slider-indicator-start)+var(--slider-shift-start,0px))]! data-[orientation=horizontal]:[width:calc(var(--slider-indicator-size)+var(--slider-shift-end,0px)-var(--slider-shift-start,0px))]! data-[orientation=vertical]:[bottom:calc(var(--slider-indicator-start)+var(--slider-shift-start,0px))]! data-[orientation=vertical]:[height:calc(var(--slider-indicator-size)+var(--slider-shift-end,0px)-var(--slider-shift-start,0px))]!';
const SHADCN_THUMB =
  'block shrink-0 select-none ' +
  'border-ring ring-ring/50 relative size-3 rounded-full border bg-white after:absolute after:-inset-2 hover:ring-3 focus-visible:ring-3 focus-visible:outline-hidden active:ring-3';
const HOUSE_THUMB =
  'group/slider-thumb transition-[inset,box-shadow,translate,scale] [transition-duration:var(--slider-glide),calc(var(--motion-duration-effects)*var(--motion-speed))] [transition-timing-function:var(--motion-ease-morph),var(--motion-ease-effects)] data-dragging:scale-[calc(1+0.1*var(--motion-intensity)*var(--motion-movement))] has-[:focus-visible]:ring-3 data-disabled:pointer-events-none';

const flag = (on: boolean | undefined) => (on ? '' : null);
const classes = (list: string) => list.split(' ');
const thumbAt = (index: number) => `[data-slot="slider-thumb"][data-index="${index}"]`;
const inputAt = (index: number) => `${thumbAt(index)} > input[data-slot="slider-thumb-input"]`;

const axes = {
  orientation: [undefined, 'horizontal', 'vertical'],
  defaultValue: [undefined, 30, [75], [20, 80]],
  value: [undefined, 40, [10, 90]],
  disabled: [false, true],
  readOnly: [false, true],
  required: [false, true],
  userClass: [undefined, 'max-w-xs'],
} as const;
type Inputs = Combination<typeof axes>;

const template = ({ orientation, defaultValue, value, disabled, readOnly, required, userClass }: Inputs) =>
  `<div t0Slider aria-label="Volume" ${attrs({ orientation, defaultValue, value, disabled, readOnly, required, class: userClass })}></div>`;

const parts = ({ orientation = 'horizontal', defaultValue, value, disabled, readOnly, required, userClass }: Inputs): PartContract[] => {
  // A controlled value wins over the first value, and a slider with neither starts at its minimum.
  const values = [value ?? defaultValue ?? 0].flat();
  const range = values.length > 1;
  const state = {
    'data-orientation': orientation,
    'data-disabled': flag(disabled),
    'data-readonly': flag(readOnly),
    'data-required': flag(required),
  };
  return [
    {
      part: 'Slider',
      selector: '[data-slot="slider"]',
      role: 'group',
      // `aria-label` names the group of a range, and the one thumb otherwise.
      ...(range ? { name: 'Volume' } : {}),
      slot: 'slider',
      attributes: { ...state, 'aria-label': range ? 'Volume' : null },
      classes: [...classes(ROOT), ...(userClass ? [userClass] : [])],
    },
    { part: 'SliderControl', selector: '[data-slot="slider"] > [data-slot="slider-control"]', slot: 'slider-control', attributes: state, classes: classes(CONTROL) },
    { part: 'SliderTrack', selector: '[data-slot="slider-control"] > [data-slot="slider-track"]', slot: 'slider-track', attributes: state, classes: classes(TRACK) },
    { part: 'SliderIndicator', selector: '[data-slot="slider-track"] > [data-slot="slider-indicator"]', slot: 'slider-indicator', attributes: state, classes: classes(INDICATOR) },
    { part: 'every SliderThumb', selector: '[data-slot="slider-control"] > [data-slot="slider-thumb"]', count: values.length },
    ...values.flatMap((thumbValue, index): PartContract[] => [
      { part: `SliderThumb ${index}`, selector: thumbAt(index), slot: 'slider-thumb', attributes: state, classes: classes(`${SHADCN_THUMB} ${HOUSE_THUMB}`) },
      {
        part: `the range input of thumb ${index}`,
        selector: inputAt(index),
        role: 'slider',
        ...(range ? {} : { name: 'Volume' }),
        attributes: {
          type: 'range',
          'aria-label': range ? null : 'Volume',
          'aria-orientation': orientation,
          'aria-valuetext': String(thumbValue),
          // A disabled slider is disabled natively and leaves the tab order.
          disabled: flag(disabled),
          'aria-readonly': readOnly ? 'true' : null,
        },
      },
    ]),
    {
      part: 'the hidden form input',
      selector: 'input[data-slot="slider-input"]',
      attributes: { type: 'hidden', value: values.join('/'), disabled: flag(disabled) },
    },
  ];
};

// `aria-label` and `thumbLabels` name the group and each thumb.
const nameAxes = {
  ariaLabel: [undefined, 'Price'],
  thumbLabels: [undefined, ['Low', 'High']],
  defaultValue: [50, [20, 80], [10, 20, 70]],
} as const;
type NameInputs = Combination<typeof nameAxes>;
const nameTemplate = ({ ariaLabel, thumbLabels, defaultValue }: NameInputs) =>
  `<div t0Slider ${attrs({ 'aria-label': ariaLabel, defaultValue })} ${thumbLabels ? `[thumbLabels]="['${thumbLabels.join("', '")}']"` : ''}></div>`;
const nameParts = ({ ariaLabel, thumbLabels, defaultValue }: NameInputs): PartContract[] => {
  const values = [defaultValue].flat();
  const range = values.length > 1;
  return [
    { part: 'Slider', selector: '[data-slot="slider"]', role: 'group', attributes: { 'aria-label': range ? (ariaLabel ?? null) : null } },
    ...values.map((_, index): PartContract => {
      const name = thumbLabels?.[index] ?? (range ? undefined : ariaLabel);
      return {
        part: `the range input of thumb ${index}`,
        selector: inputAt(index),
        role: 'slider',
        ...(name ? { name } : {}),
        attributes: { 'aria-label': name ?? null },
      };
    }),
  ];
};

// `name` and `form` reach the hidden input, which is what a form reads, and the bounds and the
// step reach the range input.
const formAxes = {
  name: [undefined, 'volume'],
  form: [undefined, 'settings'],
  min: [undefined, 10],
  max: [undefined, 50],
  step: [undefined, 5],
} as const;
type FormInputs = Combination<typeof formAxes>;
const formTemplate = (inputs: FormInputs) => `<div t0Slider aria-label="Volume" [defaultValue]="30" ${attrs(inputs)}></div>`;
const formParts = ({ name, form, min, max, step }: FormInputs): PartContract[] => [
  {
    part: 'the range input',
    selector: inputAt(0),
    role: 'slider',
    name: 'Volume',
    attributes: { min: String(min ?? 0), max: String(max ?? 100), step: String(step ?? 1) },
  },
  {
    part: 'the hidden form input',
    selector: 'input[data-slot="slider-input"]',
    attributes: { name: name ?? null, form: form ?? null, value: '30' },
  },
];

// ui-sdk places a thumb with inline styles, and `edge` keeps it inside the track.
const CENTER = { horizontal: /inset-inline: calc\(-20%\) calc\(20%\)/, vertical: /bottom: 30%; left: 50%; translate: -50% 50%/ };
const EDGE = { horizontal: /inset-inline-start: 30%.*translate: calc\(30% \* var\(--slider-thumb-sign, -1\)\) -50%/, vertical: /bottom: 30%; left: 50%; translate: -50% 30%/ };
const alignAxes = { thumbAlignment: [undefined, 'center', 'edge'], orientation: [undefined, 'horizontal', 'vertical'] } as const;
type AlignInputs = Combination<typeof alignAxes>;
const alignTemplate = (inputs: AlignInputs) => `<div t0Slider aria-label="Volume" [defaultValue]="30" ${attrs(inputs)}></div>`;
const placed = (style: string, { thumbAlignment = 'center', orientation = 'horizontal' }: AlignInputs) =>
  (thumbAlignment === 'edge' ? EDGE : CENTER)[orientation].test(style) ? 'yes' : `no: ${style}`;
const alignParts = (): PartContract[] => [{ part: 'SliderThumb', selector: thumbAt(0), attributes: { 'data-placed': 'yes' } }];
// The contract compares whole attributes, so the style is matched here and its answer written on the thumb.
const markPlacement = async (_: unknown, inputs: AlignInputs) => {
  const handle = document.body.querySelector(thumbAt(0))!;
  handle.setAttribute('data-placed', placed(handle.getAttribute('style') ?? '', inputs));
};

// The bubble and the bars, beside a slider of one or two thumbs.
const extraAxes = {
  tooltip: [false, true],
  histogram: [false, true],
  orientation: ['horizontal', 'vertical'],
  defaultValue: [30, [20, 80]],
  disabled: [false, true],
  bins: [undefined, 5],
  userClass: [undefined, 'h-10'],
} as const;
type ExtraInputs = Combination<typeof extraAxes>;
const extraTemplate = ({ tooltip, histogram, orientation, defaultValue, disabled, bins, userClass }: ExtraInputs) =>
  `<div t0Slider aria-label="Volume" ${attrs({ orientation, defaultValue, disabled })}>
    ${histogram ? `<div t0SliderHistogram [values]="[10, 10, 90]" ${attrs({ bins, class: userClass })}></div>` : ''}
    ${tooltip ? '<b *t0SliderTooltip="let value">{{ value }}%</b>' : ''}
  </div>`;
const BUBBLE_PLACE =
  'pointer-events-none absolute bottom-full start-1/2 mb-2 flex w-max [--slider-tooltip-x:clamp(calc(var(--slider-tooltip-at)*-100cqw-(--spacing(1))),-50%,calc((1-var(--slider-tooltip-at))*100cqw-100%+(--spacing(1))))] [translate:var(--slider-tooltip-x)] rtl:[translate:calc(-1*var(--slider-tooltip-x))] origin-[calc(-1*var(--slider-tooltip-x))_100%] rtl:origin-[calc(100%+var(--slider-tooltip-x))_100%] transition-[translate,scale] [transition-duration:var(--slider-glide),calc(var(--motion-duration-effects)*var(--motion-speed))] [transition-timing-function:var(--motion-ease-morph),var(--motion-ease-effects)] group-data-dragging/slider-thumb:scale-[calc(1/(1+0.1*var(--motion-intensity)*var(--motion-movement)))] group-data-[orientation=vertical]/slider-thumb:start-full group-data-[orientation=vertical]/slider-thumb:bottom-1/2 group-data-[orientation=vertical]/slider-thumb:ms-2 group-data-[orientation=vertical]/slider-thumb:mb-0 group-data-[orientation=vertical]/slider-thumb:[translate:0_50%] group-data-[orientation=vertical]/slider-thumb:origin-[0_50%] rtl:group-data-[orientation=vertical]/slider-thumb:origin-[100%_50%]';
const BUBBLE = 'motion-effects inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs bg-foreground text-background tabular-nums opacity-0 group-has-[:focus-visible]/slider-thumb:opacity-100 group-data-dragging/slider-thumb:opacity-100 group-data-linger/slider-thumb:opacity-100';
const BARS = 'flex items-end gap-px';
const BAR = 'rounded-t-[2px] min-w-0 flex-1';
const LIT =
  'inset-0! w-auto! transition-[clip-path] [transition-duration:var(--slider-glide)] ease-motion-morph [clip-path:inset(0_calc(100%-var(--slider-indicator-start)-var(--slider-indicator-size)-var(--slider-shift-end,0px))_0_calc(var(--slider-indicator-start)+var(--slider-shift-start,0px)))] rtl:[clip-path:inset(0_calc(var(--slider-indicator-start)+var(--slider-shift-start,0px))_0_calc(100%-var(--slider-indicator-start)-var(--slider-indicator-size)-var(--slider-shift-end,0px)))]';
const extraParts = ({ tooltip, histogram, orientation, defaultValue, disabled, bins, userClass }: ExtraInputs): PartContract[] => {
  const values = [defaultValue].flat();
  const chart = '[data-slot="slider-histogram"] > [data-slot="slider-control"]';
  const state = { 'data-orientation': orientation, 'data-disabled': flag(disabled) };
  return [
    { part: 'every bubble', selector: '[data-slot="slider-thumb"] > div > [data-slot="slider-tooltip"]', count: tooltip ? values.length : 0 },
    ...(tooltip
      ? values.flatMap((_, index): PartContract[] => [
          { part: `the place of the bubble of thumb ${index}`, selector: `${thumbAt(index)} > div`, attributes: { 'aria-hidden': 'true' }, classes: classes(BUBBLE_PLACE) },
          { part: `the bubble of thumb ${index}`, selector: `${thumbAt(index)} > div > [data-slot="slider-tooltip"]`, classes: classes(BUBBLE) },
        ])
      : []),
    { part: 'every SliderHistogram', selector: '[data-slot="slider"] > [data-slot="slider-histogram"]', count: histogram ? 1 : 0 },
    ...(histogram
      ? [
          { part: 'SliderHistogram', selector: '[data-slot="slider-histogram"]', attributes: { 'aria-hidden': 'true' }, classes: ['w-full', userClass ?? 'h-16'], absent: userClass ? ['h-16'] : [] },
          { part: 'the control of the bars', selector: chart, attributes: state, classes: classes('relative size-full touch-pan-y! select-none data-disabled:opacity-50') },
          { part: 'the bars', selector: `${chart} > div:first-child`, classes: classes(`${BARS} size-full`) },
          { part: 'every bar', selector: `${chart} > div:first-child > span`, count: bins ?? 24 },
          { part: 'a bar', selector: `${chart} > div:first-child > span:first-child`, classes: classes(`${BAR} bg-muted-foreground/20`) },
          { part: 'the lit bars', selector: `${chart} > [data-slot="slider-indicator"]`, attributes: state, classes: classes(`${BARS} ${LIT}`) },
          { part: 'every lit bar', selector: `${chart} > [data-slot="slider-indicator"] > span`, count: bins ?? 24 },
          { part: 'a lit bar', selector: `${chart} > [data-slot="slider-indicator"] > span:first-child`, classes: classes(`${BAR} bg-primary`) },
        ]
      : []),
  ];
};
const checkExtras = (parts: readonly unknown[]) => checkVariants({ component: 'slider', axes: extraAxes, imports: parts, template: extraTemplate, parts: extraParts });
const extras = [Slider, SliderHistogram, SliderTooltip];

describe('Slider rules: K3', { timeout: RULE_TIMEOUT_MS }, () => {
  it('K3: holds its contract for every combination of orientation, value and state', async ({ task }) => {
    holds(task, await checkVariants({ component: 'slider', axes, imports: [Slider], template, parts }));
  });

  it('K3: the group and each thumb take their names for every combination of aria-label, thumbLabels and value', async ({ task }) => {
    holds(task, await checkVariants({ component: 'slider', axes: nameAxes, imports: [Slider], template: nameTemplate, parts: nameParts }));
  });

  it('K3: the inputs take every combination of name, form, min, max and step', async ({ task }) => {
    holds(task, await checkVariants({ component: 'slider', axes: formAxes, imports: [Slider], template: formTemplate, parts: formParts }));
  });

  it('K3: the thumb is placed for every combination of thumbAlignment and orientation', async ({ task }) => {
    holds(task, await checkVariants({ component: 'slider', axes: alignAxes, imports: [Slider], template: alignTemplate, parts: alignParts, prepare: markPlacement }));
  });

  it('K3: the bubbles and the bars hold their contract for every combination of inputs', async ({ task }) => {
    holds(task, await checkExtras(extras));
  });

  it('catches a broken bubble: a Slider that draws one only over its first thumb', async ({ task }) => {
    const Broken = forkPart(
      Slider,
      withTemplate((source) => source.replace('@if (tooltip(); as tooltip)', '@if (thumb.index === 0 && tooltip(); as tooltip)')),
    );
    catches(task, await checkExtras(swap(extras, Slider, Broken)), /every bubble \[tooltip=true, .*1 elements match .*, expected 2/);
  });

  it('catches a broken cut of the lit bars: a SliderHistogram that does not bind the classes that cut them', async ({ task }) => {
    const Broken = forkPart(
      SliderHistogram,
      withTemplate((source) => source.replace(' [class]="litClasses"', '')),
    );
    catches(task, await checkExtras(swap(extras, SliderHistogram, Broken)), /the lit bars \[.*lacks the class \[clip-path:/);
  });

  it('catches a broken class binding: a Slider that does not bind its classes to the host', async ({ task }) => {
    const Broken = forkPart(Slider, withHost('[class]', undefined));
    const result = await checkVariants({ component: 'slider', axes, imports: [Broken], template, parts });
    catches(task, result, /Slider \[.*lacks the class data-\[orientation=horizontal\]:w-full/);
  });

  it('catches a broken orientation input: a Slider that does not forward `orientation` to the ui-sdk Slider', async ({ task }) => {
    const Broken = forkPart(Slider, withoutInput(SliderPrimitive, 'orientation'));
    const result = await checkVariants({ component: 'slider', axes, imports: [Broken], template, parts });
    catches(task, result, /orientation=vertical, .*data-orientation is "horizontal", expected "vertical"/);
  });

  it('catches a broken thumb: a Slider whose thumbs do not bind their classes', async ({ task }) => {
    const Broken = forkPart(
      Slider,
      withTemplate((source) => source.replace(' [class]="thumbClasses"', '')),
    );
    const result = await checkVariants({ component: 'slider', axes, imports: [Broken], template, parts });
    catches(task, result, /SliderThumb 0 \[.*lacks the class bg-white/);
  });

  it('catches a broken range: a Slider that draws one thumb whatever its value', async ({ task }) => {
    const Broken = forkPart(
      Slider,
      withTemplate((source) => source.replace('thumb of thumbs()', 'thumb of thumbs().slice(0, 1)')),
    );
    const result = await checkVariants({ component: 'slider', axes, imports: [Broken], template, parts });
    catches(task, result, /every SliderThumb \[.*1 elements match .*, expected 2/);
  });

  it('catches a broken name: a Slider that does not give its `aria-label` to its one thumb', async ({ task }) => {
    const Broken = forkPart(
      Slider,
      withTemplate((source) => source.replace(' [aria-label]="thumb.label"', '')),
    );
    const result = await checkVariants({ component: 'slider', axes: nameAxes, imports: [Broken], template: nameTemplate, parts: nameParts });
    catches(task, result, /the range input of thumb 0 \[ariaLabel=Price, .*defaultValue=50\]: its accessible name is not Price/);
  });

  it('catches a broken name input: a Slider that does not forward `name` to the ui-sdk Slider', async ({ task }) => {
    const Broken = forkPart(Slider, withoutInput(SliderPrimitive, 'name'));
    const result = await checkVariants({ component: 'slider', axes: formAxes, imports: [Broken], template: formTemplate, parts: formParts });
    catches(task, result, /name=volume, .*name is null, expected "volume"/);
  });

  it('catches a broken alignment input: a Slider that does not forward `thumbAlignment` to the ui-sdk Slider', async ({ task }) => {
    const Broken = forkPart(Slider, withoutInput(SliderPrimitive, 'thumbAlignment'));
    const result = await checkVariants({ component: 'slider', axes: alignAxes, imports: [Broken], template: alignTemplate, parts: alignParts, prepare: markPlacement });
    catches(task, result, /thumbAlignment=edge, .*data-placed is "no: /);
  });
});

// ---- K4 ----------------------------------------------------------------------------------

const MAX = 4;
const LARGE = 2;
const clamp = (value: number, low: number, high: number) => Math.min(high, Math.max(low, value));

const shift = (key: string): Step => ({
  name: `press Shift+${key}`,
  run: async (user) => void (await user.keyboard(`{Shift>}{${key}}{/Shift}`)),
});

// The keys of the WAI-ARIA slider pattern, and Shift with an arrow from the ui-sdk Slider page.
const KEYS = ['ArrowRight', 'ArrowUp', 'ArrowLeft', 'ArrowDown', 'PageUp', 'PageDown', 'Home', 'End'] as const;
const ARROWS = ['ArrowRight', 'ArrowUp', 'ArrowLeft', 'ArrowDown'] as const;
const keySteps = [press('Tab'), press('Shift+Tab'), ...KEYS.map(press), ...ARROWS.map(shift)];

// What a key does to a thumb that may move between `low` and `high`, from the pattern: an arrow
// moves one step, Page Up, Page Down and Shift with an arrow a large step, Home and End to the ends.
const move = (value: number, step: string, low: number, high: number): number => {
  const key = step.replace(/^press /, '');
  const up = /ArrowRight|ArrowUp|PageUp/.test(key);
  if (key === 'Home') return low;
  if (key === 'End') return high;
  const by = key.startsWith('Shift+') || key.startsWith('Page') ? LARGE : 1;
  return clamp(value + (up ? by : -by), low, high);
};
const isKey = (step: string) => step.startsWith('press ') && !step.endsWith('Tab');

const thumbNamed = (name: string) => (body: HTMLElement) =>
  body.querySelector<HTMLInputElement>(`input[type="range"][aria-label="${name}"]`);
const valueOf = (name: string, body: HTMLElement) => Number(thumbNamed(name)(body)?.value);
const focusOf = <F extends string>(body: HTMLElement): F | 'page' => {
  const active = body.ownerDocument.activeElement;
  if (!active || active === body) return 'page';
  return (active.getAttribute('aria-label') ?? active.textContent?.trim()) as F;
};
const tabFrom = <F extends string>(order: readonly F[], focus: F | 'page', by: 1 | -1): F | 'page' => {
  if (focus === 'page') return by === 1 ? order[0]! : order.at(-1)!;
  return order[order.indexOf(focus) + by] ?? 'page';
};

const everyPartAgrees: Invariant = {
  name: 'the thumbs, their positions and the form input agree on the value',
  check: ({ body }) => {
    for (const slider of body.querySelectorAll('[data-slot="slider"]')) {
      const inputs = [...slider.querySelectorAll<HTMLInputElement>('input[type="range"]')];
      const values = inputs.map((input) => Number(input.value));
      const hidden = slider.nextElementSibling;
      const name = inputs.map((input) => input.getAttribute('aria-label')).join(' and ');
      if (!(hidden instanceof HTMLInputElement) || hidden.value !== values.join('/'))
        return `${name} show ${values.join('/')} and the form input holds ${hidden instanceof HTMLInputElement ? hidden.value : 'nothing, it is missing'}`;
      for (const [index, input] of inputs.entries()) {
        const at = input.parentElement!.style.getPropertyValue('--slider-thumb-position');
        if (at !== `${(values[index]! / MAX) * 100}%`) return `${input.getAttribute('aria-label')} is ${values[index]} of ${MAX} and its thumb sits at ${at}`;
        if (input.parentElement!.getAttribute('data-index') !== String(index))
          return `thumb ${index} of ${name} says it is thumb ${input.parentElement!.getAttribute('data-index')}`;
        if (index > 0 && values[index]! < values[index - 1]!) return `${name} are out of order: ${values.join('/')}`;
      }
    }
    return undefined;
  },
};

// One thumb, a read-only slider, a disabled one and a form reset. A read-only slider takes focus
// and keeps its value. A disabled one takes neither and Tab skips it. A press on a thumb focuses
// it and moves nothing. A form reset returns each slider to its first value.
const singleFixture = `
  <form>
    <div t0Slider aria-label="Volume" name="volume" [defaultValue]="2" [max]="${MAX}" [largeStep]="${LARGE}"></div>
    <div t0Slider aria-label="Storage" [defaultValue]="2" [max]="${MAX}" [largeStep]="${LARGE}" readOnly></div>
    <div t0Slider aria-label="Quota" [defaultValue]="2" [max]="${MAX}" [largeStep]="${LARGE}" disabled></div>
    <button type="reset">Reset</button>
  </form>`;

type SingleFocus = 'page' | 'Volume' | 'Storage' | 'Reset';
interface SingleState {
  readonly focus: SingleFocus;
  readonly volume: number;
  readonly storage: number;
  readonly quota: number;
}
const SINGLE_ORDER = ['Volume', 'Storage', 'Reset'] as const;
const singleModel: Model<SingleState> = {
  initial: { focus: 'Volume', volume: 2, storage: 2, quota: 2 },
  next(state, step) {
    if (step === 'press Tab') return { ...state, focus: tabFrom(SINGLE_ORDER, state.focus, 1) };
    if (step === 'press Shift+Tab') return { ...state, focus: tabFrom(SINGLE_ORDER, state.focus, -1) };
    if (isKey(step)) return state.focus === 'Volume' ? { ...state, volume: move(state.volume, step, 0, MAX) } : state;
    if (step === 'click Reset') return { ...state, focus: 'Reset', volume: 2 };
    if (step === 'click the Volume thumb') return { ...state, focus: 'Volume' };
    if (step === 'click the Storage thumb') return { ...state, focus: 'Storage' };
    // A press on a disabled thumb lands on the page.
    return { ...state, focus: 'page' };
  },
  view: (body) => ({
    focus: focusOf<SingleFocus>(body),
    volume: valueOf('Volume', body),
    storage: valueOf('Storage', body),
    quota: valueOf('Quota', body),
  }),
};
const single = (part: unknown) => ({
  component: 'slider',
  mount: () => mount(singleFixture, [part]),
  // Focus starts on the first thumb, as it would for someone who tabbed to it.
  start: [press('Tab')],
  steps: [
    ...keySteps,
    ...['Volume', 'Storage', 'Quota'].map((name) => click(`the ${name} thumb`, thumbNamed(name))),
    click('Reset', (body) => body.querySelector('button[type="reset"]')),
  ],
  model: singleModel,
  invariants: [...COMMON, everyPartAgrees],
});

// A range of two thumbs that stay one step apart. A thumb moves as far as its neighbour allows,
// Home and End included, and Tab goes through the thumbs in order.
const GAP = 1;
const rangeFixture = `
  <div t0Slider aria-label="Price" [thumbLabels]="['Low', 'High']" [defaultValue]="[1, 3]" [max]="${MAX}" [largeStep]="${LARGE}" [minStepsBetweenThumbs]="${GAP}"></div>`;

type RangeFocus = 'page' | 'Low' | 'High';
interface RangeState {
  readonly focus: RangeFocus;
  readonly low: number;
  readonly high: number;
}
const RANGE_ORDER = ['Low', 'High'] as const;
const rangeModel: Model<RangeState> = {
  initial: { focus: 'Low', low: 1, high: 3 },
  next(state, step) {
    if (step === 'press Tab') return { ...state, focus: tabFrom(RANGE_ORDER, state.focus, 1) };
    if (step === 'press Shift+Tab') return { ...state, focus: tabFrom(RANGE_ORDER, state.focus, -1) };
    if (isKey(step)) {
      if (state.focus === 'Low') return { ...state, low: move(state.low, step, 0, state.high - GAP) };
      if (state.focus === 'High') return { ...state, high: move(state.high, step, state.low + GAP, MAX) };
      return state;
    }
    return { ...state, focus: step === 'click the Low thumb' ? 'Low' : 'High' };
  },
  view: (body) => ({ focus: focusOf<RangeFocus>(body), low: valueOf('Low', body), high: valueOf('High', body) }),
};
const range = (part: unknown) => ({
  component: 'slider',
  mount: () => mount(rangeFixture, [part]),
  start: [press('Tab')],
  steps: [...keySteps, ...RANGE_ORDER.map((name) => click(`the ${name} thumb`, thumbNamed(name)))],
  model: rangeModel,
  invariants: [...COMMON, everyPartAgrees],
});

describe('Slider rules: K4', { timeout: RULE_TIMEOUT_MS }, () => {
  it('K4: every reachable state of a single slider in a form agrees with the model and keeps the invariants', async ({ task }) => {
    holds(task, await explore(single(Slider)));
  });

  it('K4: every reachable state of a range agrees with the model and keeps the invariants', async ({ task }) => {
    holds(task, await explore(range(Slider)));
  });

  it('catches a broken read-only slider: a Slider that does not forward `readOnly` to the ui-sdk Slider', async ({ task }) => {
    const Broken = forkPart(Slider, withoutInput(SliderPrimitive, 'readOnly'));
    catches(task, await explore(single(Broken)), /reference model: the model expects \{[^}]*"storage":2[^}]*\}, the page shows \{[^}]*"storage":[^2]/);
  });

  it('catches a broken gap: a Slider that does not forward `minStepsBetweenThumbs` to the ui-sdk Slider', async ({ task }) => {
    const Broken = forkPart(Slider, withoutInput(SliderPrimitive, 'minStepsBetweenThumbs'));
    // The thumbs meet, which the model's gap of one step forbids.
    catches(task, await explore(range(Broken)), /reference model: the model expects \{[^}]*\}, the page shows \{[^}]*"low":(\d),"high":\1\}/);
  });
});
