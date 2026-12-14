// K3 and K4 for chip-group.
//
// K3 property: for every combination of value, `multiple`, orientation, disabled and user class on
// the group, and of disabled, user class and the marks in a chip, the group renders as a named group
// and each chip as a named button, with its data-slot, the pressed and disabled state the inputs
// describe, one tab stop, and every class of the nova style, those of the elements inside the chip
// included. Harm: a selected chip that reads or draws as not selected, a mark that shows in the wrong
// state, or a chip that keeps room for a mark it does not have.
//
// K4 property: from the first render, every state the steps below can reach agrees with the
// reference models `several` and `one`, and the invariants hold in each. Harm: an arrow key that
// selects or does not move, a group with two tab stops, a disabled chip that changes, or two chips
// selected in a group of one choice.
// K4 scope: two fixtures in jsdom, each one uncontrolled group between two buttons, left to right. One
// has `multiple` and a disabled chip. The other takes one choice and lets go of it. Not covered: a
// bound value, a canceled change, a controller and forms (see chip-group.spec.ts), a column, `loop`
// off and right to left. How the width moves and which mark is on the screen is measured in a browser
// by verification/motion/chip-group.test.ts.
import { Toggle as TogglePrimitive, ToggleGroup as ToggleGroupPrimitive } from '@ui-sdk/angular/toggle';
import { override } from '@/lib/utils';
import { click, explore, press, type Model } from '../../../testing/explore';
import { COMMON } from '../../../testing/invariants';
import { attrs, forkPart, mount, swap, withHost, withoutInput } from '../../../testing/mount';
import { catches, holds } from '../../../testing/rule';
import { scaled } from '../../../testing/timeouts';
import { checkVariants, type Combination, type PartContract } from '../../../testing/variants';
import { Chip, ChipGroup } from './chip-group';

const imports = [Chip, ChipGroup];
const flag = (on: boolean | undefined) => (on ? '' : null);
const aria = (on: boolean | undefined) => (on ? 'true' : null);

// ---- K3 ----------------------------------------------------------------------------------

const GROUP = 'flex flex-wrap gap-2 data-[orientation=vertical]:flex-col data-[orientation=vertical]:items-start';
const CHIP =
  "rounded-4xl border border-border text-xs font-medium text-foreground hover:bg-muted/50 data-pressed:bg-secondary data-pressed:text-secondary-foreground data-pressed:hover:bg-secondary/80 h-7 px-2.5 [&_svg:not([class*='size-'])]:size-3.5 " +
  'group/chip inline-flex w-fit shrink-0 items-center justify-center whitespace-nowrap outline-none motion-press select-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50 data-disabled:pointer-events-none data-disabled:opacity-50 [&_svg]:pointer-events-none [&_svg]:shrink-0';
const TRACK =
  'motion-morph grid grid-cols-[0fr] [--motion-duration:var(--motion-duration-effects)] [--motion-ease:var(--motion-ease-effects)] group-data-pressed/chip:grid-cols-[1fr] has-data-[show=idle]:grid-cols-[1fr]';
const CUT = 'min-w-0 overflow-x-clip';
const SWAP =
  'motion-swap pe-1.5 align-middle group-data-pressed/chip:*:data-[show=idle]:motion-swap-out not-group-data-pressed/chip:*:data-[show=selected]:motion-swap-out empty:hidden';
const TEXT = 'inline-flex items-center gap-1.5';

const groupAxes = {
  defaultValue: [undefined, 'a', 'b'],
  multiple: [false, true],
  orientation: [undefined, 'horizontal', 'vertical'],
  disabled: [false, true],
  userClass: [undefined, 'gap-6'],
} as const;
type GroupInputs = Combination<typeof groupAxes>;
const groupTemplate = ({ defaultValue, multiple, orientation, disabled, userClass }: GroupInputs) =>
  `<div t0ChipGroup aria-label="Topics" ${attrs({ multiple, orientation, disabled, class: userClass })}
     ${defaultValue ? `[defaultValue]="['${defaultValue}']"` : ''}>
    <button t0Chip value="a">Alpha</button>
    <button t0Chip value="b">Beta</button>
  </div>`;
const groupParts = ({ defaultValue, orientation = 'horizontal', disabled, userClass }: GroupInputs): PartContract[] => [
    {
      part: 'ChipGroup',
      selector: '[data-slot="toggle-group"]',
      role: 'group',
      name: 'Topics',
      slot: 'toggle-group',
      attributes: { 'data-orientation': orientation, 'data-disabled': flag(disabled) },
      classes: override(GROUP, userClass).split(' '),
      absent: userClass ? ['gap-2'] : [],
    },
    ...(['a', 'b'] as const).map(
      (value): PartContract => ({
        part: `Chip ${value}`,
        selector: `[data-slot="toggle"][value="${value}"]`,
        role: 'button',
        name: value === 'a' ? 'Alpha' : 'Beta',
        slot: 'toggle',
        attributes: {
          type: 'button',
          'aria-pressed': String(value === defaultValue),
          'data-pressed': flag(value === defaultValue),
          'aria-disabled': aria(disabled),
          'data-disabled': flag(disabled),
        },
        classes: CHIP.split(' '),
      }),
    ),
    { part: 'the one tab stop', selector: '[data-slot="toggle"][tabindex="0"]', count: 1 },
];

const chipAxes = {
  pressed: [false, true],
  disabled: [false, true],
  marks: ['', '<i data-show="selected"></i>', '<b data-show="idle"></b><i data-show="selected"></i>'],
  userClass: [undefined, 'h-10'],
} as const;
type ChipInputs = Combination<typeof chipAxes>;
const chipTemplate = ({ pressed, disabled, marks, userClass }: ChipInputs) =>
  `<button t0Chip ${attrs({ defaultPressed: pressed, disabled, class: userClass })}>${marks} Alpha</button>`;
const chipParts = ({ pressed, disabled, marks, userClass }: ChipInputs): PartContract[] => [
  {
    part: 'Chip',
    selector: '[data-slot="toggle"]',
    role: 'button',
    name: 'Alpha',
    attributes: { 'aria-pressed': String(pressed), 'data-pressed': flag(pressed), disabled: flag(disabled), 'data-disabled': flag(disabled) },
    classes: override(CHIP, userClass).split(' '),
    absent: userClass ? ['h-7'] : [],
  },
  { part: 'the track of the marks', selector: 'button > span:first-child', classes: TRACK.split(' ') },
  { part: 'the cut', selector: 'button > span:first-child > span', classes: CUT.split(' ') },
  { part: 'the marks', selector: 'button > span:first-child > span > span', classes: SWAP.split(' ') },
  { part: 'one mark', selector: 'button > span:first-child > span > span > [data-show]', count: (marks.match(/data-show/g) ?? []).length },
  { part: 'the text', selector: 'button > span:last-child', classes: TEXT.split(' ') },
];

const groupRule = { component: 'chip-group', axes: groupAxes, template: groupTemplate, parts: groupParts };
const chipRule = { component: 'chip-group', axes: chipAxes, template: chipTemplate, parts: chipParts };

describe('ChipGroup rules: K3', { timeout: scaled(30_000) }, () => {
  it('K3: the group and its chips hold their contract for every value, orientation and disabled state', async ({ task }) => {
    holds(task, await checkVariants({ ...groupRule, imports }));
  });

  it('K3: a chip and the elements inside it hold their contract for every state and every set of marks', async ({ task }) => {
    holds(task, await checkVariants({ ...chipRule, imports }));
  });

  it('catches a broken value: a ChipGroup that does not forward `defaultValue`', async ({ task }) => {
    const Broken = forkPart(ChipGroup, withoutInput(ToggleGroupPrimitive, 'defaultValue'));
    const result = await checkVariants({ ...groupRule, imports: swap(imports, ChipGroup, Broken) });
    catches(task, result, /Chip b \[.*aria-pressed is "false", expected "true"/);
  });

  it('catches a broken class binding: a Chip that does not bind its classes to the host', async ({ task }) => {
    const Broken = forkPart(Chip, withHost('[class]', undefined));
    const result = await checkVariants({ ...chipRule, imports: swap(imports, Chip, Broken) });
    catches(task, result, /Chip \[.*lacks the class group\/chip/);
  });

  it('catches a broken track: a Chip whose mark opens no room', async ({ task }) => {
    const Broken = forkPart(Chip, (config) => ({ ...config, template: config.template!.replace('group-data-pressed/chip:grid-cols-[1fr] ', '') }));
    const result = await checkVariants({ ...chipRule, imports: swap(imports, Chip, Broken) });
    catches(task, result, /the track of the marks \[.*lacks the class group-data-pressed\/chip:grid-cols-\[1fr\]/);
  });
});

// ---- K4 ----------------------------------------------------------------------------------

// The reference model, from the WAI-ARIA button pattern and ui-sdk's toggle page. The group is one
// tab stop: the chip that had focus last, or the first. Left and Right move and wrap, Home and End go
// to the ends, and none of them selects. Space, Enter and a press turn a chip on and off. With one
// choice, turning one on turns the other off. A disabled chip takes focus and never changes.
const NAMES = ['Design', 'Motion', 'Color'] as const;
type Name = (typeof NAMES)[number];
interface State {
  readonly focus: 'page' | 'Before' | Name | 'After';
  readonly stop: Name;
  readonly on: readonly string[];
}
const fixture = (attributes: string, motion: string) => `
  <button>Before</button>
  <div t0ChipGroup aria-label="Topics" ${attributes}>
    <button t0Chip value="Design"><i data-show="selected"></i> Design</button>
    <button t0Chip value="Motion" ${motion}><i data-show="selected"></i> Motion</button>
    <button t0Chip value="Color"><i data-show="selected"></i> Color</button>
  </div>
  <button>After</button>`;

const isName = (focus: string): focus is Name => (NAMES as readonly string[]).includes(focus);
const to = (state: State, focus: State['focus']): State => ({ ...state, focus, stop: isName(focus) ? focus : state.stop });
const tab = (state: State, by: 1 | -1): State => {
  const stops: State['focus'][] = ['Before', state.stop, 'After'];
  if (state.focus === 'page') return to(state, by === 1 ? 'Before' : 'After');
  return to(state, stops[(isName(state.focus) ? 1 : stops.indexOf(state.focus)) + by] ?? 'page');
};
const arrow = (state: State, by: 1 | -1): State =>
  isName(state.focus) ? to(state, NAMES[(NAMES.indexOf(state.focus) + by + NAMES.length) % NAMES.length]!) : state;
const chip = (name: string) => (body: HTMLElement) =>
  [...body.querySelectorAll('button')].find((element) => element.textContent!.trim() === name);

const modelOf = (several: boolean, locked: Name | null, initial: readonly Name[]): Model<State> => {
  const toggle = (state: State, name: Name): State => {
    if (name === locked) return state;
    const on = state.on.includes(name);
    if (!several) return { ...state, on: on ? [] : [name] };
    return { ...state, on: NAMES.filter((each) => (each === name ? !on : state.on.includes(each))) };
  };
  return {
    initial: { focus: 'Before', stop: 'Design', on: initial },
    next(state, step) {
      if (step === 'press Tab') return tab(state, 1);
      if (step === 'press Shift+Tab') return tab(state, -1);
      if (step === 'press ArrowRight') return arrow(state, 1);
      if (step === 'press ArrowLeft') return arrow(state, -1);
      if (step === 'press Home' || step === 'press End') return isName(state.focus) ? to(state, step === 'press Home' ? 'Design' : 'Color') : state;
      if (step === 'press Space' || step === 'press Enter') return isName(state.focus) ? toggle(state, state.focus) : state;
      if (step.startsWith('click ')) {
        const name = step.slice(6) as Name;
        return toggle(to(state, name), name);
      }
      return state;
    },
    view(body) {
      const active = body.ownerDocument.activeElement;
      return {
        focus: (!active || active === body ? 'page' : active.textContent!.trim()) as State['focus'],
        stop: body.querySelector('[role="group"] [tabindex="0"]')!.textContent!.trim() as Name,
        on: [...body.querySelectorAll('[aria-pressed="true"]')].map((element) => element.textContent!.trim()),
      };
    },
  };
};
const steps = [
  ...['Tab', 'Shift+Tab', 'ArrowRight', 'ArrowLeft', 'ArrowDown', 'ArrowUp', 'Home', 'End', 'Space', 'Enter'].map(press),
  click('Design', chip('Design')),
  click('Color', chip('Color')),
];
const several = (parts: readonly unknown[]) => ({
  component: 'chip-group',
  mount: () => mount(fixture(`multiple [defaultValue]="['Motion']"`, 'disabled'), parts),
  start: [press('Tab')],
  steps,
  model: modelOf(true, 'Motion', ['Motion']),
  invariants: COMMON,
});
const one = (parts: readonly unknown[]) => ({
  component: 'chip-group',
  mount: () => mount(fixture('', ''), parts),
  start: [press('Tab')],
  steps,
  model: modelOf(false, null, []),
  invariants: COMMON,
});

describe('ChipGroup rules: K4', { timeout: scaled(60_000) }, () => {
  it('K4: several choices: every reachable state agrees with the model, and a disabled chip never changes', async ({ task }) => {
    holds(task, await explore(several(imports)));
  });

  it('K4: one choice: every reachable state agrees with the model, and no two chips are selected', async ({ task }) => {
    holds(task, await explore(one(imports)));
  });

  it('catches a broken multiple: a ChipGroup that does not forward `multiple`', async ({ task }) => {
    const Broken = forkPart(ChipGroup, withoutInput(ToggleGroupPrimitive, 'multiple'));
    const result = await explore(several(swap(imports, ChipGroup, Broken)));
    catches(task, result, /reference model: the model expects \{[^}]*"on":\["Design","Motion"\]/);
  });

  it('catches a broken disabled chip: a Chip that does not forward `disabled`', async ({ task }) => {
    const Broken = forkPart(Chip, withoutInput(TogglePrimitive, 'disabled'));
    const result = await explore(several(swap(imports, Chip, Broken)));
    catches(task, result, /reference model: the model expects \{"focus":"Motion"[^}]*"on":\[[^\]]*"Motion"/);
  });
});
