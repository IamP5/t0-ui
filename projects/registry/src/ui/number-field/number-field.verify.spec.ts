// K3 and K4 for number-field.
//
// K3 property: for every combination of value, disabled, read-only and required on the root, of the
// place of the two buttons, of a user class on each part, and of a valid and an invalid field around
// it, each part renders with its role, name, data-slot and state attributes, and a button is
// disabled exactly when a press on it could not change the value. Harm: a button at its bound that
// looks ready, a read-only field that still steps, or a control nobody can name.
//
// K4 property: from the first render, every state the steps below can reach agrees with the
// reference model, and the invariants hold in each. Harm: an arrow key that moves by the wrong step,
// a Page key that passes the bound, a button that takes a tab stop, or a bound the keys get past.
// K4 scope: an uncontrolled field from 0 to 60 in steps of 5, between two buttons, in jsdom. Not
// covered: typing, Alt and Shift with an arrow, formats, form submission and reset, Signal Forms
// (see number-field.spec.ts), and a held button, a drag on the scrub area and the look of a button at
// its bound (verification/motion/number-field.test.ts, in a browser).
import {
  NumberInput as NumberInputPrimitive,
  NumberInputIncrement as NumberInputIncrementPrimitive,
  NumberInputScrubArea as NumberInputScrubAreaPrimitive,
} from '@ui-sdk/angular/number-input';
import { Field, FieldLabel } from '@/components/ui/field/field';
import { click, explore, press, type Model } from '../../../testing/explore';
import { COMMON, type Invariant } from '../../../testing/invariants';
import { attrs, forkPart, mount, swap, withHost, withoutInput } from '../../../testing/mount';
import { catches, holds } from '../../../testing/rule';
import { scaled } from '../../../testing/timeouts';
import { checkVariants, type Combination, type PartContract } from '../../../testing/variants';
import {
  NumberInput,
  NumberInputControl,
  NumberInputDecrement,
  NumberInputGroup,
  NumberInputIncrement,
  NumberInputScrubArea,
  NumberInputScrubAreaCursor,
} from './number-field';

const imports = [
  NumberInput,
  NumberInputControl,
  NumberInputDecrement,
  NumberInputGroup,
  NumberInputIncrement,
  NumberInputScrubArea,
  NumberInputScrubAreaCursor,
];

// ---- K3 ----------------------------------------------------------------------------------

const ROOT = 'flex w-full min-w-0 flex-col gap-2 [[data-slot=field]>&]:gap-[inherit]'.split(' ');
const GROUP =
  'group/input-group relative flex h-8 w-full min-w-0 items-center rounded-lg border border-input data-disabled:bg-input/50 data-disabled:opacity-50 dark:bg-input/30 dark:data-disabled:bg-input/80'.split(' ');
const CONTROL =
  'h-8 min-w-0 flex-1 border-0 bg-transparent px-2.5 tabular-nums shadow-none ring-0 [[data-slot=number-input-decrement]~&]:text-center'.split(' ');
const STEP = 'motion-press size-6 shrink-0 p-0 first:ms-1 last:me-1 hover:bg-muted data-disabled:pointer-events-none data-disabled:opacity-50'.split(' ');
const SCRUB =
  'inline-flex w-fit cursor-ew-resize items-center self-start data-disabled:cursor-not-allowed data-readonly:cursor-default'.split(' ');
const flag = (on: boolean) => (on ? '' : null);

const stateAxes = {
  defaultValue: [undefined, 0, 5, 9],
  disabled: [false, true],
  readOnly: [false, true],
  required: [false, true],
} as const;
type StateInputs = Combination<typeof stateAxes>;
const stateTemplate = (inputs: StateInputs) =>
  `<div t0NumberInput [min]="0" [max]="9" ${attrs(inputs)}>
    <span t0NumberInputScrubArea>Drag<span t0NumberInputScrubAreaCursor></span></span>
    <div t0NumberInputGroup>
      <button t0NumberInputDecrement></button>
      <input t0NumberInputControl aria-label="Guests" />
      <button t0NumberInputIncrement></button>
    </div>
  </div>`;
const stateParts = ({ defaultValue, disabled, readOnly, required }: StateInputs): PartContract[] => {
  const states = { 'data-disabled': flag(disabled), 'data-readonly': flag(readOnly), 'data-required': flag(required) };
  // The native attribute is for a button that is out of use. In a read-only field it has only the ARIA one.
  const step = (part: string, slot: string, name: string, atBound: boolean): PartContract => {
    const off = disabled || readOnly || atBound;
    return {
      part,
      selector: `[data-slot="${slot}"]`,
      role: 'button',
      name,
      slot,
      attributes: {
        type: 'button',
        tabindex: '-1',
        'aria-disabled': off ? 'true' : null,
        'data-disabled': flag(off),
        'data-at-bound': flag(atBound),
      },
      classes: STEP,
    };
  };
  return [
    { part: 'NumberInput', selector: '[data-slot="number-input"]', slot: 'number-input', attributes: states, classes: ROOT },
    { part: 'NumberInputGroup', selector: '[data-slot="number-input-group"]', role: 'group', attributes: states, classes: GROUP },
    {
      part: 'NumberInputControl',
      selector: '[data-slot="number-input-control"]',
      role: 'textbox',
      name: 'Guests',
      attributes: {
        type: 'text',
        inputmode: 'numeric',
        value: defaultValue === undefined ? '' : String(defaultValue),
        disabled: flag(disabled),
        readonly: flag(readOnly),
        required: flag(required),
        'aria-invalid': null,
      },
      classes: CONTROL,
    },
    step('NumberInputDecrement', 'number-input-decrement', 'Decrease', defaultValue === 0),
    step('NumberInputIncrement', 'number-input-increment', 'Increase', defaultValue === 9),
    {
      part: 'NumberInputScrubArea',
      selector: '[data-slot="number-input-scrub-area"]',
      attributes: { ...states, 'data-orientation': 'horizontal', tabindex: null },
      classes: SCRUB,
    },
    {
      part: 'NumberInputScrubAreaCursor',
      selector: '[data-slot="number-input-scrub-area-cursor"]',
      attributes: { hidden: '' },
      classes: ['pointer-events-none', 'z-50', '-m-2', 'text-foreground'],
    },
  ];
};

const lookAxes = {
  orientation: [undefined, 'horizontal', 'vertical'],
  groupClass: [undefined, 'h-12 rounded-full'],
  controlClass: [undefined, 'px-6'],
  stepClass: [undefined, 'size-8'],
} as const;
type LookInputs = Combination<typeof lookAxes>;
const lookTemplate = ({ orientation, groupClass, controlClass, stepClass }: LookInputs) =>
  `<div t0NumberInput>
    <span t0NumberInputScrubArea ${attrs({ orientation })}>Drag</span>
    <div t0NumberInputGroup ${attrs({ class: groupClass })}>
      <input t0NumberInputControl aria-label="Guests" ${attrs({ class: controlClass })} />
      <button t0NumberInputDecrement ${attrs({ class: stepClass })}></button>
      <button t0NumberInputIncrement ${attrs({ class: stepClass })}></button>
    </div>
  </div>`;
const lookParts = ({ orientation, groupClass, controlClass, stepClass }: LookInputs): PartContract[] => [
  {
    part: 'NumberInputScrubArea',
    selector: '[data-slot="number-input-scrub-area"]',
    attributes: { 'data-orientation': orientation ?? 'horizontal' },
  },
  {
    part: 'NumberInputGroup',
    selector: '[data-slot="number-input-group"]',
    classes: (groupClass ?? 'h-8 rounded-lg').split(' '),
    absent: groupClass ? ['h-8', 'rounded-lg'] : [],
  },
  {
    part: 'NumberInputControl',
    selector: '[data-slot="number-input-control"]',
    classes: [controlClass ?? 'px-2.5'],
    absent: controlClass ? ['px-2.5'] : [],
  },
  ...['decrement', 'increment'].map(
    (part): PartContract => ({
      part: `NumberInput ${part}`,
      selector: `[data-slot="number-input-${part}"]`,
      classes: [stepClass ?? 'size-6'],
      absent: stepClass ? ['size-6'] : [],
    }),
  ),
];

const fieldAxes = { invalid: [false, true] } as const;
const fieldRule = {
  component: 'number-field',
  axes: fieldAxes,
  imports: [...imports, Field, FieldLabel],
  template: ({ invalid }: Combination<typeof fieldAxes>) =>
    `<div t0Field ${attrs({ invalid })}><div t0NumberInput>
      <span t0NumberInputScrubArea><label t0FieldLabel>Guests</label></span>
      <div t0NumberInputGroup><input t0NumberInputControl /></div>
    </div></div>`,
  parts: ({ invalid }: Combination<typeof fieldAxes>): PartContract[] => [
    {
      part: 'NumberInputControl',
      selector: '[data-slot="number-input-control"]',
      role: 'textbox',
      name: 'Guests',
      attributes: { 'aria-invalid': invalid ? 'true' : null },
    },
  ],
};

const stateRule = { component: 'number-field', axes: stateAxes, template: stateTemplate, parts: stateParts };
const lookRule = { component: 'number-field', axes: lookAxes, template: lookTemplate, parts: lookParts };

describe('NumberInput rules: K3', () => {
  it('K3: every part holds its contract for every combination of value and state inputs', async ({ task }) => {
    holds(task, await checkVariants({ ...stateRule, imports }));
  });

  it('K3: a scrub area has its orientation, and a user class wins on each part', async ({ task }) => {
    holds(task, await checkVariants({ ...lookRule, imports }));
  });

  it('K3: the control is named by its field and reads as invalid inside an invalid one', async ({ task }) => {
    holds(task, await checkVariants(fieldRule));
  });

  it('catches a broken read-only input: a NumberInput that does not forward `readOnly`', async ({ task }) => {
    const Broken = forkPart(NumberInput, withoutInput(NumberInputPrimitive, 'readOnly'));
    const result = await checkVariants({ ...stateRule, imports: swap(imports, NumberInput, Broken) });
    catches(task, result, /readOnly=true, .*data-readonly is null, expected ""/);
  });

  it('catches a broken orientation input: a NumberInputScrubArea that does not forward `orientation`', async ({ task }) => {
    const Broken = forkPart(NumberInputScrubArea, withoutInput(NumberInputScrubAreaPrimitive, 'orientation'));
    const result = await checkVariants({ ...lookRule, imports: swap(imports, NumberInputScrubArea, Broken) });
    catches(task, result, /data-orientation is "horizontal", expected "vertical"/);
  });

  it('catches a broken name: a NumberInputDecrement with no `aria-label`', async ({ task }) => {
    const Broken = forkPart(NumberInputDecrement, withHost('aria-label', undefined));
    const result = await checkVariants({ ...stateRule, imports: swap(imports, NumberInputDecrement, Broken) });
    catches(task, result, /NumberInputDecrement .*Decrease/);
  });

  it('catches a broken class binding: a NumberInputGroup that does not bind its classes to the host', async ({ task }) => {
    const Broken = forkPart(NumberInputGroup, withHost('[class]', undefined));
    const result = await checkVariants({ ...stateRule, imports: swap(imports, NumberInputGroup, Broken) });
    catches(task, result, /NumberInputGroup \[.*lacks the class group\/input-group/);
  });
});

// ---- K4 ----------------------------------------------------------------------------------

const MIN = 0;
const MAX = 60;
const STEP_BY = 5;
const fixture = `
  <button>Before</button>
  <div t0NumberInput [defaultValue]="10" [min]="${MIN}" [max]="${MAX}" [step]="${STEP_BY}">
    <div t0NumberInputGroup>
      <button t0NumberInputDecrement></button>
      <input t0NumberInputControl aria-label="Delay" />
      <button t0NumberInputIncrement></button>
    </div>
  </div>
  <button>After</button>`;

const part = (name: string) => (body: HTMLElement) => body.querySelector(`[data-slot="number-input-${name}"]`);

// The reference model, from the WAI-ARIA spinbutton pattern and ui-sdk's number input page. The
// control is the one tab stop. While it has focus an arrow key moves one step, a Page key ten steps,
// and Home and End go to the bounds. Nothing passes a bound. A press on a button moves one step and
// gives the control focus. A button at its bound takes no press, and focus leaves for the page.
type Focus = 'page' | 'Before' | 'Delay' | 'After';
interface State {
  readonly value: number;
  readonly focus: Focus;
}
const BY: Readonly<Record<string, number>> = {
  ArrowUp: STEP_BY,
  ArrowDown: -STEP_BY,
  PageUp: 10 * STEP_BY,
  PageDown: -10 * STEP_BY,
  Home: -Infinity,
  End: Infinity,
};
const ORDER: readonly Focus[] = ['page', 'Before', 'Delay', 'After'];
const tab = (focus: Focus, by: 1 | -1): Focus => ORDER[(ORDER.indexOf(focus) + by + ORDER.length) % ORDER.length]!;
const inRange = (value: number) => Math.min(MAX, Math.max(MIN, value));

const model: Model<State> = {
  initial: { value: 10, focus: 'Before' },
  next(state, step) {
    if (step === 'press Tab') return { ...state, focus: tab(state.focus, 1) };
    if (step === 'press Shift+Tab') return { ...state, focus: tab(state.focus, -1) };
    if (step.startsWith('click ')) {
      const to = inRange(state.value + (step === 'click Increase' ? STEP_BY : -STEP_BY));
      return to === state.value ? { ...state, focus: 'page' } : { value: to, focus: 'Delay' };
    }
    const by = BY[step.replace('press ', '')];
    return by === undefined || state.focus !== 'Delay' ? state : { ...state, value: inRange(state.value + by) };
  },
  view: (body) => {
    const active = body.ownerDocument.activeElement;
    const focus = !active || active === body ? 'page' : (active.getAttribute('aria-label') ?? active.textContent!.trim());
    return { value: Number((part('control')(body) as HTMLInputElement).value), focus: focus as Focus };
  },
};

const buttonsMatchTheBounds: Invariant = {
  name: 'a button is disabled exactly while the value is at its bound',
  check: ({ body }) => {
    const value = Number((part('control')(body) as HTMLInputElement).value);
    for (const [name, bound] of [['decrement', MIN], ['increment', MAX]] as const) {
      const disabled = part(name)(body)!.hasAttribute('data-disabled');
      if (disabled !== (value === bound)) return `${name} is ${disabled ? 'disabled' : 'enabled'} at ${value}`;
    }
    return undefined;
  },
};

const exploration = (parts: readonly unknown[]) => ({
  component: 'number-field',
  mount: () => mount(fixture, parts),
  start: [press('Tab')],
  steps: [
    ...['Tab', 'Shift+Tab', 'Enter', ...Object.keys(BY)].map(press),
    click('Decrease', part('decrement')),
    click('Increase', part('increment')),
  ],
  model,
  invariants: [...COMMON, buttonsMatchTheBounds],
});

// Each exploration mounts the fixture a few hundred times.
describe('NumberInput rules: K4', { timeout: scaled(60_000) }, () => {
  it('K4: every reachable state agrees with the model: arrows step by one, Page keys by ten', async ({ task }) => {
    holds(task, await explore(exploration(imports)));
  });

  it('catches a broken step input: a NumberInput that does not forward `step`', async ({ task }) => {
    const Broken = forkPart(NumberInput, withoutInput(NumberInputPrimitive, 'step'));
    const result = await explore(exploration(swap(imports, NumberInput, Broken)));
    catches(task, result, /reference model: the model expects \{"value":15,.*the page shows \{"value":11/);
  });

  it('catches a broken max input: a NumberInput that does not forward `max`', async ({ task }) => {
    const Broken = forkPart(NumberInput, withoutInput(NumberInputPrimitive, 'max'));
    const result = await explore(exploration(swap(imports, NumberInput, Broken)));
    catches(task, result, /the model expects \{"value":60/);
  });

  it('catches a broken button: a NumberInputIncrement that does not host the ui-sdk one', async ({ task }) => {
    const Broken = forkPart(NumberInputIncrement, (config) => ({
      ...config,
      host: { ...config.host, 'data-slot': 'number-input-increment', type: 'button' },
      hostDirectives: [],
      providers: [{ provide: NumberInputIncrementPrimitive, useValue: {} }],
    }));
    const result = await explore(exploration(swap(imports, NumberInputIncrement, Broken)));
    catches(task, result, /reference model: the model expects/);
  });
});
