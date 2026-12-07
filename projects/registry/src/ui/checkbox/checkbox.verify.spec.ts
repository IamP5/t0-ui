// K3 and K4 for checkbox.
//
// K3 property: for every combination of checked state, disabled, read-only, required and user
// class, and for every checked state inside a valid and an invalid field, the Checkbox renders with
// the checkbox role, its name, data-slot="checkbox", the state attributes of that combination, every
// class of shadcn's checkbox, and the icon of its state. Harm: a box that reads as checked and
// draws as unchecked, a mixed box that draws a check, or a disabled box that still takes a press.
//
// K4 property: from the first render, every state the steps below can reach agrees with the
// reference model `model`, and the invariants hold in each. Harm: a checkbox that a key does not
// toggle, a read-only or disabled one that changes, or a mark that disagrees with `aria-checked`.
// K4 scope: four uncontrolled checkboxes (unchecked, mixed, read-only, disabled), each in a
// `<label>`, between two buttons, in jsdom. Not covered: a controlled `checked`, a checkbox group
// and its parent checkbox, form submission and reset (Enter is pressed outside a form), Signal
// Forms (see checkbox.spec.ts), and the painted focus ring.
import { Checkbox as CheckboxPrimitive } from '@ui-sdk/angular/checkbox';
import { Field, FieldLabel } from '@/components/ui/field/field';
import { cn } from '@/lib/utils';
import { click, explore, press, type Model } from '../../../testing/explore';
import { COMMON, isHidden, type Invariant } from '../../../testing/invariants';
import { attrs, forkPart, mount, withHost, withoutInput, withTemplate } from '../../../testing/mount';
import { catches, holds } from '../../../testing/rule';
import { checkVariants, type Combination, type PartContract } from '../../../testing/variants';
import { Checkbox } from './checkbox';

// ---- K3 ----------------------------------------------------------------------------------

// shadcn's classes: the className of ui/checkbox.tsx, then the .cn-checkbox rule of style-nova.css.
// Its `disabled:` pair is left out: t0-ui writes it as `data-disabled:`, in T0_ROOT below.
const SHADCN_ROOT =
  'peer relative shrink-0 outline-none after:absolute after:-inset-x-3 after:-inset-y-2 ' +
  'border-input dark:bg-input/30 data-checked:bg-primary data-checked:text-primary-foreground dark:data-checked:bg-primary data-checked:border-primary aria-invalid:aria-checked:border-primary aria-invalid:border-destructive dark:aria-invalid:border-destructive/50 focus-visible:border-ring focus-visible:ring-ring/50 aria-invalid:ring-destructive/20 dark:aria-invalid:ring-destructive/40 flex size-4 items-center justify-center rounded-[4px] border transition-colors group-has-disabled/field:opacity-50 focus-visible:ring-3 aria-invalid:ring-3 group-has-[:focus-visible]/field-label:ring-0 group-has-[:focus-visible]/field-label:not-data-checked:border-input group-has-[:focus-visible]/field-label:data-checked:border-primary';
// Where t0-ui differs, as `classDifferences` in checkbox.meta.json records: the disabled look on
// ui-sdk's `data-disabled`, the motion tokens on the color transition, and the look of the mixed
// state, which shadcn's file leaves as a check on an empty box.
const T0_ROOT =
  'data-disabled:cursor-not-allowed data-disabled:opacity-50 duration-motion-effects ease-motion-effects data-indeterminate:border-primary data-indeterminate:bg-primary data-indeterminate:text-primary-foreground dark:data-indeterminate:bg-primary';
// The className of CheckboxIndicator, then the .cn-checkbox-indicator rule.
const SHADCN_INDICATOR = 'grid place-content-center text-current transition-none [&>svg]:size-3.5';

const CHECKED = [undefined, false, true, 'indeterminate'] as const;
type Checked = (typeof CHECKED)[number];

const checkedContract = (defaultChecked: Checked): PartContract[] => {
  const mixed = defaultChecked === 'indeterminate';
  const checked = defaultChecked === true;
  return [
    {
      part: 'Checkbox indicator',
      selector: '[data-slot="checkbox"] > [data-slot="checkbox-indicator"]:not([hidden])',
      count: checked || mixed ? 1 : 0,
      slot: 'checkbox-indicator',
      attributes: { 'data-checked': checked ? '' : null, 'data-indeterminate': mixed ? '' : null },
      classes: SHADCN_INDICATOR.split(' '),
    },
    {
      part: 'Checkbox check icon',
      selector: '[data-slot="checkbox-indicator"]:not([hidden]) > svg.lucide-check',
      count: checked ? 1 : 0,
      attributes: { 'aria-hidden': 'true' },
    },
    {
      part: 'Checkbox mixed icon',
      selector: '[data-slot="checkbox-indicator"]:not([hidden]) > svg.lucide-minus',
      count: mixed ? 1 : 0,
      attributes: { 'aria-hidden': 'true' },
    },
  ];
};
const checkedAttributes = (defaultChecked: Checked) => {
  const mixed = defaultChecked === 'indeterminate';
  const checked = defaultChecked === true;
  return {
    'aria-checked': mixed ? 'mixed' : String(checked),
    'data-checked': checked ? '' : null,
    'data-unchecked': checked || mixed ? null : '',
    'data-indeterminate': mixed ? '' : null,
  };
};

const axes = {
  defaultChecked: CHECKED,
  disabled: [false, true],
  readOnly: [false, true],
  required: [false, true],
  userClass: [undefined, 'size-6'],
} as const;
type Inputs = Combination<typeof axes>;

const template = ({ defaultChecked, disabled, readOnly, required, userClass }: Inputs) =>
  `<label><button t0Checkbox ${attrs({ defaultChecked, disabled, readOnly, required, class: userClass })}></button> Accept terms</label>`;

const parts = ({ defaultChecked, disabled, readOnly, required, userClass }: Inputs): PartContract[] => [
  {
    part: 'Checkbox',
    selector: '[data-slot="checkbox"]',
    role: 'checkbox',
    name: 'Accept terms',
    slot: 'checkbox',
    attributes: {
      ...checkedAttributes(defaultChecked),
      type: 'button',
      disabled: disabled ? '' : null,
      'data-disabled': disabled ? '' : null,
      'aria-readonly': readOnly ? 'true' : null,
      'data-readonly': readOnly ? '' : null,
      'aria-required': required ? 'true' : null,
      'data-required': required ? '' : null,
      'aria-invalid': null,
    },
    classes: cn(SHADCN_ROOT, T0_ROOT, userClass).split(' '),
    absent: userClass ? ['size-4'] : [],
  },
  ...checkedContract(defaultChecked),
];

// The checkbox pattern presses the box, so it runs where a press is allowed to change it.
const patternAxes = { defaultChecked: CHECKED, userClass: [undefined, 'size-6'] } as const;
const enabled = { disabled: false, readOnly: false, required: false } as const;

const fieldAxes = { defaultChecked: CHECKED, invalid: [false, true] } as const;
type InField = Combination<typeof fieldAxes>;
const fieldImports = [Checkbox, Field, FieldLabel];
const fieldTemplate = ({ defaultChecked, invalid }: InField) =>
  `<div t0Field orientation="horizontal" ${attrs({ invalid })}><button t0Checkbox ${attrs({ defaultChecked })}></button><label t0FieldLabel>Accept terms</label></div>`;
const fieldParts = ({ defaultChecked, invalid }: InField): PartContract[] => [
  {
    part: 'Checkbox',
    selector: '[data-slot="checkbox"]',
    role: 'checkbox',
    name: 'Accept terms',
    slot: 'checkbox',
    attributes: { ...checkedAttributes(defaultChecked), 'aria-invalid': invalid ? 'true' : null },
  },
  ...checkedContract(defaultChecked),
];

describe('Checkbox rules: K3', () => {
  it('K3: holds its contract for every combination of inputs', async ({ task }) => {
    holds(task, await checkVariants({ component: 'checkbox', axes, imports: [Checkbox], template, parts }));
  });

  it('K3: holds the checkbox pattern for every checked state', async ({ task }) => {
    holds(
      task,
      await checkVariants({
        component: 'checkbox',
        axes: patternAxes,
        imports: [Checkbox],
        template: (inputs) => template({ ...enabled, ...inputs }),
        parts: (inputs) => parts({ ...enabled, ...inputs }),
        pattern: 'checkbox',
      }),
    );
  });

  it('K3: reads as invalid inside an invalid field, in every checked state', async ({ task }) => {
    holds(
      task,
      await checkVariants({ component: 'checkbox', axes: fieldAxes, imports: fieldImports, template: fieldTemplate, parts: fieldParts }),
    );
  });

  it('catches a broken disabled input: a Checkbox that does not forward `disabled` to the ui-sdk Checkbox', async ({ task }) => {
    const Broken = forkPart(Checkbox, withoutInput(CheckboxPrimitive, 'disabled'));
    const result = await checkVariants({ component: 'checkbox', axes, imports: [Broken], template, parts });
    catches(task, result, /disabled=true, .*data-disabled is null, expected ""/);
  });

  it('catches a broken class binding: a Checkbox that does not bind its classes to the host', async ({ task }) => {
    const Broken = forkPart(Checkbox, withHost('[class]', undefined));
    const result = await checkVariants({ component: 'checkbox', axes, imports: [Broken], template, parts });
    catches(task, result, /Checkbox \[.*lacks the class data-checked:bg-primary/);
  });

  it('catches a broken mixed icon: a Checkbox that draws the check mark while indeterminate', async ({ task }) => {
    const Broken = forkPart(
      Checkbox,
      withTemplate((source) => source.replace('@if (state().indeterminate)', '@if (false)')),
    );
    const result = await checkVariants({ component: 'checkbox', axes, imports: [Broken], template, parts });
    catches(task, result, /defaultChecked=indeterminate, .*0 elements match .*svg\.lucide-minus, expected 1/);
  });
});

// ---- K4 ----------------------------------------------------------------------------------

const fixture = `
  <button>Before</button>
  <label><button t0Checkbox></button> Accept terms</label>
  <label><button t0Checkbox defaultChecked="indeterminate"></button> Select all</label>
  <label><button t0Checkbox defaultChecked readOnly></button> Two-factor</label>
  <label><button t0Checkbox disabled></button> Locked</label>
  <button>After</button>`;

type Name = 'Accept terms' | 'Select all' | 'Two-factor' | 'Locked';
const label = (name: Name) => (body: HTMLElement) =>
  [...body.querySelectorAll('label')].find((element) => element.textContent?.trim() === name);
const box = (name: Name) => (body: HTMLElement) => label(name)(body)?.querySelector('[data-slot="checkbox"]');
const text = (name: Name) => (body: HTMLElement) => label(name)(body);
const nameOf = (element: Element) => (element.closest('label') ?? element).textContent?.trim() ?? '';

const steps = [
  press('Space'),
  press('Enter'),
  press('Tab'),
  press('Shift+Tab'),
  click('Accept terms', box('Accept terms')),
  click('the label of Accept terms', text('Accept terms')),
  click('Select all', box('Select all')),
  click('Two-factor', box('Two-factor')),
  click('Locked', box('Locked')),
  click('the label of Locked', text('Locked')),
];

// The reference model, from the WAI-ARIA checkbox pattern and ui-sdk's checkbox docs. Space and a
// press on the box or its label toggle a checkbox, and a mixed one becomes checked. Enter never
// toggles. A read-only checkbox takes focus and never changes. A disabled one takes neither focus
// nor a press, and a press on it leaves focus on the page. `page` is focus outside every control.
type Focus = 'page' | 'Before' | 'Accept terms' | 'Select all' | 'Two-factor' | 'After';
type Value = 'true' | 'false' | 'mixed';
interface State {
  readonly terms: Value;
  readonly all: Value;
  readonly twoFactor: Value;
  readonly locked: Value;
  readonly focus: Focus;
}
const TAB_ORDER: readonly Focus[] = ['Before', 'Accept terms', 'Select all', 'Two-factor', 'After'];
const tab = (focus: Focus, by: 1 | -1): Focus => {
  if (focus === 'page') return by === 1 ? TAB_ORDER[0]! : TAB_ORDER.at(-1)!;
  return TAB_ORDER[TAB_ORDER.indexOf(focus) + by] ?? 'page';
};
const toggled = (value: Value): Value => (value === 'true' ? 'false' : 'true');
/** A press on the checkbox called `name`, by a key or the pointer. */
const pressOn = (state: State, name: Focus): State => {
  if (name === 'Accept terms') return { ...state, terms: toggled(state.terms) };
  if (name === 'Select all') return { ...state, all: toggled(state.all) };
  return state;
};

const model: Model<State> = {
  initial: { terms: 'false', all: 'mixed', twoFactor: 'true', locked: 'false', focus: 'Before' },
  next(state, step) {
    if (step === 'press Tab') return { ...state, focus: tab(state.focus, 1) };
    if (step === 'press Shift+Tab') return { ...state, focus: tab(state.focus, -1) };
    if (step === 'press Space') return pressOn(state, state.focus);
    if (step === 'press Enter') return state;
    if (step === 'click Locked' || step === 'click the label of Locked') return { ...state, focus: 'page' };
    const name = step.replace(/^click (the label of )?/, '') as Focus;
    return { ...pressOn(state, name), focus: name };
  },
  view(body) {
    const value = (name: Name) => box(name)(body)?.getAttribute('aria-checked') as Value;
    const active = body.ownerDocument.activeElement;
    return {
      terms: value('Accept terms'),
      all: value('Select all'),
      twoFactor: value('Two-factor'),
      locked: value('Locked'),
      focus: !active || active === body ? 'page' : (nameOf(active) as Focus),
    };
  },
};

const MARKS: Readonly<Record<Value, { state: string; icon: string | null }>> = {
  true: { state: 'data-checked', icon: 'lucide-check' },
  mixed: { state: 'data-indeterminate', icon: 'lucide-minus' },
  false: { state: 'data-unchecked', icon: null },
};
const markMatchesChecked: Invariant = {
  name: 'the mark a checkbox draws is the one aria-checked says',
  check: ({ body }) => {
    for (const element of body.querySelectorAll('[role="checkbox"]')) {
      const value = element.getAttribute('aria-checked') as Value;
      const expected = MARKS[value];
      if (!expected) return `${nameOf(element)} has aria-checked="${value}"`;
      const states = Object.values(MARKS).map((mark) => mark.state).filter((state) => element.hasAttribute(state));
      if (states.join() !== expected.state)
        return `${nameOf(element)} has aria-checked="${value}" and the state attributes [${states.join(', ')}], expected [${expected.state}]`;
      // The icon is aria-hidden by design, so "drawn" is read from the indicator around it.
      const icons = [...element.querySelectorAll('[data-slot="checkbox-indicator"]')]
        .filter((indicator) => !isHidden(indicator))
        .flatMap((indicator) => [...indicator.querySelectorAll(':scope > svg')])
        .map((icon) => [...icon.classList].find((name) => name.startsWith('lucide-')) ?? 'unknown');
      if (icons.join() !== (expected.icon ?? ''))
        return `${nameOf(element)} has aria-checked="${value}" and draws [${icons.join(', ')}], expected [${expected.icon ?? ''}]`;
    }
    return undefined;
  },
};

const exploration = (parts: readonly unknown[]) => ({
  component: 'checkbox',
  mount: () => mount(fixture, parts),
  // Focus starts on the button before the checkboxes, as it would for someone who tabbed in.
  start: [press('Tab')],
  steps,
  model,
  invariants: [...COMMON, markMatchesChecked],
});

// Each exploration mounts the fixture 360 times. That is 2 to 3 seconds alone and passed the
// default 5 seconds while other workers loaded the machine, so these tests get more time.
describe('Checkbox rules: K4', { timeout: 30_000 }, () => {
  it('K4: every reachable state agrees with the model and keeps the focus and ARIA invariants', async ({ task }) => {
    holds(task, await explore(exploration([Checkbox])));
  });

  it('catches a broken read-only input: a Checkbox that does not forward `readOnly` to the ui-sdk Checkbox', async ({ task }) => {
    const Broken = forkPart(Checkbox, withoutInput(CheckboxPrimitive, 'readOnly'));
    const result = await explore(exploration([Broken]));
    catches(task, result, /reference model: the model expects \{[^}]*"twoFactor":"true"[\s\S]*click Two-factor$/);
  });

  it('catches a broken mixed icon: a Checkbox that draws the check mark while indeterminate', async ({ task }) => {
    const Broken = forkPart(
      Checkbox,
      withTemplate((source) => source.replace('@if (state().indeterminate)', '@if (false)')),
    );
    const result = await explore(exploration([Broken]));
    catches(task, result, /the mark a checkbox draws is the one aria-checked says/);
  });
});
