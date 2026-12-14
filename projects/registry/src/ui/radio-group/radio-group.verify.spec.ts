// K3 and K4 for radio-group.
//
// K3 property: for every combination of default value, disabled, read-only, required and user
// class on the group, of disabled and user class on a radio, and of checked state inside a valid
// and an invalid field, the RadioGroup and each Radio render with their role, name, data-slot, the
// state attributes of that combination, every class of shadcn's radio group, and a dot only in the
// checked radio. With a RadioGroupIndicator, for every value, a disabled group, labels around the
// radios or beside them, and a user class, the ring is hidden from assistive tech and shown exactly
// while a radio with a label around it is checked, and that label alone is marked
// `data-highlight-target`. Harm: a radio that reads as checked and draws as unchecked, a disabled or
// read-only group that still takes a press, a radio with no name, or a ring around a card that is
// not the chosen one.
//
// K4 property: from the first render, every state the steps below can reach agrees with the
// reference model `model`, and the invariants hold in each. Harm: an arrow key that does not move
// the choice, a group with two tab stops, a read-only or disabled radio that changes, or a dot
// or a ring that disagrees with `aria-checked`.
// K4 scope: one uncontrolled group with a ring, nothing checked and one disabled radio, and one read-only
// group, each radio in a `<label>`, between two buttons, in jsdom, left to right. Not covered: a
// controlled `value`, `loop` set to false, a disabled group (K3 covers its first render), form
// submission and reset (Enter is pressed outside a form), Signal Forms (see radio-group.spec.ts),
// right to left, the painted focus ring, where the
// ring is on the page (see verification/motion/radio-group.test.ts), and Tab pressed right after a click on the unchecked radio
// of the read-only group, which is the ui-sdk finding pinned at the end of this file.
import { Radio as RadioPrimitive, RadioGroup as RadioGroupPrimitive } from '@ui-sdk/angular/radio';
import { Field, FieldLabel } from '@/components/ui/field/field';
import { HighlightIndicator } from '@/lib/highlight';
import { cn, override } from '@/lib/utils';
import { click, explore, press, type Model, type Step } from '../../../testing/explore';
import { COMMON, isHidden, oneTabStop, type Invariant } from '../../../testing/invariants';
import { attrs, forkPart, mount, swap, withHost, withoutHostDirective, withoutInput, withTemplate } from '../../../testing/mount';
import { catches, holds } from '../../../testing/rule';
import { checkVariants, type Combination, type PartContract } from '../../../testing/variants';
import { Radio, RadioGroup, RadioGroupIndicator } from './radio-group';
import { scaled } from '../../../testing/timeouts';

// ---- K3 ----------------------------------------------------------------------------------

// shadcn's classes: the className of ui/radio-group.tsx, then the .cn-radio-group rule of style-nova.css.
// The `data-highlight` pair is t0-ui's, for a group with a RadioGroupIndicator.
const GROUP = 'w-full grid gap-2 data-highlight:relative data-highlight:isolate';
// The className of RadioGroupItem, then the .cn-radio-group-item rule. Its `disabled:` pair is
// left out: t0-ui writes it as `data-disabled:`, in T0_RADIO below.
const SHADCN_RADIO =
  'group/radio-group-item peer relative aspect-square shrink-0 border outline-none after:absolute after:-inset-x-3 after:-inset-y-2 ' +
  'border-input dark:bg-input/30 data-checked:bg-primary data-checked:text-primary-foreground dark:data-checked:bg-primary data-checked:border-primary aria-invalid:aria-checked:border-primary aria-invalid:border-destructive focus-visible:border-ring focus-visible:ring-ring/50 aria-invalid:ring-destructive/20 dark:aria-invalid:ring-destructive/40 dark:aria-invalid:border-destructive/50 flex size-4 rounded-full focus-visible:ring-3 aria-invalid:ring-3 group-has-[:focus-visible]/field-label:ring-0 group-has-[:focus-visible]/field-label:not-data-checked:border-input group-has-[:focus-visible]/field-label:data-checked:border-primary';
// Where t0-ui differs, as `classDifferences` in radio-group.meta.json records.
const T0_RADIO = 'data-disabled:cursor-not-allowed data-disabled:opacity-50';
// The .cn-radio-group-indicator rule, with the size and the motion t0-ui gives it, and the
// .cn-radio-group-indicator-icon rule.
const INDICATOR = 'flex items-center justify-center size-full motion-presence motion-fade motion-zoom [--motion-zoom-from:0]';
const SHADCN_DOT = 'bg-primary-foreground absolute top-1/2 start-1/2 size-2 -translate-x-1/2 rtl:translate-x-1/2 -translate-y-1/2 rounded-full';

const imports = [RadioGroup, Radio];
const VALUES = ['default', 'compact'] as const;
type Value = (typeof VALUES)[number];
const NAMES: Readonly<Record<Value, string>> = { default: 'Default', compact: 'Compact' };
const radioSelector = (value: string) => `[data-slot="radio"][value="${value}"]`;

/** The dot of one radio: its indicator is shown only while the radio is checked. */
const dotContract = (value: string, checked: boolean): PartContract[] => [
  {
    part: `Radio indicator of ${value}`,
    selector: `${radioSelector(value)} > [data-slot="radio-indicator"]:not([hidden])`,
    count: checked ? 1 : 0,
    slot: 'radio-indicator',
    attributes: { 'data-checked': '' },
    classes: INDICATOR.split(' '),
    absent: ['size-4'],
  },
  {
    part: `Radio dot of ${value}`,
    selector: `${radioSelector(value)} > [data-slot="radio-indicator"]:not([hidden]) > span`,
    count: checked ? 1 : 0,
    classes: SHADCN_DOT.split(' '),
  },
];
const checkedAttributes = (checked: boolean) => ({
  'aria-checked': String(checked),
  'data-checked': checked ? '' : null,
  'data-unchecked': checked ? null : '',
});

const groupAxes = {
  defaultValue: [undefined, ...VALUES],
  disabled: [false, true],
  readOnly: [false, true],
  required: [false, true],
  userClass: [undefined, 'gap-6'],
} as const;
type GroupInputs = Combination<typeof groupAxes>;

const groupTemplate = ({ defaultValue, disabled, readOnly, required, userClass }: GroupInputs) =>
  `<div t0RadioGroup aria-label="Density" ${attrs({ defaultValue, disabled, readOnly, required, class: userClass })}>
    <label><button t0Radio value="default"></button> Default</label>
    <label><button t0Radio value="compact"></button> Compact</label>
  </div>`;

const groupParts = ({ defaultValue, disabled, readOnly, required, userClass }: GroupInputs): PartContract[] => [
  {
    part: 'RadioGroup',
    selector: '[data-slot="radio-group"]',
    role: 'radiogroup',
    name: 'Density',
    slot: 'radio-group',
    attributes: {
      'aria-disabled': disabled ? 'true' : null,
      'data-disabled': disabled ? '' : null,
      'aria-readonly': readOnly ? 'true' : null,
      'data-readonly': readOnly ? '' : null,
      'aria-required': required ? 'true' : null,
      'data-required': required ? '' : null,
      'aria-invalid': null,
    },
    classes: override(GROUP, userClass).split(' '),
    absent: userClass ? ['gap-2'] : [],
  },
  ...VALUES.flatMap((value): PartContract[] => [
    {
      part: `Radio ${value}`,
      selector: radioSelector(value),
      role: 'radio',
      name: NAMES[value],
      slot: 'radio',
      attributes: {
        ...checkedAttributes(defaultValue === value),
        type: 'button',
        // ui-sdk marks a radio of a disabled group with aria-disabled and takes it out of the tab
        // order. Only a radio disabled by its own input gets the native attribute.
        disabled: null,
        'aria-disabled': disabled ? 'true' : null,
        'data-disabled': disabled ? '' : null,
        'data-readonly': readOnly ? '' : null,
        'data-required': required ? '' : null,
        'aria-invalid': null,
      },
      classes: cn(SHADCN_RADIO, T0_RADIO).split(' '),
    },
    ...dotContract(value, defaultValue === value),
  ]),
];

const radioAxes = {
  checked: [false, true],
  disabled: [false, true],
  userClass: [undefined, 'size-6'],
} as const;
type RadioInputs = Combination<typeof radioAxes>;

const radioTemplate = ({ checked, disabled, userClass }: RadioInputs) =>
  `<div t0RadioGroup aria-label="Density" ${attrs({ defaultValue: checked ? 'compact' : 'default' })}>
    <label><button t0Radio value="default"></button> Default</label>
    <label><button t0Radio value="compact" ${attrs({ disabled, class: userClass })}></button> Compact</label>
  </div>`;

const radioParts = ({ checked, disabled, userClass }: RadioInputs): PartContract[] => [
  {
    part: 'RadioGroup',
    selector: '[data-slot="radio-group"]',
    role: 'radiogroup',
    name: 'Density',
    attributes: { 'aria-disabled': null, 'data-disabled': null },
  },
  {
    part: 'Radio compact',
    selector: radioSelector('compact'),
    role: 'radio',
    name: 'Compact',
    slot: 'radio',
    attributes: {
      ...checkedAttributes(checked),
      disabled: disabled ? '' : null,
      'aria-disabled': disabled ? 'true' : null,
      'data-disabled': disabled ? '' : null,
    },
    classes: override(cn(SHADCN_RADIO, T0_RADIO), userClass).split(' '),
    absent: userClass ? ['size-4'] : [],
  },
  ...dotContract('compact', checked),
  {
    part: 'Radio default',
    selector: radioSelector('default'),
    role: 'radio',
    name: 'Default',
    attributes: { ...checkedAttributes(!checked), disabled: null, 'aria-disabled': null, 'data-disabled': null },
  },
  ...dotContract('default', !checked),
];

const fieldAxes = { checked: [false, true], invalid: [false, true] } as const;
type InField = Combination<typeof fieldAxes>;
const fieldImports = [...imports, Field, FieldLabel];
const fieldTemplate = ({ checked, invalid }: InField) =>
  `<div t0RadioGroup aria-label="Density" ${attrs({ defaultValue: checked ? 'compact' : undefined })}>
    <div t0Field orientation="horizontal" ${attrs({ invalid })}><button t0Radio value="compact"></button><label t0FieldLabel>Compact</label></div>
  </div>`;
const fieldParts = ({ checked, invalid }: InField): PartContract[] => [
  {
    part: 'Radio compact',
    selector: radioSelector('compact'),
    role: 'radio',
    name: 'Compact',
    slot: 'radio',
    attributes: { ...checkedAttributes(checked), 'aria-invalid': invalid ? 'true' : null },
  },
  ...dotContract('compact', checked),
];

// The ring around the chosen card.
const RING =
  'z-10 border border-primary has-[~[data-highlight-target]_[data-slot=radio][data-disabled]]:opacity-50 motion-indicator pointer-events-none data-hidden:opacity-0 rounded-(--motion-indicator-radius)';
const ringAxes = {
  defaultValue: [undefined, ...VALUES],
  disabled: [false, true],
  cards: [true, false],
  userClass: [undefined, 'border-2 border-ring'],
} as const;
type RingInputs = Combination<typeof ringAxes>;
const ringImports = [...imports, RadioGroupIndicator];
const ringTemplate = ({ defaultValue, disabled, cards, userClass }: RingInputs) =>
  `<div t0RadioGroup aria-label="Density" ${attrs({ defaultValue, disabled })}>
    <span t0RadioGroupIndicator ${attrs({ class: userClass })}></span>
    ${VALUES.map((value) =>
      cards
        ? `<label data-card="${value}"><button t0Radio value="${value}"></button> ${NAMES[value]}</label>`
        : `<button t0Radio value="${value}" id="${value}"></button><label data-card="${value}" for="${value}">${NAMES[value]}</label>`,
    ).join('')}
  </div>`;
const ringParts = ({ defaultValue, cards, userClass }: RingInputs): PartContract[] => {
  const on = cards && defaultValue !== undefined;
  return [
    { part: 'RadioGroup', selector: '[data-slot="radio-group"]', role: 'radiogroup', name: 'Density', attributes: { 'data-highlight': '' } },
    {
      part: 'RadioGroupIndicator',
      selector: '[data-slot="radio-group"] > [data-slot="radio-group-indicator"]',
      slot: 'radio-group-indicator',
      attributes: { 'aria-hidden': 'true', role: null, tabindex: null, 'data-visible': on ? '' : null, 'data-hidden': on ? null : '' },
      classes: override(RING, userClass).split(' '),
      absent: userClass ? ['border', 'border-primary'] : [],
    },
    ...VALUES.flatMap((value): PartContract[] => [
      {
        part: `card of ${value}`,
        selector: `[data-card="${value}"]`,
        attributes: { 'data-highlight-target': on && value === defaultValue ? '' : null },
      },
      { part: `Radio ${value}`, selector: radioSelector(value), role: 'radio', name: NAMES[value], attributes: checkedAttributes(value === defaultValue) },
    ]),
  ];
};

const withoutIndicator = withTemplate((source) => source.replace(' uiRadioIndicator', ''));

describe('RadioGroup rules: K3', () => {
  it('K3: the group and its radios hold their contract for every combination of group inputs', async ({ task }) => {
    holds(
      task,
      await checkVariants({ component: 'radio-group', axes: groupAxes, imports, template: groupTemplate, parts: groupParts }),
    );
  });

  it('K3: a radio holds its contract for every combination of its own inputs', async ({ task }) => {
    holds(
      task,
      await checkVariants({ component: 'radio-group', axes: radioAxes, imports, template: radioTemplate, parts: radioParts }),
    );
  });

  it('K3: a radio reads as invalid inside its own invalid field, checked or not', async ({ task }) => {
    holds(
      task,
      await checkVariants({ component: 'radio-group', axes: fieldAxes, imports: fieldImports, template: fieldTemplate, parts: fieldParts }),
    );
  });

  it('K3: the ring holds its contract for every value, a disabled group, cards or none, and a user class', async ({ task }) => {
    holds(
      task,
      await checkVariants({ component: 'radio-group', axes: ringAxes, imports: ringImports, template: ringTemplate, parts: ringParts }),
    );
  });

  it('catches a broken ring: a RadioGroupIndicator that does not bind its classes to the host', async ({ task }) => {
    const Broken = forkPart(RadioGroupIndicator, withHost('[class]', undefined));
    const result = await checkVariants({
      component: 'radio-group',
      axes: ringAxes,
      imports: swap(ringImports, RadioGroupIndicator, Broken),
      template: ringTemplate,
      parts: ringParts,
    });
    catches(task, result, /RadioGroupIndicator \[.*lacks the class border-primary/);
  });

  it('catches a broken read-only input: a RadioGroup that does not forward `readOnly` to the ui-sdk RadioGroup', async ({ task }) => {
    const Broken = forkPart(RadioGroup, withoutInput(RadioGroupPrimitive, 'readOnly'));
    const result = await checkVariants({
      component: 'radio-group',
      axes: groupAxes,
      imports: swap(imports, RadioGroup, Broken),
      template: groupTemplate,
      parts: groupParts,
    });
    catches(task, result, /readOnly=true, .*aria-readonly is null, expected "true"/);
  });

  it('catches a broken disabled input: a Radio that does not forward `disabled` to the ui-sdk Radio', async ({ task }) => {
    const Broken = forkPart(Radio, withoutInput(RadioPrimitive, 'disabled'));
    const result = await checkVariants({
      component: 'radio-group',
      axes: radioAxes,
      imports: swap(imports, Radio, Broken),
      template: radioTemplate,
      parts: radioParts,
    });
    catches(task, result, /disabled=true, .*data-disabled is null, expected ""/);
  });

  it('catches a broken class binding: a Radio that does not bind its classes to the host', async ({ task }) => {
    const Broken = forkPart(Radio, withHost('[class]', undefined));
    const result = await checkVariants({
      component: 'radio-group',
      axes: radioAxes,
      imports: swap(imports, Radio, Broken),
      template: radioTemplate,
      parts: radioParts,
    });
    catches(task, result, /Radio compact \[.*lacks the class data-checked:bg-primary/);
  });

  it('catches a broken indicator: a Radio that draws its dot whether or not it is checked', async ({ task }) => {
    const Broken = forkPart(Radio, withoutIndicator);
    const result = await checkVariants({
      component: 'radio-group',
      axes: radioAxes,
      imports: swap(imports, Radio, Broken),
      template: radioTemplate,
      parts: radioParts,
    });
    catches(task, result, /0 elements match .*radio-indicator.*, expected 1/);
  });
});

// ---- K4 ----------------------------------------------------------------------------------

const fixture = `
  <button>Before</button>
  <div t0RadioGroup aria-label="Density">
    <span t0RadioGroupIndicator></span>
    <label><button t0Radio value="default"></button> Default</label>
    <label><button t0Radio value="comfortable"></button> Comfortable</label>
    <label><button t0Radio value="compact" disabled></button> Compact</label>
    <label><button t0Radio value="spacious"></button> Spacious</label>
  </div>
  <div t0RadioGroup aria-label="Plan" defaultValue="pro" readOnly>
    <label><button t0Radio value="free"></button> Free</label>
    <label><button t0Radio value="pro"></button> Pro</label>
  </div>
  <button>After</button>`;

const DENSITY = ['Default', 'Comfortable', 'Spacious'] as const;
const PLAN = ['Free', 'Pro'] as const;
type Density = (typeof DENSITY)[number];
type Plan = (typeof PLAN)[number];
type RadioName = Density | Plan | 'Compact';
const label = (name: RadioName) => (body: HTMLElement) =>
  [...body.querySelectorAll('label')].find((element) => element.textContent?.trim() === name);
const radio = (name: RadioName) => (body: HTMLElement) => label(name)(body)?.querySelector('[data-slot="radio"]');
const nameOf = (element: Element) => (element.closest('label') ?? element).textContent?.trim() ?? '';

// True while focus is on a radio that is not the tab stop of its group. Only a click on the
// unchecked radio of the read-only group gets there: see the finding at the end of this file.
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
const pointer = [
  click('Default', radio('Default')),
  click('the label of Default', label('Default')),
  click('Spacious', radio('Spacious')),
  click('Compact', radio('Compact')),
  click('the label of Compact', label('Compact')),
  click('Free', radio('Free')),
];
const steps = [tabWhileOnTheTabStop, ...keys, ...pointer];

// The reference model, from the WAI-ARIA radio group pattern and ui-sdk's radio docs. A group is
// one tab stop: its checked radio, or its first enabled radio when nothing is checked. An arrow
// key moves focus to the next or previous enabled radio, wraps at the ends and checks the radio it
// lands on. Space checks the focused radio and Enter never does. A press on a radio or its label
// checks and focuses it. A disabled radio takes neither focus nor a press, and a press on it leaves
// focus on the page. In a read-only group the arrow keys and a press move focus and check nothing.
// `page` is focus outside every control.
type Focus = 'page' | 'Before' | Density | Plan | 'After';
interface State {
  readonly density: Density | null;
  readonly plan: Plan | null;
  readonly focus: Focus;
}
const isDensity = (focus: Focus): focus is Density => (DENSITY as readonly string[]).includes(focus);
const isPlan = (focus: Focus): focus is Plan => (PLAN as readonly string[]).includes(focus);
const tabStops = (state: State): Focus[] => ['Before', state.density ?? DENSITY[0], state.plan ?? PLAN[0], 'After'];
const tab = (state: State, by: 1 | -1): Focus => {
  const stops = tabStops(state);
  if (state.focus === 'page') return by === 1 ? stops[0]! : stops.at(-1)!;
  // From any radio of a group, Tab leaves the group: the group counts as its one stop.
  const at = isDensity(state.focus) ? 1 : isPlan(state.focus) ? 2 : stops.indexOf(state.focus);
  return stops[at + by] ?? 'page';
};
const around = <T>(list: readonly T[], from: T, by: 1 | -1): T => list[(list.indexOf(from) + by + list.length) % list.length]!;
const arrow = (state: State, by: 1 | -1): State => {
  if (isDensity(state.focus)) {
    const to = around(DENSITY, state.focus, by);
    return { ...state, density: to, focus: to };
  }
  if (isPlan(state.focus)) return { ...state, focus: around(PLAN, state.focus, by) };
  return state;
};

const model: Model<State> = {
  initial: { density: null, plan: 'Pro', focus: 'Before' },
  next(state, step) {
    if (step === 'press Tab') return { ...state, focus: tab(state, 1) };
    if (step === 'press Shift+Tab') return { ...state, focus: tab(state, -1) };
    if (step === 'press ArrowDown' || step === 'press ArrowRight') return arrow(state, 1);
    if (step === 'press ArrowUp' || step === 'press ArrowLeft') return arrow(state, -1);
    if (step === 'press Space') return isDensity(state.focus) ? { ...state, density: state.focus } : state;
    if (step === 'press Enter') return state;
    if (step === 'click Compact' || step === 'click the label of Compact') return { ...state, focus: 'page' };
    if (step === 'click Free') return { ...state, focus: 'Free' };
    const name = step.replace(/^click (the label of )?/, '') as Density;
    return { ...state, density: name, focus: name };
  },
  view(body) {
    const checkedOf = <T extends RadioName>(names: readonly T[]) =>
      names.find((name) => radio(name)(body)?.getAttribute('aria-checked') === 'true') ?? null;
    const active = body.ownerDocument.activeElement;
    return {
      density: checkedOf(DENSITY),
      plan: checkedOf(PLAN),
      focus: !active || active === body ? 'page' : (nameOf(active) as Focus),
    };
  },
};

const dotMatchesChecked: Invariant = {
  name: 'a radio draws its dot exactly while aria-checked is true, and a group checks one radio at most',
  check: ({ body }) => {
    for (const element of body.querySelectorAll('[role="radio"]')) {
      const value = element.getAttribute('aria-checked');
      if (value !== 'true' && value !== 'false') return `${nameOf(element)} has aria-checked="${value}"`;
      const expected = value === 'true' ? 'data-checked' : 'data-unchecked';
      const states = ['data-checked', 'data-unchecked'].filter((state) => element.hasAttribute(state));
      if (states.join() !== expected)
        return `${nameOf(element)} has aria-checked="${value}" and the state attributes [${states.join(', ')}], expected [${expected}]`;
      // "Drawn" is read from the indicator around the dot: jsdom paints nothing.
      const dots = [...element.querySelectorAll('span > span')].filter((dot) => !isHidden(dot.parentElement!));
      if (dots.length !== (value === 'true' ? 1 : 0))
        return `${nameOf(element)} has aria-checked="${value}" and draws ${dots.length} dots`;
    }
    for (const group of body.querySelectorAll('[role="radiogroup"]')) {
      const count = group.querySelectorAll('[role="radio"][aria-checked="true"]').length;
      if (count > 1) return `${group.getAttribute('aria-label')} has ${count} checked radios`;
    }
    return undefined;
  },
};

const ringFollowsChecked: Invariant = {
  name: 'the ring is shown exactly while a radio of its group is checked, around the card of that radio, and a group without a ring marks no card',
  check: ({ body }) => {
    for (const group of body.querySelectorAll('[role="radiogroup"]')) {
      const ring = group.querySelector('[data-slot="radio-group-indicator"]');
      const chosen = ring ? group.querySelector('[role="radio"][aria-checked="true"]')?.closest('label') : undefined;
      if (ring && ring.hasAttribute('data-visible') !== Boolean(chosen))
        return `the ring of ${group.getAttribute('aria-label')} is ${chosen ? 'hidden' : 'shown'} while ${chosen ? nameOf(chosen) : 'nothing'} is checked`;
      const marked = [...group.querySelectorAll('[data-highlight-target]')];
      if (marked.length !== (chosen ? 1 : 0) || (chosen && marked[0] !== chosen))
        return `${group.getAttribute('aria-label')} marks [${marked.map(nameOf).join(', ')}], expected [${chosen ? nameOf(chosen) : ''}]`;
    }
    return undefined;
  },
};

const exploration = (parts: readonly unknown[], withSteps: readonly Step[] = steps) => ({
  component: 'radio-group',
  mount: () => mount(fixture, parts),
  // Focus starts on the button before the groups, as it would for someone who tabbed in.
  start: [press('Tab')],
  steps: withSteps,
  model,
  invariants: [...COMMON, dotMatchesChecked, ringFollowsChecked],
});

// Each exploration mounts the fixture a few hundred times. That passed the default 5 seconds while
// other workers loaded the machine, so these tests get more time.
describe('RadioGroup rules: K4', { timeout: scaled(60_000) }, () => {
  it('K4: every reachable state agrees with the model and keeps the focus and ARIA invariants', async ({ task }) => {
    holds(task, await explore(exploration(ringImports)));
  });

  it('catches a broken read-only input: a RadioGroup that does not forward `readOnly` to the ui-sdk RadioGroup', async ({ task }) => {
    const Broken = forkPart(RadioGroup, withoutInput(RadioGroupPrimitive, 'readOnly'));
    const result = await explore(exploration(swap(ringImports, RadioGroup, Broken)));
    catches(task, result, /reference model: the model expects \{[^}]*"plan":"Pro"/);
  });

  it('catches a broken disabled input: a Radio that does not forward `disabled` to the ui-sdk Radio', async ({ task }) => {
    const Broken = forkPart(Radio, withoutInput(RadioPrimitive, 'disabled'));
    const result = await explore(exploration(swap(ringImports, Radio, Broken)));
    // The fork takes ArrowUp from Spacious to Compact and checks it, where the model skips to Comfortable.
    catches(task, result, /reference model: the model expects \{"density":"Comfortable",[^}]*\}, the page shows \{"density":null,/);
  });

  it('catches a broken indicator: a Radio that draws its dot whether or not it is checked', async ({ task }) => {
    const Broken = forkPart(Radio, withoutIndicator);
    const result = await explore(exploration(swap(ringImports, Radio, Broken)));
    catches(task, result, /a radio draws its dot exactly while aria-checked is true/);
  });

  it('catches a broken ring: a RadioGroupIndicator that does not host HighlightIndicator', async ({ task }) => {
    const Broken = forkPart(RadioGroupIndicator, withoutHostDirective(HighlightIndicator));
    const result = await explore(exploration(swap(ringImports, RadioGroupIndicator, Broken)));
    catches(task, result, /the ring of Density is hidden while \w+ is checked/);
  });

  // A finding about @ui-sdk/angular 0.1.0-beta.25 and not about these parts. A click on the
  // unchecked radio of a read-only group moves focus to it and leaves tabindex="0" on the checked
  // radio. Tab then lands on the checked radio of the same group, so leaving the group takes two
  // presses. The radio docs say "Tab leaves the group after one stop". Arrow keys do move the stop.
  // Steps: click Free -> press Tab. The model expects focus on After, and the page shows Pro.
  // This test pins the finding. When it fails, ui-sdk has changed: put `press('Tab')` in `steps`
  // in place of `tabWhileOnTheTabStop`, and delete this test.
  it('still takes two Tab presses to leave a read-only group after a click on its unchecked radio', async () => {
    const result = await explore(exploration(ringImports, [press('Tab'), ...keys, ...pointer]));
    const stray = result.violations.filter((violation) => violation.trace.join(' -> ').includes('click Free -> press Tab'));
    expect(stray.length).toBeGreaterThan(0);
    expect(stray[0]?.message).toMatch(/the model expects \{[^}]*"focus":"After"\}, the page shows \{[^}]*"focus":"Pro"\}/);
    expect(result.violations.every((violation) => violation.trace.join(' -> ').includes('click Free -> press Tab'))).toBe(true);
  });
});

// The shared invariant on plain markup. It lives here because no test target reads
// projects/registry/testing, and a disabled radio is what it used to miscount.
describe('oneTabStop', () => {
  const page = (html: string): HTMLElement => {
    const body = document.createElement('body');
    body.innerHTML = html;
    return body;
  };
  const check = (html: string) => oneTabStop.check({ body: page(html), step: undefined, memo: undefined });

  it('leaves a natively disabled radio out of the stops, though jsdom gives it tabIndex 0', () => {
    expect(page(`<button role="radio" disabled></button>`).querySelector('button')!.tabIndex).toBe(0);
    expect(
      check(
        `<div role="radiogroup"><button role="radio" tabindex="0"></button><button role="radio" disabled></button><fieldset disabled><button role="radio"></button></fieldset></div>`,
      ),
    ).toBeUndefined();
  });

  it('fails on two enabled stops', () => {
    expect(check(`<div role="radiogroup" aria-label="Plan"><button role="radio"></button><button role="radio"></button></div>`)).toBe(
      'radiogroup "Plan" has 2 items with tabindex 0, expected one',
    );
  });

  it('fails when the only item with tabindex 0 is disabled, so the group has no stop', () => {
    expect(
      check(`<div role="radiogroup" aria-label="Plan"><button role="radio" disabled></button><button role="radio" tabindex="-1"></button></div>`),
    ).toBe('radiogroup "Plan" has 0 items with tabindex 0, expected one');
  });
});
