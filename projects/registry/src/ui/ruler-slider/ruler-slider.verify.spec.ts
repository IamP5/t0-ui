// K3 and K4 for ruler-slider.
//
// K3 property: for every combination of value, bounds, disabled, read-only and required, the root, the
// track, the box that scrolls, the scale, the ticks and the mark render with their data-slot, the state
// attributes of that combination and every class of the nova style, the ruler is as long as its steps
// and scrolled to its value, and the range input has the name of the mark. The ticks take every
// combination of step, spacing and majorEvery.
// Harm: a ruler whose mark is not on its value, a tall tick beside its number, a disabled ruler that
// scrolls, or a slider that assistive tech and agents cannot name.
// K3 scope: `minStepsBetweenThumbs`, `orientation` and `thumbAlignment` change nothing here. `defaultValue`, `name` and `form` are sampled in their own product. `largeStep` shows only
// in what a key does, so K4 has it. `format`, `locale`, `controller`, `debug` and `tickLabel` take
// objects or any text, so none of them is in a product (ruler-slider.spec.ts has them). Where the parts
// are on the page is measured in verification/motion/ruler-slider.test.ts.
//
// K4 property: from the first render, every state the steps below can reach agrees with the reference
// model, and the invariants hold in each. Harm: a key that steps the wrong way, a disabled or
// read-only ruler that moves, or a ruler, a range input and a form value that disagree.
// K4 scope: a form with an open, a read-only and a disabled ruler and a Reset button, in jsdom, left to
// right, with no motion, where the ruler is on its value in the frame after a change. Not covered: a
// scroll, a press and a drag, since jsdom has no layout (the browser test has them), right to left, a
// controlled value and a canceled change.
import { Slider as SliderPrimitive } from '@ui-sdk/angular/slider';
import { override } from '@/lib/utils';
import { click, explore, press, type Model, type Step } from '../../../testing/explore';
import { COMMON, type Invariant } from '../../../testing/invariants';
import { attrs, forkPart, mount, swap, withHost, withoutInput, withTemplate } from '../../../testing/mount';
import { catches, holds } from '../../../testing/rule';
import { scaled } from '../../../testing/timeouts';
import { checkVariants, type Combination, type PartContract } from '../../../testing/variants';
import { RulerSlider, RulerSliderIndicator, RulerSliderTrack } from './ruler-slider';

// ---- K3 ----------------------------------------------------------------------------------

const ROOT = 'flex w-full min-w-0 flex-col gap-3';
const TRACK = 'group/ruler-slider-track relative isolate h-12 w-full min-w-0 select-none data-disabled:opacity-50';
const VIEWPORT =
  'flex size-full mask-x-from-70% no-scrollbar overflow-y-hidden overscroll-x-contain outline-none before:w-1/2 before:shrink-0 after:w-1/2 after:shrink-0';
const SCALE = 'relative h-full shrink-0';
const TICKS =
  'absolute inset-x-[-0.5px] top-0 h-6 bg-repeat-x rtl:-scale-x-100 [--ruler-slider-tick:color-mix(in_oklab,var(--muted-foreground)_45%,transparent)] [background-image:linear-gradient(to_right,var(--muted-foreground)_1px,transparent_1px),linear-gradient(to_right,var(--ruler-slider-tick)_1px,transparent_1px),linear-gradient(to_right,var(--ruler-slider-tick)_1px,transparent_1px)] [background-size:var(--ruler-slider-major)_100%,var(--ruler-slider-half)_--spacing(1.5),var(--ruler-slider-minor)_--spacing(2.5)] [background-position:var(--ruler-slider-start)_0,var(--ruler-slider-start)_--spacing(2.5),0_0]';
const LABEL = 'absolute top-8 -translate-x-1/2 text-xs leading-4 whitespace-nowrap text-muted-foreground tabular-nums rtl:translate-x-1/2';
const INDICATOR =
  'bg-primary w-0.75 rounded-full ring-ring/50 has-[:focus-visible]:ring-3 pointer-events-none absolute top-0 start-1/2 h-7 origin-top -translate-x-1/2 transition-[scale,box-shadow] duration-motion-effects ease-motion-effects rtl:translate-x-1/2 group-data-dragging/ruler-slider-track:scale-y-[calc(1+0.15*var(--motion-intensity)*var(--motion-movement))]';
const THUMB = 'inset-0! m-0! translate-none!';

const RULE_TIMEOUT_MS = scaled(120_000);
const imports = [RulerSlider, RulerSliderIndicator, RulerSliderTrack];
const split = (value: string) => value.split(' ');
const flag = (on: boolean | undefined) => (on ? '' : null);
const ROOT_SELECTOR = '[data-slot="slider"]';
const VIEWPORT_SELECTOR = '[data-slot="ruler-slider-viewport"]';

const ruler = (inputs: object, { track, root, mark }: { track?: object; root?: string; mark?: string } = {}) =>
  `<div t0RulerSlider ${attrs({ ...inputs, class: root })}>
    <div t0RulerSliderTrack ${attrs({ ...track })}>
      <div t0RulerSliderIndicator aria-label="Weight" ${attrs({ class: mark })}></div>
    </div>
  </div>`;

// A scroll and a style are no attributes of their own, so the rule writes down what they are.
const read = async () => {
  for (const viewport of document.body.querySelectorAll<HTMLElement>(VIEWPORT_SELECTOR)) viewport.setAttribute('data-place', String(viewport.scrollLeft));
  for (const scale of document.body.querySelectorAll<HTMLElement>('[data-slot="ruler-slider-scale"]')) scale.setAttribute('data-length', `${scale.style.width} ${scale.style.marginInlineStart}`.trim());
  for (const ticks of document.body.querySelectorAll<HTMLElement>('[data-slot="ruler-slider-ticks"]'))
    ticks.setAttribute('data-ticks', ['minor', 'half', 'major', 'start'].map((name) => ticks.style.getPropertyValue(`--ruler-slider-${name}`)).join(' '));
};

const axes = {
  value: [undefined, 10, 25, [40]],
  min: [undefined, 10],
  max: [undefined, 50],
  disabled: [false, true],
  readOnly: [false, true],
  required: [false, true],
} as const;
type Inputs = Combination<typeof axes>;

const parts = ({ value, disabled, readOnly, required, ...bounds }: Inputs): PartContract[] => {
  const [min, max] = [bounds.min ?? 0, bounds.max ?? 100];
  const at = [value ?? min].flat()[0]!;
  const locked = disabled || readOnly;
  const state = { 'data-orientation': 'horizontal', 'data-disabled': flag(disabled), 'data-readonly': flag(readOnly), 'data-required': flag(required) };
  return [
    { part: 'RulerSlider', selector: ROOT_SELECTOR, role: 'group', slot: 'slider', attributes: state, classes: split(ROOT) },
    {
      part: 'RulerSliderTrack',
      selector: `${ROOT_SELECTOR} > [data-slot="ruler-slider-track"]`,
      slot: 'ruler-slider-track',
      attributes: { 'data-disabled': flag(disabled), 'data-scrolling': null, 'data-dragging': null },
      classes: split(TRACK),
    },
    {
      part: 'the viewport',
      selector: `[data-slot="ruler-slider-track"] > ${VIEWPORT_SELECTOR}`,
      attributes: { 'data-place': String((at - min) * 10), tabindex: '-1' },
      classes: [...split(VIEWPORT), ...(locked ? ['overflow-x-hidden'] : ['overflow-x-auto', 'cursor-grab', 'active:cursor-grabbing'])],
      absent: locked ? ['overflow-x-auto', 'cursor-grab', 'active:cursor-grabbing'] : ['overflow-x-hidden'],
    },
    {
      part: 'the scale',
      selector: `${VIEWPORT_SELECTOR} > [data-slot="ruler-slider-scale"]`,
      attributes: { 'aria-hidden': 'true', 'data-length': `${(max - min) * 10}px` },
      classes: split(SCALE),
    },
    { part: 'the ticks', selector: '[data-slot="ruler-slider-ticks"]', attributes: { 'data-ticks': '10px 50px 100px 0px' }, classes: split(TICKS) },
    { part: 'a number', selector: '[data-slot="ruler-slider-label"]', count: (max - min) / 10 + 1, classes: split(LABEL) },
    {
      part: 'RulerSliderIndicator',
      selector: '[data-slot="ruler-slider-track"] > [data-slot="ruler-slider-indicator"]',
      slot: 'ruler-slider-indicator',
      attributes: { 'aria-label': null, role: null },
      classes: split(INDICATOR),
    },
    { part: 'the thumb', selector: '[data-slot="ruler-slider-indicator"] > [data-slot="slider-thumb"]', slot: 'slider-thumb', attributes: state, classes: split(THUMB) },
    {
      part: 'the range input',
      selector: '[data-slot="slider-thumb"] > input[type="range"]',
      role: 'slider',
      name: 'Weight',
      attributes: {
        'aria-orientation': 'horizontal',
        'aria-valuetext': String(at),
        min: String(min),
        max: String(max),
        disabled: flag(disabled),
        'aria-readonly': readOnly ? 'true' : null,
      },
    },
  ];
};

const tickAxes = {
  min: [undefined, 1],
  step: [undefined, 0.5, 2],
  spacing: [undefined, 16],
  majorEvery: [undefined, 3, 4],
} as const;
type TickInputs = Combination<typeof tickAxes>;
const tickTemplate = ({ min, step, ...track }: TickInputs) => ruler({ min, step, max: 25 }, { track });
const tickParts = (inputs: TickInputs): PartContract[] => {
  const { min, step, spacing, majorEvery }: Record<keyof TickInputs, number> = { min: inputs.min ?? 0, step: inputs.step ?? 1, spacing: inputs.spacing ?? 10, majorEvery: inputs.majorEvery ?? 10 };
  const ticks = Array.from({ length: Math.floor((25 - min) / step) + 1 }, (_, index) => min + index * step);
  // With a step of 2 from 1, no tick is on a multiple, and the numbers count from the first one.
  const even = Number.isInteger(min / step);
  const tall = ticks.map((value, index) => (even ? Number.isInteger(value / (step * majorEvery)) : index % majorEvery === 0));
  return [
    { part: 'the scale', selector: '[data-slot="ruler-slider-scale"]', attributes: { 'data-length': `${(ticks.length - 1) * spacing}px` } },
    {
      part: 'the ticks',
      selector: '[data-slot="ruler-slider-ticks"]',
      attributes: {
        'data-ticks': `${spacing}px ${majorEvery % 2 ? 0 : (majorEvery * spacing) / 2}px ${majorEvery * spacing}px ${tall.indexOf(true) * spacing}px`,
      },
    },
    { part: 'a number', selector: '[data-slot="ruler-slider-label"]', count: tall.filter(Boolean).length },
  ];
};

const classAxes = {
  root: [undefined, 'flex-row'],
  track: [undefined, 'h-16 bg-muted'],
  mark: [undefined, 'bg-destructive'],
} as const;
type ClassInputs = Combination<typeof classAxes>;
const styled = (name: string, slot: string, base: string, user: string | undefined, gone: string): PartContract => ({
  part: name,
  selector: `[data-slot="${slot}"]`,
  classes: split(override(base, user)),
  absent: user ? [gone] : [],
});
const classTemplate = ({ root, track, mark }: ClassInputs) => ruler({}, { root, track: { class: track }, mark });
const classParts = ({ root, track, mark }: ClassInputs): PartContract[] => [
  styled('RulerSlider', 'slider', ROOT, root, 'flex-col'),
  styled('RulerSliderTrack', 'ruler-slider-track', TRACK, track, 'h-12'),
  styled('RulerSliderIndicator', 'ruler-slider-indicator', INDICATOR, mark, 'bg-primary'),
];

const formAxes = {
  defaultValue: [undefined, 30],
  name: [undefined, 'weight'],
  form: [undefined, 'settings'],
  step: [undefined, 5],
} as const;
type FormInputs = Combination<typeof formAxes>;
const formParts = ({ defaultValue, name, form, step }: FormInputs): PartContract[] => [
  { part: 'the range input', selector: 'input[type="range"]', role: 'slider', name: 'Weight', attributes: { step: String(step ?? 1) } },
  {
    part: 'the hidden form input',
    selector: 'input[data-slot="slider-input"]',
    attributes: { type: 'hidden', name: name ?? null, form: form ?? null, value: String(defaultValue ?? 0) },
  },
];

const nameAxes = {
  label: [undefined, 'Height'],
  labelledby: [undefined, 'title'],
  describedby: [undefined, 'hint'],
} as const;
type NameInputs = Combination<typeof nameAxes>;
const nameTemplate = ({ label, labelledby, describedby }: NameInputs) =>
  `<p id="title">Depth</p><p id="hint">In meters</p>
  <div t0RulerSlider><div t0RulerSliderTrack><div t0RulerSliderIndicator ${attrs({ 'aria-label': label, 'aria-labelledby': labelledby, 'aria-describedby': describedby })}></div></div></div>`;
const nameParts = ({ label, labelledby, describedby }: NameInputs): PartContract[] => [
  { part: 'RulerSliderIndicator', selector: '[data-slot="ruler-slider-indicator"]', attributes: { 'aria-label': null, 'aria-labelledby': null, 'aria-describedby': null } },
  {
    part: 'the range input',
    selector: 'input[type="range"]',
    role: 'slider',
    ...(labelledby ? { name: 'Depth' } : label ? { name: label } : {}),
    attributes: { 'aria-label': label ?? null, 'aria-labelledby': labelledby ?? null, 'aria-describedby': describedby ?? null },
  },
];

const check = (parts_: readonly unknown[] = imports) =>
  checkVariants({ component: 'ruler-slider', axes, imports: parts_, template: (inputs: Inputs) => ruler(inputs), parts, prepare: read });
const checkTicks = (parts_: readonly unknown[] = imports) =>
  checkVariants({ component: 'ruler-slider', axes: tickAxes, imports: parts_, template: tickTemplate, parts: tickParts, prepare: read });
const checkNames = (parts_: readonly unknown[] = imports) =>
  checkVariants({ component: 'ruler-slider', axes: nameAxes, imports: parts_, template: nameTemplate, parts: nameParts });

describe('RulerSlider rules: K3', { timeout: RULE_TIMEOUT_MS }, () => {
  it('K3: holds its contract for every combination of value, bounds and state', async ({ task }) => {
    holds(task, await check());
  });

  it('K3: the ruler has a tick per step and a tall one per number, for every step, spacing and count', async ({ task }) => {
    holds(task, await checkTicks());
  });

  it('K3: each part takes a user class over its own', async ({ task }) => {
    holds(task, await checkVariants({ component: 'ruler-slider', axes: classAxes, imports, template: classTemplate, parts: classParts }));
  });

  it('K3: the inputs take every combination of first value, name, form and step', async ({ task }) => {
    holds(task, await checkVariants({ component: 'ruler-slider', axes: formAxes, imports, template: (inputs: FormInputs) => ruler(inputs), parts: formParts }));
  });

  it('K3: the slider takes the name and the description of the mark', async ({ task }) => {
    holds(task, await checkNames());
  });

  it('catches a broken lock: a RulerSliderTrack that scrolls while it is disabled', async ({ task }) => {
    const Broken = forkPart(
      RulerSliderTrack,
      withTemplate((source) => source.replace('[class.overflow-x-hidden]="locked()"', '')),
    );
    catches(task, await check(swap(imports, RulerSliderTrack, Broken)), /the viewport \[.*disabled=true.*lacks the class overflow-x-hidden/);
  });

  it('catches a broken tick: a RulerSliderTrack whose tall ticks do not start on the first number', async ({ task }) => {
    const Broken = forkPart(
      RulerSliderTrack,
      withTemplate((source) => source.replace('[style.--ruler-slider-start.px]="start()"', '[style.--ruler-slider-start.px]="0"')),
    );
    catches(task, await checkTicks(swap(imports, RulerSliderTrack, Broken)), /the ticks \[min=1, .*data-ticks is "[^"]* 0px", expected "[^"]* [1-9]\d*px"/);
  });

  it('catches a broken class binding: a RulerSliderIndicator that does not bind its classes', async ({ task }) => {
    const Broken = forkPart(RulerSliderIndicator, withHost('[class]', undefined));
    catches(task, await check(swap(imports, RulerSliderIndicator, Broken)), /RulerSliderIndicator \[.*lacks the class bg-primary/);
  });

  it('catches a broken name: a RulerSliderIndicator that does not give its `aria-label` to the slider', async ({ task }) => {
    const Broken = forkPart(
      RulerSliderIndicator,
      withTemplate((source) => source.replace('[aria-label]="ariaLabel()"', '')),
    );
    catches(task, await checkNames(swap(imports, RulerSliderIndicator, Broken)), /the range input \[label=Height, .*its accessible name is not Height/);
  });
});

// ---- K4 ----------------------------------------------------------------------------------

const MAX = 4;
const LARGE = 2;
const shift = (key: string): Step => ({
  name: `press Shift+${key}`,
  run: async (user) => void (await user.keyboard(`{Shift>}{${key}}{/Shift}`)),
});
const KEYS = ['ArrowRight', 'ArrowUp', 'ArrowLeft', 'ArrowDown', 'PageUp', 'PageDown', 'Home', 'End'] as const;

// The keys of the WAI-ARIA slider pattern, and Shift with an arrow from the ui-sdk Slider page.
const move = (value: number, step: string): number => {
  const key = step.replace(/^press /, '');
  if (key === 'Home') return 0;
  if (key === 'End') return MAX;
  const by = key.startsWith('Shift+') || key.startsWith('Page') ? LARGE : 1;
  return Math.min(MAX, Math.max(0, value + (/Right|Up/.test(key) ? by : -by)));
};

const range = (name: string) => (body: HTMLElement) => body.querySelector<HTMLInputElement>(`input[type="range"][aria-label="${name}"]`);
const NAMES = ['Open', 'Fixed', 'Locked'] as const;

const everyPartAgrees: Invariant = {
  name: 'the ruler, the range input and the form input agree on the value',
  check: ({ body }) => {
    for (const root of body.querySelectorAll<HTMLElement>(ROOT_SELECTOR)) {
      const input = root.querySelector<HTMLInputElement>('input[type="range"]')!;
      const name = input.getAttribute('aria-label');
      const place = root.querySelector(VIEWPORT_SELECTOR)!.scrollLeft;
      if (place !== Number(input.value) * 10) return `${name} is ${input.value} and its ruler is at ${place}`;
      const hidden = root.nextElementSibling;
      if (!(hidden instanceof HTMLInputElement) || hidden.value !== input.value) return `${name} shows ${input.value} and the form input does not hold it`;
    }
    return undefined;
  },
};

const box = (name: string, more = '') =>
  `<div t0RulerSlider [defaultValue]="2" [max]="${MAX}" [largeStep]="${LARGE}" ${more}>
    <div t0RulerSliderTrack><div t0RulerSliderIndicator aria-label="${name}"></div></div>
  </div>`;
const fixture = `<form>${box('Open', 'name="weight"')}${box('Fixed', 'readOnly')}${box('Locked', 'disabled')}<button type="reset">Reset</button></form>`;

type Focus = 'page' | 'Open' | 'Fixed' | 'Reset';
interface State {
  readonly focus: Focus;
  readonly open: number;
  readonly fixed: number;
  readonly locked: number;
}
const ORDER = ['Open', 'Fixed', 'Reset'] as const;
const tab = (focus: Focus, by: 1 | -1): Focus => (focus === 'page' ? (by === 1 ? ORDER[0] : ORDER.at(-1)!) : (ORDER[ORDER.indexOf(focus) + by] ?? 'page'));

const model: Model<State> = {
  initial: { focus: 'Open', open: 2, fixed: 2, locked: 2 },
  next(state, step) {
    if (step === 'press Tab') return { ...state, focus: tab(state.focus, 1) };
    if (step === 'press Shift+Tab') return { ...state, focus: tab(state.focus, -1) };
    if (step.startsWith('press ')) return state.focus === 'Open' ? { ...state, open: move(state.open, step) } : state;
    if (step === 'click Reset') return { ...state, focus: 'Reset', open: 2 };
    if (step === 'click the Open mark') return { ...state, focus: 'Open' };
    if (step === 'click the Fixed mark') return { ...state, focus: 'Fixed' };
    // A press on a disabled mark lands on the page.
    return { ...state, focus: 'page' };
  },
  view: (body) => {
    const active = body.ownerDocument.activeElement;
    const value = (name: string) => Number(range(name)(body)?.value);
    return {
      focus: !active || active === body ? 'page' : ((active.getAttribute('aria-label') ?? active.textContent!.trim()) as Focus),
      open: value('Open'),
      fixed: value('Fixed'),
      locked: value('Locked'),
    };
  },
};
const states = (parts_: readonly unknown[] = imports) => ({
  component: 'ruler-slider',
  mount: () => mount(fixture, parts_),
  // Focus starts on the first mark, as it would for someone who tabbed to it.
  start: [press('Tab')],
  steps: [
    press('Tab'),
    press('Shift+Tab'),
    ...KEYS.map(press),
    shift('ArrowRight'),
    shift('ArrowLeft'),
    ...NAMES.map((name) => click(`the ${name} mark`, range(name))),
    click('Reset', (body) => body.querySelector('button[type="reset"]')),
  ],
  model,
  invariants: [...COMMON, everyPartAgrees],
});

describe('RulerSlider rules: K4', { timeout: RULE_TIMEOUT_MS }, () => {
  // Without motion a ruler is on its value at once, so the invariants can read it after each step.
  beforeEach(() => document.documentElement.style.setProperty('--motion-speed', '0'));
  afterEach(() => document.documentElement.style.removeProperty('--motion-speed'));

  it('K4: every reachable state of three rulers in a form agrees with the model and keeps the invariants', async ({ task }) => {
    holds(task, await explore(states()));
  });

  it('catches a broken read-only ruler: a RulerSlider that does not forward `readOnly`', async ({ task }) => {
    const Broken = forkPart(RulerSlider, withoutInput(SliderPrimitive, 'readOnly'));
    catches(task, await explore(states(swap(imports, RulerSlider, Broken))), /reference model: the model expects \{[^}]*"fixed":2[^}]*\}, the page shows \{[^}]*"fixed":[^2]/);
  });

  it('catches a broken maximum: a RulerSlider that does not forward `max`', async ({ task }) => {
    const Broken = forkPart(RulerSlider, withoutInput(SliderPrimitive, 'max'));
    catches(task, await explore(states(swap(imports, RulerSlider, Broken))), /reference model: the model expects \{[^}]*"open":4[^}]*\}, the page shows \{[^}]*"open":[^4]/);
  });
});
