// K3 and K4 for segmented-control.
//
// K3 property: for every combination of default value, disabled, read-only and required on the
// control, of size, orientation and user class on it, of checked state, disabled and user class on
// an item, of `followHover` and user class on the indicator, and of a valid and an invalid field
// around the control, each part renders with its role, name, data-slot, the state attributes of
// that combination and every class of the nova style, and the indicator is shown exactly while an
// item is checked. Harm: an item that reads as checked and draws as unchecked, a disabled or
// read-only control that still takes a press, or an indicator drawn behind nothing.
//
// K4 property: from the first render, every state the steps below can reach agrees with the
// reference model, and the invariants hold in each. Harm: an arrow key that does not move the
// choice, a control with two tab stops, a read-only or disabled item that changes, or an indicator
// that disagrees with `aria-checked`.
// K4 scope: an uncontrolled control with nothing checked and one disabled item beside a read-only
// one, and a control bound with `[(value)]`, each between two buttons, in jsdom, left to right. Not
// covered: `loop` set to false, a disabled control (K3 covers its first render), form submission
// and reset, Signal Forms and `followHover` (see segmented-control.spec.ts), right to left, where
// the indicator is on the page (verification/motion/segmented-control.test.ts measures it), and
// Tab pressed right after a click on the unchecked item of the read-only control, which is the
// ui-sdk finding that radio-group.verify.spec.ts pins and that this file pins at its end.
import {
  SegmentedControl as SegmentedControlPrimitive,
  SegmentedControlIndicator as SegmentedControlIndicatorPrimitive,
  SegmentedControlItem as SegmentedControlItemPrimitive,
} from '@ui-sdk/angular/segmented-control';
import { Field, FieldLabel } from '@/components/ui/field/field';
import { override } from '@/lib/utils';
import { click, explore, press, type Model, type Step } from '../../../testing/explore';
import { COMMON, type Invariant } from '../../../testing/invariants';
import { attrs, forkPart, mount, swap, withHost, withoutInput } from '../../../testing/mount';
import { catches, holds } from '../../../testing/rule';
import { checkVariants, type Combination, type PartContract } from '../../../testing/variants';
import { SegmentedControl, SegmentedControlIndicator, SegmentedControlItem } from './segmented-control';
import { scaled } from '../../../testing/timeouts';

// ---- K3 ----------------------------------------------------------------------------------

const ROOT_BASE =
  'rounded-lg p-[3px] group/segmented-control no-scrollbar relative isolate inline-flex w-fit max-w-full items-center justify-center-safe overflow-x-auto overscroll-x-contain bg-muted data-overflowing:data-[orientation=horizontal]:scroll-fade-x text-muted-foreground aria-invalid:ring-3 aria-invalid:ring-destructive/20 data-[orientation=vertical]:flex-col dark:aria-invalid:ring-destructive/40';
const ROOT_SIZE = { sm: 'data-[orientation=horizontal]:h-7', default: 'data-[orientation=horizontal]:h-8', lg: 'data-[orientation=horizontal]:h-9' } as const;
const ITEM_BASE =
  "gap-1.5 rounded-md border border-transparent py-0.5 font-medium [&_svg:not([class*='size-'])]:size-4 has-data-[icon=inline-end]:pe-1 has-data-[icon=inline-start]:ps-1 motion-effects relative inline-flex h-[calc(100%-1px)] flex-1 items-center justify-center whitespace-nowrap text-foreground/60 data-checked:not-data-disabled:not-data-readonly:[touch-action:pan-y_pinch-zoom] group-data-[orientation=vertical]/segmented-control:w-full group-data-[orientation=vertical]/segmented-control:data-checked:not-data-disabled:not-data-readonly:[touch-action:pan-x_pinch-zoom] group-data-[orientation=vertical]/segmented-control:justify-start hover:text-foreground focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50 focus-visible:outline-1 focus-visible:outline-ring data-checked:text-foreground data-disabled:pointer-events-none data-disabled:opacity-50 dark:text-muted-foreground dark:hover:text-foreground dark:data-checked:text-foreground [&_svg]:pointer-events-none [&_svg]:shrink-0";
const ITEM_SIZE = { sm: 'px-1.5 text-[0.8rem]', default: 'px-1.5 text-sm', lg: 'px-2.5 text-sm' } as const;
const INDICATOR =
  'bg-background dark:bg-input/30 rounded-md shadow-sm dark:border dark:border-input motion-indicator -z-10 has-[~[data-checked][data-disabled]]:opacity-50';
type Size = keyof typeof ROOT_SIZE;

const imports = [SegmentedControl, SegmentedControlIndicator, SegmentedControlItem];
const VALUES = ['list', 'grid'] as const;
type Value = (typeof VALUES)[number];
const NAMES: Readonly<Record<Value, string>> = { list: 'List', grid: 'Grid' };
const itemSelector = (value: string) => `[data-slot="segmented-control-item"][value="${value}"]`;
const flag = (on: boolean | undefined) => (on ? '' : null);
const aria = (on: boolean | undefined) => (on ? 'true' : null);

const checkedAttributes = (checked: boolean) => ({
  'aria-checked': String(checked),
  'data-checked': flag(checked),
  'data-unchecked': flag(!checked),
});
const indicatorContract = (shown: boolean, orientation = 'horizontal', userClass?: string): PartContract => ({
  part: 'SegmentedControlIndicator',
  selector: '[data-slot="segmented-control-indicator"]',
  role: 'presentation',
  slot: 'segmented-control-indicator',
  attributes: { 'data-visible': flag(shown), 'data-orientation': orientation, 'data-activation-direction': 'none' },
  classes: override(INDICATOR, userClass).split(' '),
  absent: userClass ? ['bg-background'] : [],
});

const stateAxes = {
  defaultValue: [undefined, ...VALUES],
  disabled: [false, true],
  readOnly: [false, true],
  required: [false, true],
} as const;
type StateInputs = Combination<typeof stateAxes>;
const stateTemplate = (inputs: StateInputs) =>
  `<div t0SegmentedControl aria-label="View" ${attrs(inputs)}>
    <span t0SegmentedControlIndicator></span>
    <button t0SegmentedControlItem value="list">List</button>
    <button t0SegmentedControlItem value="grid">Grid</button>
  </div>`;
const stateParts = ({ defaultValue, disabled, readOnly, required }: StateInputs): PartContract[] => [
  {
    part: 'SegmentedControl',
    selector: '[data-slot="segmented-control"]',
    role: 'radiogroup',
    name: 'View',
    slot: 'segmented-control',
    attributes: {
      'aria-disabled': aria(disabled),
      'data-disabled': flag(disabled),
      'aria-readonly': aria(readOnly),
      'data-readonly': flag(readOnly),
      'aria-required': aria(required),
      'data-required': flag(required),
      'aria-invalid': null,
    },
    classes: `${ROOT_BASE} ${ROOT_SIZE.default}`.split(' '),
  },
  indicatorContract(defaultValue !== undefined),
  ...VALUES.map(
    (value): PartContract => ({
      part: `SegmentedControlItem ${value}`,
      selector: itemSelector(value),
      role: 'radio',
      name: NAMES[value],
      slot: 'segmented-control-item',
      attributes: {
        ...checkedAttributes(defaultValue === value),
        type: 'button',
        // ui-sdk marks an item of a disabled control with aria-disabled and takes it out of the tab
        // order. Only an item disabled by its own input gets the native attribute.
        disabled: null,
        'aria-disabled': aria(disabled),
        'data-disabled': flag(disabled),
        'data-readonly': flag(readOnly),
        'data-required': flag(required),
      },
      classes: `${ITEM_BASE} ${ITEM_SIZE.default}`.split(' '),
    }),
  ),
];

const lookAxes = {
  size: [undefined, 'sm', 'default', 'lg'],
  orientation: [undefined, 'horizontal', 'vertical'],
  userClass: [undefined, 'h-12 w-full'],
} as const;
type LookInputs = Combination<typeof lookAxes>;
const lookTemplate = ({ size, orientation, userClass }: LookInputs) =>
  `<div t0SegmentedControl aria-label="View" defaultValue="list" ${attrs({ size, orientation, class: userClass })}>
    <span t0SegmentedControlIndicator></span>
    <button t0SegmentedControlItem value="list">List</button>
    <button t0SegmentedControlItem value="grid">Grid</button>
  </div>`;
const lookParts = ({ size, orientation, userClass }: LookInputs): PartContract[] => {
  const shown: Size = size ?? 'default';
  const runs = orientation ?? 'horizontal';
  return [
    {
      part: 'SegmentedControl',
      selector: '[data-slot="segmented-control"]',
      role: 'radiogroup',
      name: 'View',
      attributes: { 'data-size': shown, 'data-orientation': runs, 'aria-orientation': runs },
      classes: override(`${ROOT_BASE} ${ROOT_SIZE[shown]}`, userClass).split(' '),
      absent: userClass ? ['w-fit', ROOT_SIZE[shown]] : [],
    },
    indicatorContract(true, runs),
    {
      part: 'SegmentedControlItem list',
      selector: itemSelector('list'),
      role: 'radio',
      name: 'List',
      classes: `${ITEM_BASE} ${ITEM_SIZE[shown]}`.split(' '),
    },
  ];
};

const itemAxes = {
  checked: [false, true],
  disabled: [false, true],
  userClass: [undefined, 'px-6'],
  followHover: [false, true],
  indicatorClass: [undefined, 'bg-primary'],
} as const;
type ItemInputs = Combination<typeof itemAxes>;
const itemTemplate = ({ checked, disabled, userClass, followHover, indicatorClass }: ItemInputs) =>
  `<div t0SegmentedControl aria-label="View" ${attrs({ defaultValue: checked ? 'grid' : 'list' })}>
    <span t0SegmentedControlIndicator ${attrs({ followHover, class: indicatorClass })}></span>
    <button t0SegmentedControlItem value="list">List</button>
    <button t0SegmentedControlItem value="grid" ${attrs({ disabled, class: userClass })}>Grid</button>
  </div>`;
const itemParts = ({ checked, disabled, userClass, indicatorClass }: ItemInputs): PartContract[] => [
  {
    part: 'SegmentedControl',
    selector: '[data-slot="segmented-control"]',
    role: 'radiogroup',
    name: 'View',
    attributes: { 'aria-disabled': null, 'data-disabled': null },
  },
  indicatorContract(true, 'horizontal', indicatorClass),
  {
    part: 'SegmentedControlItem grid',
    selector: itemSelector('grid'),
    role: 'radio',
    name: 'Grid',
    slot: 'segmented-control-item',
    attributes: {
      ...checkedAttributes(checked),
      disabled: flag(disabled),
      'aria-disabled': aria(disabled),
      'data-disabled': flag(disabled),
    },
    classes: override(`${ITEM_BASE} ${ITEM_SIZE.default}`, userClass).split(' '),
    absent: userClass ? ['px-1.5'] : [],
  },
  {
    part: 'SegmentedControlItem list',
    selector: itemSelector('list'),
    role: 'radio',
    name: 'List',
    attributes: { ...checkedAttributes(!checked), disabled: null, 'aria-disabled': null, 'data-disabled': null },
  },
];

const fieldAxes = { invalid: [false, true] } as const;
type InField = Combination<typeof fieldAxes>;
const fieldImports = [...imports, Field, FieldLabel];
const fieldTemplate = ({ invalid }: InField) =>
  `<div t0Field ${attrs({ invalid })}><label t0FieldLabel>Layout</label>
    <div t0SegmentedControl><button t0SegmentedControlItem value="list">List</button></div>
  </div>`;
const fieldParts = ({ invalid }: InField): PartContract[] => [
  {
    part: 'SegmentedControl',
    selector: '[data-slot="segmented-control"]',
    role: 'radiogroup',
    name: 'Layout',
    attributes: { 'aria-invalid': aria(invalid) },
  },
];

const stateRule = { component: 'segmented-control', axes: stateAxes, template: stateTemplate, parts: stateParts };
const lookRule = { component: 'segmented-control', axes: lookAxes, template: lookTemplate, parts: lookParts };
const itemRule = { component: 'segmented-control', axes: itemAxes, template: itemTemplate, parts: itemParts };

describe('SegmentedControl rules: K3', () => {
  it('K3: the control, its items and its indicator hold their contract for every combination of state inputs', async ({ task }) => {
    holds(task, await checkVariants({ ...stateRule, imports }));
  });

  it('K3: the control gives its size and orientation to every part, and a user class wins', async ({ task }) => {
    holds(task, await checkVariants({ ...lookRule, imports }));
  });

  it('K3: an item and the indicator hold their contract for every combination of their own inputs', async ({ task }) => {
    holds(task, await checkVariants({ ...itemRule, imports }));
  });

  it('K3: the control is named by its field and reads as invalid inside an invalid one', async ({ task }) => {
    holds(
      task,
      await checkVariants({ component: 'segmented-control', axes: fieldAxes, imports: fieldImports, template: fieldTemplate, parts: fieldParts }),
    );
  });

  it('catches a broken read-only input: a SegmentedControl that does not forward `readOnly`', async ({ task }) => {
    const Broken = forkPart(SegmentedControl, withoutInput(SegmentedControlPrimitive, 'readOnly'));
    const result = await checkVariants({ ...stateRule, imports: swap(imports, SegmentedControl, Broken) });
    catches(task, result, /readOnly=true, .*aria-readonly is null, expected "true"/);
  });

  it('catches a broken orientation input: a SegmentedControl that does not forward `orientation`', async ({ task }) => {
    const Broken = forkPart(SegmentedControl, withoutInput(SegmentedControlPrimitive, 'orientation'));
    const result = await checkVariants({ ...lookRule, imports: swap(imports, SegmentedControl, Broken) });
    catches(task, result, /data-orientation is "horizontal", expected "vertical"/);
  });

  it('catches a broken disabled input: a SegmentedControlItem that does not forward `disabled`', async ({ task }) => {
    const Broken = forkPart(SegmentedControlItem, withoutInput(SegmentedControlItemPrimitive, 'disabled'));
    const result = await checkVariants({ ...itemRule, imports: swap(imports, SegmentedControlItem, Broken) });
    catches(task, result, /disabled=true, .*data-disabled is null, expected ""/);
  });

  it('catches a broken class binding: a SegmentedControlIndicator that does not bind its classes to the host', async ({ task }) => {
    const Broken = forkPart(SegmentedControlIndicator, withHost('[class]', undefined));
    const result = await checkVariants({ ...itemRule, imports: swap(imports, SegmentedControlIndicator, Broken) });
    catches(task, result, /SegmentedControlIndicator \[.*lacks the class motion-indicator/);
  });
});

// ---- K4 ----------------------------------------------------------------------------------

const fixture = `
  <button>Before</button>
  <div t0SegmentedControl aria-label="Range">
    <span t0SegmentedControlIndicator></span>
    <button t0SegmentedControlItem value="day">Day</button>
    <button t0SegmentedControlItem value="week">Week</button>
    <button t0SegmentedControlItem value="month" disabled>Month</button>
    <button t0SegmentedControlItem value="year">Year</button>
  </div>
  <div t0SegmentedControl aria-label="Channel" defaultValue="stable" readOnly>
    <span t0SegmentedControlIndicator></span>
    <button t0SegmentedControlItem value="beta">Beta</button>
    <button t0SegmentedControlItem value="stable">Stable</button>
  </div>
  <button>After</button>`;

const RANGE = ['Day', 'Week', 'Year'] as const;
const CHANNEL = ['Beta', 'Stable'] as const;
type Range = (typeof RANGE)[number];
type Channel = (typeof CHANNEL)[number];
const item = (name: string) => (body: HTMLElement) =>
  [...body.querySelectorAll('[data-slot="segmented-control-item"]')].find((element) => element.textContent?.trim() === name);

// True while focus is on an item that is not the tab stop of its control. Only a click on the
// unchecked item of the read-only control gets there: see the finding at the end of this file.
const focusIsOffTheTabStop = (body: HTMLElement) => {
  const active = body.ownerDocument.activeElement;
  return active?.getAttribute('role') === 'radio' && active.getAttribute('tabindex') !== '0';
};
const tabWhileOnTheTabStop = { ...press('Tab'), enabled: (body: HTMLElement) => !focusIsOffTheTabStop(body) };

const keys = [
  press('Shift+Tab'),
  press('Space'),
  press('Enter'),
  press('ArrowDown'),
  press('ArrowUp'),
  press('ArrowRight'),
  press('ArrowLeft'),
];
const pointer = [click('Day', item('Day')), click('Year', item('Year')), click('Month', item('Month')), click('Beta', item('Beta'))];
const steps = [tabWhileOnTheTabStop, ...keys, ...pointer];

// The reference model, from the WAI-ARIA radio group pattern and ui-sdk's segmented control page. A
// control is one tab stop: its checked item, or its first enabled item when nothing is checked. An
// arrow key moves focus to the next or previous enabled item, wraps at the ends and checks the item
// it lands on. Space checks the focused item and Enter never does. A press on an item checks and
// focuses it. A disabled item takes neither focus nor a press, and a press on it leaves focus on
// the page. In a read-only control the arrow keys and a press move focus and check nothing. `page`
// is focus outside every control.
type Focus = 'page' | 'Before' | Range | Channel | 'After';
interface State {
  readonly range: Range | null;
  readonly channel: Channel | null;
  readonly focus: Focus;
}
const isRange = (focus: Focus): focus is Range => (RANGE as readonly string[]).includes(focus);
const isChannel = (focus: Focus): focus is Channel => (CHANNEL as readonly string[]).includes(focus);
const tab = (state: State, by: 1 | -1): Focus => {
  const stops: Focus[] = ['Before', state.range ?? RANGE[0], state.channel ?? CHANNEL[0], 'After'];
  if (state.focus === 'page') return by === 1 ? stops[0]! : stops.at(-1)!;
  // From any item of a control, Tab leaves the control: the control counts as its one stop.
  const at = isRange(state.focus) ? 1 : isChannel(state.focus) ? 2 : stops.indexOf(state.focus);
  return stops[at + by] ?? 'page';
};
const around = <T>(list: readonly T[], from: T, by: 1 | -1): T => list[(list.indexOf(from) + by + list.length) % list.length]!;
const arrow = (state: State, by: 1 | -1): State => {
  if (isRange(state.focus)) {
    const to = around(RANGE, state.focus, by);
    return { ...state, range: to, focus: to };
  }
  if (isChannel(state.focus)) return { ...state, focus: around(CHANNEL, state.focus, by) };
  return state;
};
const checkedOf = <T extends string>(body: HTMLElement, names: readonly T[]) =>
  names.find((name) => item(name)(body)?.getAttribute('aria-checked') === 'true') ?? null;
const focusOf = (body: HTMLElement): string => {
  const active = body.ownerDocument.activeElement;
  return !active || active === body ? 'page' : (active.textContent?.trim() ?? '');
};

const model: Model<State> = {
  initial: { range: null, channel: 'Stable', focus: 'Before' },
  next(state, step) {
    if (step === 'press Tab') return { ...state, focus: tab(state, 1) };
    if (step === 'press Shift+Tab') return { ...state, focus: tab(state, -1) };
    if (step === 'press ArrowDown' || step === 'press ArrowRight') return arrow(state, 1);
    if (step === 'press ArrowUp' || step === 'press ArrowLeft') return arrow(state, -1);
    if (step === 'press Space') return isRange(state.focus) ? { ...state, range: state.focus } : state;
    if (step === 'press Enter') return state;
    if (step === 'click Month') return { ...state, focus: 'page' };
    if (step === 'click Beta') return { ...state, focus: 'Beta' };
    const name = step.replace(/^click /, '') as Range;
    return { ...state, range: name, focus: name };
  },
  view: (body) => ({ range: checkedOf(body, RANGE), channel: checkedOf(body, CHANNEL), focus: focusOf(body) as Focus }),
};

const indicatorMatchesChecked: Invariant = {
  name: 'a control checks one item at most, marks it with data-checked, and shows its indicator exactly then',
  check: ({ body }) => {
    for (const control of body.querySelectorAll('[role="radiogroup"]')) {
      const name = control.getAttribute('aria-label');
      const items = [...control.querySelectorAll('[role="radio"]')];
      const checked = items.filter((element) => element.getAttribute('aria-checked') === 'true');
      if (checked.length > 1) return `${name} has ${checked.length} checked items`;
      for (const element of items) {
        const states = ['data-checked', 'data-unchecked'].filter((state) => element.hasAttribute(state)).join();
        const expected = checked.includes(element) ? 'data-checked' : 'data-unchecked';
        if (states !== expected) return `${element.textContent?.trim()} has [${states}], expected [${expected}]`;
      }
      const shown = control.querySelector('[data-slot="segmented-control-indicator"]')?.hasAttribute('data-visible') ?? false;
      if (shown !== checked.length > 0) return `${name} has ${checked.length} checked items and its indicator is ${shown ? 'shown' : 'hidden'}`;
    }
    return undefined;
  },
};

const exploration = (parts: readonly unknown[], withSteps: readonly Step[] = steps) => ({
  component: 'segmented-control',
  mount: () => mount(fixture, parts),
  // Focus starts on the button before the controls, as it would for someone who tabbed in.
  start: [press('Tab')],
  steps: withSteps,
  model,
  invariants: [...COMMON, indicatorMatchesChecked],
});

// A control the app owns: the arrow keys move the value the app holds, and the control follows it.
const UNIT = ['Metric', 'Imperial', 'Nautical'] as const;
type Unit = (typeof UNIT)[number];
interface UnitState {
  readonly unit: Unit | null;
  readonly held: Unit;
  readonly focus: string;
}
const boundFixture = `
  <button>Before</button>
  <div t0SegmentedControl aria-label="Unit" [(value)]="unit">
    <span t0SegmentedControlIndicator></span>
    <button t0SegmentedControlItem value="Metric">Metric</button>
    <button t0SegmentedControlItem value="Imperial">Imperial</button>
    <button t0SegmentedControlItem value="Nautical">Nautical</button>
  </div>
  <output>{{ unit }}</output>`;
const isUnit = (focus: string): focus is Unit => (UNIT as readonly string[]).includes(focus);
const moveUnit = (state: UnitState, by: 1 | -1): UnitState => {
  if (!isUnit(state.focus)) return state;
  const to = around(UNIT, state.focus, by);
  return { unit: to, held: to, focus: to };
};
const boundModel: Model<UnitState> = {
  initial: { unit: 'Imperial', held: 'Imperial', focus: 'Before' },
  next(state, step) {
    if (step === 'press ArrowRight') return moveUnit(state, 1);
    if (step === 'press ArrowLeft') return moveUnit(state, -1);
    if (step === 'press Tab') return { ...state, focus: state.focus === 'Before' ? state.held : state.focus === 'page' ? 'Before' : 'page' };
    return { unit: 'Metric', held: 'Metric', focus: 'Metric' };
  },
  view: (body) => ({
    unit: checkedOf(body, UNIT),
    held: body.querySelector('output')!.textContent!.trim() as Unit,
    focus: focusOf(body),
  }),
};
const boundExploration = (parts: readonly unknown[]) => ({
  component: 'segmented-control',
  mount: () => mount(boundFixture, parts, { unit: 'Imperial' }),
  start: [press('Tab')],
  steps: [press('Tab'), press('ArrowRight'), press('ArrowLeft'), click('Metric', item('Metric'))],
  model: boundModel,
  invariants: [...COMMON, indicatorMatchesChecked],
});

// Each exploration mounts the fixture a few hundred times, which is more than the default 5 seconds
// allow while other workers load the machine.
describe('SegmentedControl rules: K4', { timeout: scaled(60_000) }, () => {
  it('K4: every reachable state agrees with the model and keeps the focus and ARIA invariants', async ({ task }) => {
    holds(task, await explore(exploration(imports)));
  });

  it('K4: the arrow keys move the value an app binds, and the control follows it', async ({ task }) => {
    holds(task, await explore(boundExploration(imports)));
  });

  it('catches a broken value input: a SegmentedControl that does not forward `value`', async ({ task }) => {
    const Broken = forkPart(SegmentedControl, withoutInput(SegmentedControlPrimitive, 'value'));
    const result = await explore(boundExploration(swap(imports, SegmentedControl, Broken)));
    catches(task, result, /reference model: the model expects \{"unit":"Imperial".*the page shows \{"unit":null/);
  });

  it('catches a broken read-only input: a SegmentedControl that does not forward `readOnly`', async ({ task }) => {
    const Broken = forkPart(SegmentedControl, withoutInput(SegmentedControlPrimitive, 'readOnly'));
    const result = await explore(exploration(swap(imports, SegmentedControl, Broken)));
    catches(task, result, /reference model: the model expects \{[^}]*"channel":"Stable"/);
  });

  it('catches a broken indicator: a SegmentedControlIndicator that does not host the ui-sdk one', async ({ task }) => {
    const Broken = forkPart(SegmentedControlIndicator, (config) => ({
      ...config,
      hostDirectives: [],
      providers: [{ provide: SegmentedControlIndicatorPrimitive, useValue: {} }],
    }));
    const result = await explore(exploration(swap(imports, SegmentedControlIndicator, Broken)));
    catches(task, result, /shows its indicator exactly then/);
  });

  // The finding about @ui-sdk/angular 0.1.0-beta.25 that radio-group.verify.spec.ts describes: a
  // click on the unchecked item of a read-only control moves focus to it and leaves tabindex="0" on
  // the checked one, so leaving the control takes two presses of Tab. When this test fails, ui-sdk
  // has changed: put `press('Tab')` in `steps` in place of `tabWhileOnTheTabStop`, and delete it.
  it('still takes two Tab presses to leave a read-only control after a click on its unchecked item', async () => {
    const result = await explore(exploration(imports, [press('Tab'), ...keys, ...pointer]));
    const stray = result.violations.filter((violation) => violation.trace.join(' -> ').includes('click Beta -> press Tab'));
    expect(stray.length).toBeGreaterThan(0);
    expect(stray[0]?.message).toMatch(/the model expects \{[^}]*"focus":"After"\}, the page shows \{[^}]*"focus":"Stable"\}/);
    expect(result.violations.every((violation) => violation.trace.join(' -> ').includes('click Beta -> press Tab'))).toBe(true);
  });
});
