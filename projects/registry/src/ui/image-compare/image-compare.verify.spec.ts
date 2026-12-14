// K3 and K4 for image-compare.
//
// K3 property: for every combination of orientation, value, bounds, disabled, read-only and user
// class, the frame, the two images, the line and the thumb render with their data-slot, the state
// attributes of that combination and every class of the nova style, the place of the split is the
// share of the value between the bounds, and the range input has the name of the handle.
// Harm: a split that is not where the value says, a vertical frame that clips from the side, or a
// slider that assistive tech and agents cannot name.
// K3 scope: `defaultValue`, `step`, `name` and `form` are sampled in their own product. `largeStep`
// shows only in what a key does, so K4 has it. `format`, `locale`, `controller` and `debug` take
// objects, and `minStepsBetweenThumbs` needs two thumbs, so none of them is in a product. Where the
// parts are on the page is measured in verification/motion/image-compare.test.ts.
//
// K4 property: from the first render, every state the steps below can reach agrees with the
// reference model, and the invariants hold in each. Harm: a key that steps the wrong way, a
// disabled or read-only frame that moves, or a split, a range input and a form value that disagree.
// K4 scope: a form with an open, a read-only and a disabled frame and a Reset button, in jsdom, left
// to right. Not covered: a press and a drag on the image, since jsdom has no layout
// (image-compare.spec.ts and the browser test have them), a vertical frame, right to left, a
// controlled value and a canceled change.
import { Slider as SliderPrimitive } from '@ui-sdk/angular/slider';
import { override } from '@/lib/utils';
import { click, explore, press, type Model, type Step } from '../../../testing/explore';
import { COMMON, type Invariant } from '../../../testing/invariants';
import { attrs, forkPart, mount, swap, withHost, withoutInput, withTemplate } from '../../../testing/mount';
import { catches, holds } from '../../../testing/rule';
import { scaled } from '../../../testing/timeouts';
import { checkVariants, type Combination, type PartContract } from '../../../testing/variants';
import { ImageCompare, ImageCompareAfter, ImageCompareBefore, ImageCompareHandle } from './image-compare';

// ---- K3 ----------------------------------------------------------------------------------

const ROOT =
  'rounded-xl group/image-compare relative isolate block min-h-0 overflow-clip bg-muted select-none [--image-compare-at:calc(var(--image-compare-position)+var(--image-compare-lag,0%))]';
const CONTROL =
  'size-full touch-pan-y! cursor-ew-resize data-disabled:cursor-default data-[orientation=vertical]:touch-pan-x! data-[orientation=vertical]:cursor-ns-resize';
const TRACK = 'relative size-full';
const BEFORE =
  'pointer-events-none absolute inset-0 z-10 size-full object-cover [clip-path:inset(0_calc(100%-var(--image-compare-at))_0_0)] rtl:[clip-path:inset(0_0_0_calc(100%-var(--image-compare-at)))] group-data-[orientation=vertical]/image-compare:[clip-path:inset(0_0_var(--image-compare-at)_0)]';
const AFTER = 'pointer-events-none relative block size-full object-cover';
const HANDLE =
  'pointer-events-none absolute inset-0 z-20 before:absolute before:bg-white before:ring-1 before:ring-black/10 group-data-[orientation=horizontal]/image-compare:before:inset-y-0 group-data-[orientation=horizontal]/image-compare:before:start-(--image-compare-at) group-data-[orientation=horizontal]/image-compare:before:-ms-px group-data-[orientation=horizontal]/image-compare:before:w-0.5 group-data-[orientation=vertical]/image-compare:before:inset-x-0 group-data-[orientation=vertical]/image-compare:before:bottom-(--image-compare-at) group-data-[orientation=vertical]/image-compare:before:-mb-px group-data-[orientation=vertical]/image-compare:before:h-0.5';
const THUMB =
  "border-ring ring-ring/50 rounded-full border bg-white transition-[color,box-shadow] hover:ring-3 active:ring-3 has-[:focus-visible]:ring-ring! has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-white size-8 text-black has-[:focus-visible]:ring-3 has-[:focus-visible]:outline-offset-3 [&_svg:not([class*='size-'])]:size-4 pointer-events-auto flex touch-none items-center justify-center group-data-disabled/image-compare:pointer-events-none group-data-disabled/image-compare:opacity-50 [--image-compare-thumb:clamp(var(--image-compare-inset,--spacing(6)),var(--image-compare-at),100%-var(--image-compare-inset,--spacing(6)))] data-[orientation=horizontal]:mx-auto! data-[orientation=horizontal]:[inset-inline:calc(var(--image-compare-thumb)-50%)_calc(50%-var(--image-compare-thumb))]! data-[orientation=horizontal]:[translate:0_-50%]! data-[orientation=vertical]:bottom-(--image-compare-thumb)! data-[orientation=vertical]:[translate:-50%_50%]! [&_svg]:pointer-events-none [&_svg]:shrink-0";
const ICON = 'rotate-90 group-data-[orientation=vertical]/image-compare:rotate-0';

const RULE_TIMEOUT_MS = scaled(120_000);
const imports = [ImageCompare, ImageCompareAfter, ImageCompareBefore, ImageCompareHandle];
const split = (value: string) => value.split(' ');
const flag = (on: boolean | undefined) => (on ? '' : null);
const ROOT_SELECTOR = '[data-slot="slider"]';

const frame = (inputs: object, classes: { before?: string; after?: string; handle?: string; root?: string } = {}) =>
  `<div t0ImageCompare ${attrs({ ...inputs, class: classes.root })}>
    <img t0ImageCompareBefore src="/placeholder.svg" alt="Before" ${attrs({ class: classes.before })} />
    <img t0ImageCompareAfter src="/placeholder.svg" alt="After" ${attrs({ class: classes.after })} />
    <div t0ImageCompareHandle aria-label="Repair" ${attrs({ class: classes.handle })}></div>
  </div>`;

const axes = {
  orientation: [undefined, 'horizontal', 'vertical'],
  value: [undefined, 10, 25, [40]],
  min: [undefined, 10],
  max: [undefined, 50],
  disabled: [false, true],
  readOnly: [false, true],
  required: [false, true],
} as const;
type Inputs = Combination<typeof axes>;

// The place is a custom property of the style attribute, which holds nothing else.
const markPlace = async () => {
  const root = document.body.querySelector<HTMLElement>(ROOT_SELECTOR)!;
  root.setAttribute('data-place', root.style.getPropertyValue('--image-compare-position'));
};
const parts = ({ orientation = 'horizontal', value, disabled, readOnly, required, ...bounds }: Inputs): PartContract[] => {
  const [min, max] = [bounds.min ?? 0, bounds.max ?? 100];
  const at = [value ?? min].flat()[0]!;
  const state = {
    'data-orientation': orientation,
    'data-disabled': flag(disabled),
    'data-readonly': flag(readOnly),
    'data-required': flag(required),
  };
  return [
    {
      part: 'ImageCompare',
      selector: ROOT_SELECTOR,
      role: 'group',
      slot: 'slider',
      attributes: { ...state, 'data-place': `${((at - min) / (max - min)) * 100}%` },
      classes: split(ROOT),
    },
    { part: 'the control', selector: `${ROOT_SELECTOR} > [data-slot="slider-control"]`, slot: 'slider-control', attributes: state, classes: split(CONTROL) },
    { part: 'the track', selector: '[data-slot="slider-control"] > [data-slot="slider-track"]', slot: 'slider-track', attributes: state, classes: split(TRACK) },
    { part: 'ImageCompareBefore', selector: '[data-slot="image-compare-before"]', role: 'img', name: 'Before', slot: 'image-compare-before', classes: split(BEFORE) },
    { part: 'ImageCompareAfter', selector: '[data-slot="image-compare-after"]', role: 'img', name: 'After', slot: 'image-compare-after', classes: split(AFTER) },
    {
      part: 'ImageCompareHandle',
      selector: '[data-slot="slider-track"] > [data-slot="image-compare-handle"]',
      slot: 'image-compare-handle',
      attributes: { 'aria-label': null, role: null },
      classes: split(HANDLE),
    },
    { part: 'the thumb', selector: '[data-slot="image-compare-handle"] > [data-slot="slider-thumb"]', slot: 'slider-thumb', attributes: state, classes: split(THUMB) },
    { part: 'the icon', selector: '[data-slot="slider-thumb"] > svg', attributes: { 'aria-hidden': 'true' }, classes: split(ICON) },
    {
      part: 'the range input',
      selector: '[data-slot="slider-thumb"] > input[type="range"]',
      role: 'slider',
      name: 'Repair',
      attributes: {
        'aria-orientation': orientation,
        'aria-valuetext': String(at),
        min: String(min),
        max: String(max),
        disabled: flag(disabled),
        'aria-readonly': readOnly ? 'true' : null,
      },
    },
  ];
};

const classAxes = {
  root: [undefined, 'rounded-none bg-card'],
  before: [undefined, 'object-contain'],
  after: [undefined, 'object-contain'],
  handle: [undefined, 'before:bg-primary'],
} as const;
type ClassInputs = Combination<typeof classAxes>;
const styled = (name: string, slot: string, base: string, user: string | undefined, gone: string): PartContract => ({
  part: name,
  selector: `[data-slot="${slot}"]`,
  classes: split(override(base, user)),
  absent: user ? [gone] : [],
});
const classParts = ({ root, before, after, handle }: ClassInputs): PartContract[] => [
  styled('ImageCompare', 'slider', ROOT, root, 'rounded-xl'),
  styled('ImageCompareBefore', 'image-compare-before', BEFORE, before, 'object-cover'),
  styled('ImageCompareAfter', 'image-compare-after', AFTER, after, 'object-cover'),
  styled('ImageCompareHandle', 'image-compare-handle', HANDLE, handle, 'before:bg-white'),
];

const formAxes = {
  defaultValue: [undefined, 30],
  name: [undefined, 'place'],
  form: [undefined, 'settings'],
  step: [undefined, 5],
  thumbAlignment: [undefined, 'center', 'edge'],
} as const;
type FormInputs = Combination<typeof formAxes>;
const formParts = ({ defaultValue, name, form, step }: FormInputs): PartContract[] => [
  { part: 'the range input', selector: 'input[type="range"]', role: 'slider', name: 'Repair', attributes: { step: String(step ?? 1) } },
  {
    part: 'the hidden form input',
    selector: 'input[data-slot="slider-input"]',
    attributes: { type: 'hidden', name: name ?? null, form: form ?? null, value: String(defaultValue ?? 0) },
  },
];

const nameAxes = {
  label: [undefined, 'Kitchen'],
  labelledby: [undefined, 'title'],
  describedby: [undefined, 'hint'],
} as const;
type NameInputs = Combination<typeof nameAxes>;
const nameTemplate = ({ label, labelledby, describedby }: NameInputs) =>
  `<p id="title">Bathroom</p><p id="hint">Drag to compare</p>
  <div t0ImageCompare><div t0ImageCompareHandle ${attrs({ 'aria-label': label, 'aria-labelledby': labelledby, 'aria-describedby': describedby })}></div></div>`;
const nameParts = ({ label, labelledby, describedby }: NameInputs): PartContract[] => [
  { part: 'ImageCompareHandle', selector: '[data-slot="image-compare-handle"]', attributes: { 'aria-label': null, 'aria-labelledby': null, 'aria-describedby': null } },
  {
    part: 'the range input',
    selector: 'input[type="range"]',
    role: 'slider',
    ...(labelledby ? { name: 'Bathroom' } : label ? { name: label } : {}),
    attributes: { 'aria-label': label ?? null, 'aria-labelledby': labelledby ?? null, 'aria-describedby': describedby ?? null },
  },
];

const check = (parts_: readonly unknown[] = imports) =>
  checkVariants({ component: 'image-compare', axes, imports: parts_, template: (inputs: Inputs) => frame(inputs), parts, prepare: markPlace });
const checkNames = (parts_: readonly unknown[] = imports) =>
  checkVariants({ component: 'image-compare', axes: nameAxes, imports: parts_, template: nameTemplate, parts: nameParts });

describe('ImageCompare rules: K3', { timeout: RULE_TIMEOUT_MS }, () => {
  it('K3: holds its contract for every combination of orientation, value, bounds and state', async ({ task }) => {
    holds(task, await check());
  });

  it('K3: each part takes a user class over its own', async ({ task }) => {
    holds(task, await checkVariants({ component: 'image-compare', axes: classAxes, imports, template: (inputs: ClassInputs) => frame({}, inputs), parts: classParts }));
  });

  it('K3: the inputs take every combination of first value, name, form, step and alignment', async ({ task }) => {
    holds(task, await checkVariants({ component: 'image-compare', axes: formAxes, imports, template: (inputs: FormInputs) => frame(inputs), parts: formParts }));
  });

  it('K3: the slider takes the name and the description of the handle', async ({ task }) => {
    holds(task, await checkNames());
  });

  it('catches a broken place: an ImageCompare that does not write where the split is', async ({ task }) => {
    const Broken = forkPart(ImageCompare, withHost('[style.--image-compare-position.%]', undefined));
    catches(task, await check(swap(imports, ImageCompare, Broken)), /ImageCompare \[.*data-place is "", expected "0%"/);
  });

  it('catches a broken orientation input: an ImageCompare that does not forward `orientation`', async ({ task }) => {
    const Broken = forkPart(ImageCompare, withoutInput(SliderPrimitive, 'orientation'));
    catches(task, await check(swap(imports, ImageCompare, Broken)), /orientation=vertical, .*data-orientation is "horizontal", expected "vertical"/);
  });

  it('catches a broken class binding: an ImageCompareBefore that does not bind its classes', async ({ task }) => {
    const Broken = forkPart(ImageCompareBefore, withHost('[class]', undefined));
    catches(task, await check(swap(imports, ImageCompareBefore, Broken)), /ImageCompareBefore \[.*lacks the class pointer-events-none/);
  });

  it('catches a broken name: an ImageCompareHandle that does not give its `aria-label` to the slider', async ({ task }) => {
    const Broken = forkPart(
      ImageCompareHandle,
      withTemplate((source) => source.replace('[aria-label]="ariaLabel()"', '')),
    );
    catches(task, await checkNames(swap(imports, ImageCompareHandle, Broken)), /the range input \[label=Kitchen, .*its accessible name is not Kitchen/);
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
  name: 'the split, the range input and the form input agree on the value',
  check: ({ body }) => {
    for (const root of body.querySelectorAll<HTMLElement>(ROOT_SELECTOR)) {
      const input = root.querySelector<HTMLInputElement>('input[type="range"]')!;
      const name = input.getAttribute('aria-label');
      const place = root.style.getPropertyValue('--image-compare-position');
      if (place !== `${(Number(input.value) / MAX) * 100}%`) return `${name} is ${input.value} of ${MAX} and its split is at ${place}`;
      // ui-sdk works out the same place for its thumb.
      const thumb = input.parentElement!.style.getPropertyValue('--slider-thumb-position');
      if (place !== thumb) return `${name} splits at ${place} and ui-sdk puts the thumb at ${thumb}`;
      const hidden = root.nextElementSibling;
      if (!(hidden instanceof HTMLInputElement) || hidden.value !== input.value) return `${name} shows ${input.value} and the form input does not hold it`;
    }
    return undefined;
  },
};

const compare = (name: string, more = '') =>
  `<div t0ImageCompare [defaultValue]="2" [max]="${MAX}" [largeStep]="${LARGE}" ${more}>
    <img t0ImageCompareBefore src="/placeholder.svg" alt="${name} before" />
    <img t0ImageCompareAfter src="/placeholder.svg" alt="${name} after" />
    <div t0ImageCompareHandle aria-label="${name}"></div>
  </div>`;
const fixture = `<form>${compare('Open', 'name="place"')}${compare('Fixed', 'readOnly')}${compare('Locked', 'disabled')}<button type="reset">Reset</button></form>`;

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
    if (step === 'click the Open thumb') return { ...state, focus: 'Open' };
    if (step === 'click the Fixed thumb') return { ...state, focus: 'Fixed' };
    // A press on a disabled thumb lands on the page.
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
  component: 'image-compare',
  mount: () => mount(fixture, parts_),
  // Focus starts on the first thumb, as it would for someone who tabbed to it.
  start: [press('Tab')],
  steps: [
    press('Tab'),
    press('Shift+Tab'),
    ...KEYS.map(press),
    shift('ArrowRight'),
    shift('ArrowLeft'),
    ...NAMES.map((name) => click(`the ${name} thumb`, range(name))),
    click('Reset', (body) => body.querySelector('button[type="reset"]')),
  ],
  model,
  invariants: [...COMMON, everyPartAgrees],
});

describe('ImageCompare rules: K4', { timeout: RULE_TIMEOUT_MS }, () => {
  it('K4: every reachable state of three frames in a form agrees with the model and keeps the invariants', async ({ task }) => {
    holds(task, await explore(states()));
  });

  it('catches a broken read-only frame: an ImageCompare that does not forward `readOnly`', async ({ task }) => {
    const Broken = forkPart(ImageCompare, withoutInput(SliderPrimitive, 'readOnly'));
    catches(task, await explore(states(swap(imports, ImageCompare, Broken))), /reference model: the model expects \{[^}]*"fixed":2[^}]*\}, the page shows \{[^}]*"fixed":[^2]/);
  });

  it('catches a broken maximum: an ImageCompare that does not forward `max`', async ({ task }) => {
    const Broken = forkPart(ImageCompare, withoutInput(SliderPrimitive, 'max'));
    catches(task, await explore(states(swap(imports, ImageCompare, Broken))), /its split is at 2%/);
  });
});
