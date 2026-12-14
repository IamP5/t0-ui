// K3 and K4 for toolbar.
//
// K3 property: for every combination of orientation, disabled and user class on the bar, of disabled
// on a group, of variant, size and user class on a button and a link, and of disabled,
// `focusableWhenDisabled` and user class on a button and an input, each part renders with its role,
// name, data-slot, the state attributes of that combination and every class of the nova style. The
// two parts for a control with a look of its own write no class. Harm: a button that draws as
// another variant, a disabled bar whose buttons still look and act enabled, a separator that runs
// along the bar, or a trigger whose classes fight those of the toolbar.
//
// K4 property: from the first render, every state the steps below can reach agrees with the
// reference model, and the invariants hold in each. Harm: an arrow key that does not move focus or
// that presses a toggle, a toolbar with two tab stops, Tab that does not leave it, or Tab that comes
// back to another item than the one that had focus last.
// K4 scope: one horizontal, looping toolbar with a toggle, a button, a disabled button, a disabled
// button that is not focusable, a group with a link and an empty read-only field, between two
// buttons, in jsdom, left to right. Not covered: `loop` off, a column, a menu, the caret of a field
// with text and a controller (see toolbar.spec.ts), right to left, and a disabled toolbar (K3 covers
// its first render).
import {
  Toolbar as ToolbarPrimitive,
  ToolbarButton as ToolbarButtonPrimitive,
  ToolbarGroup as ToolbarGroupPrimitive,
} from '@ui-sdk/angular/toolbar';
import { buttonVariants, type ButtonSize, type ButtonVariant } from '@/components/ui/button/button';
import { Toggle } from '@/components/ui/toggle/toggle';
import { cn, override } from '@/lib/utils';
import { click, explore, press, type Model } from '../../../testing/explore';
import { COMMON } from '../../../testing/invariants';
import { attrs, forkPart, mount, swap, withHost, withoutInput } from '../../../testing/mount';
import { catches, holds } from '../../../testing/rule';
import { scaled } from '../../../testing/timeouts';
import { allOf, checkVariants, type Combination, type PartContract } from '../../../testing/variants';
import {
  Toolbar,
  ToolbarButton,
  ToolbarField,
  ToolbarGroup,
  ToolbarInput,
  ToolbarItem,
  ToolbarLink,
  ToolbarSeparator,
} from './toolbar';

const imports = [Toolbar, ToolbarButton, ToolbarField, ToolbarGroup, ToolbarInput, ToolbarItem, ToolbarLink, ToolbarSeparator];
const flag = (on: boolean | undefined) => (on ? '' : null);
const aria = (on: boolean | undefined) => (on ? 'true' : null);

// ---- K3 ----------------------------------------------------------------------------------

const BAR = 'rounded-lg border p-[3px] flex w-fit items-center gap-1 data-[orientation=vertical]:flex-col';
const GROUP = 'flex items-center gap-[inherit] data-[orientation=vertical]:flex-col';
const SEPARATOR =
  'shrink-0 self-stretch bg-border data-[orientation=horizontal]:mx-1 data-[orientation=horizontal]:h-px data-[orientation=vertical]:my-1 data-[orientation=vertical]:w-px';
// The field has the classes of t0Input, less those of its height, its corners and its width.
const INPUT =
  'h-7 rounded-[min(var(--radius-md),12px)] w-40 min-w-0 border border-input bg-transparent px-2.5 outline-none placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-3 data-disabled:cursor-not-allowed data-disabled:opacity-50';
const HOVER = 'data-[variant=default]:hover:bg-primary';

const barAxes = {
  orientation: [undefined, 'horizontal', 'vertical'],
  disabled: [false, true],
  groupDisabled: [false, true],
  userClass: [undefined, 'border-0'],
} as const;
type BarInputs = Combination<typeof barAxes>;
const barTemplate = ({ orientation, disabled, groupDisabled, userClass }: BarInputs) =>
  `<div t0Toolbar aria-label="Edit" ${attrs({ orientation, disabled, class: userClass })}>
    <button t0ToolbarButton>Cut</button>
    <div t0ToolbarSeparator></div>
    <div t0ToolbarGroup aria-label="History" ${attrs({ disabled: groupDisabled })}><button t0ToolbarButton>Undo</button></div>
  </div>`;
const barParts = ({ orientation = 'horizontal', disabled, groupDisabled, userClass }: BarInputs): PartContract[] => [
  {
    part: 'Toolbar',
    selector: '[data-slot="toolbar"]',
    role: 'toolbar',
    name: 'Edit',
    slot: 'toolbar',
    attributes: { 'data-orientation': orientation, 'aria-orientation': orientation, 'data-disabled': flag(disabled) },
    classes: override(BAR, userClass).split(' '),
    absent: userClass ? ['border'] : [],
  },
  {
    part: 'ToolbarSeparator',
    selector: '[data-slot="toolbar-separator"]',
    role: 'separator',
    slot: 'toolbar-separator',
    attributes: { 'data-orientation': orientation === 'vertical' ? 'horizontal' : 'vertical' },
    classes: SEPARATOR.split(' '),
  },
  {
    part: 'ToolbarGroup',
    selector: '[data-slot="toolbar-group"]',
    role: 'group',
    name: 'History',
    slot: 'toolbar-group',
    attributes: { 'data-orientation': orientation, 'data-disabled': flag(disabled || groupDisabled) },
    classes: GROUP.split(' '),
  },
  ...[
    { name: 'Cut', off: disabled },
    { name: 'Undo', off: disabled || groupDisabled },
  ].map(
    ({ name, off }): PartContract => ({
      part: `ToolbarButton ${name}`,
      selector: name === 'Cut' ? '[data-slot="toolbar"] > button' : '[data-slot="toolbar-group"] > button',
      role: 'button',
      name,
      slot: 'toolbar-button',
      attributes: { 'data-orientation': orientation, 'aria-disabled': aria(off), 'data-disabled': flag(off), disabled: null },
    }),
  ),
];

const lookAxes = {
  variant: [undefined, ...allOf<ButtonVariant>()(['default', 'secondary', 'outline', 'ghost', 'destructive', 'link'])],
  size: [undefined, ...allOf<ButtonSize>()(['default', 'xs', 'sm', 'lg', 'icon', 'icon-xs', 'icon-sm', 'icon-lg'])],
  userClass: [undefined, 'rounded-full'],
} as const;
type LookInputs = Combination<typeof lookAxes>;
const lookTemplate = ({ variant, size, userClass }: LookInputs) =>
  `<div t0Toolbar aria-label="Edit">
    <button t0ToolbarButton ${attrs({ variant, size, class: userClass })}>Cut</button>
    <a t0ToolbarLink href="#" ${attrs({ variant, size, class: userClass })}>Help</a>
  </div>`;
const lookParts = ({ variant = 'ghost', size = 'sm', userClass }: LookInputs): PartContract[] =>
  ([['ToolbarButton', 'toolbar-button', 'button', 'Cut'], ['ToolbarLink', 'toolbar-link', 'link', 'Help']] as const).map(([part, slot, role, name]) => ({
    part,
    selector: `[data-slot="${slot}"]`,
    role,
    name,
    slot,
    attributes: { 'data-variant': variant, 'data-size': size },
    classes: override(cn(buttonVariants({ variant, size }), HOVER), userClass).split(' '),
    absent: userClass ? ['rounded-lg'] : [],
  }));

const itemAxes = {
  disabled: [false, true],
  focusableWhenDisabled: [undefined, false, true],
  userClass: [undefined, 'w-64'],
} as const;
type ItemInputs = Combination<typeof itemAxes>;
const itemTemplate = (inputs: ItemInputs) => {
  const state = attrs({ disabled: inputs.disabled, focusableWhenDisabled: inputs.focusableWhenDisabled });
  return `<div t0Toolbar aria-label="Edit">
    <button t0ToolbarButton ${state}>Cut</button>
    <input t0ToolbarInput aria-label="Find" ${state} ${attrs({ class: inputs.userClass })} />
    <button t0ToolbarItem ${state}>Bare</button>
    <input t0ToolbarField aria-label="Bare field" ${state} />
  </div>`;
};
const itemParts = ({ disabled, focusableWhenDisabled = true, userClass }: ItemInputs): PartContract[] => {
  const attributes = {
    'data-disabled': flag(disabled),
    'aria-disabled': aria(disabled && focusableWhenDisabled),
    disabled: flag(disabled && !focusableWhenDisabled),
  };
  const look = { classes: override(INPUT, userClass).split(' '), absent: ['w-full', 'h-8', 'rounded-lg', ...(userClass ? ['w-40'] : [])] };
  return [
    { part: 'ToolbarButton', selector: 'button:first-child', role: 'button', name: 'Cut', slot: 'toolbar-button', attributes },
    { part: 'ToolbarInput', selector: '[aria-label="Find"]', role: 'textbox', name: 'Find', slot: 'toolbar-input', attributes, ...look },
    { part: 'ToolbarItem', selector: '[t0ToolbarItem]', role: 'button', name: 'Bare', slot: 'toolbar-button', attributes: { ...attributes, class: null } },
    { part: 'ToolbarField', selector: '[t0ToolbarField]', role: 'textbox', name: 'Bare field', slot: 'toolbar-input', attributes: { ...attributes, class: null } },
  ];
};

const barRule = { component: 'toolbar', axes: barAxes, template: barTemplate, parts: barParts };
const lookRule = { component: 'toolbar', axes: lookAxes, template: lookTemplate, parts: lookParts };
const itemRule = { component: 'toolbar', axes: itemAxes, template: itemTemplate, parts: itemParts };

describe('Toolbar rules: K3', { timeout: scaled(30_000) }, () => {
  it('K3: the bar, a group and a separator hold their contract for every orientation and disabled state', async ({ task }) => {
    holds(task, await checkVariants({ ...barRule, imports }));
  });

  it('K3: a button and a link hold their contract for every variant, size and user class', async ({ task }) => {
    holds(task, await checkVariants({ ...lookRule, imports }));
  });

  it('K3: each item holds its contract for every way to disable it, and the two bare parts write no class', async ({ task }) => {
    holds(task, await checkVariants({ ...itemRule, imports }));
  });

  it('catches a broken orientation input: a Toolbar that does not forward `orientation`', async ({ task }) => {
    const Broken = forkPart(Toolbar, withoutInput(ToolbarPrimitive, 'orientation'));
    const result = await checkVariants({ ...barRule, imports: swap(imports, Toolbar, Broken) });
    catches(task, result, /data-orientation is "horizontal", expected "vertical"/);
  });

  it('catches a broken disabled input: a ToolbarGroup that does not forward `disabled`', async ({ task }) => {
    const Broken = forkPart(ToolbarGroup, withoutInput(ToolbarGroupPrimitive, 'disabled'));
    const result = await checkVariants({ ...barRule, imports: swap(imports, ToolbarGroup, Broken) });
    catches(task, result, /groupDisabled=true.*data-disabled is null, expected ""/);
  });

  it('catches a broken class binding: a ToolbarButton that does not bind its classes to the host', async ({ task }) => {
    const Broken = forkPart(ToolbarButton, withHost('[class]', undefined));
    const result = await checkVariants({ ...lookRule, imports: swap(imports, ToolbarButton, Broken) });
    catches(task, result, /ToolbarButton .*lacks the class h-7/);
  });
});

// ---- K4 ----------------------------------------------------------------------------------

const fixture = `
  <button>Before</button>
  <div t0Toolbar aria-label="Editor">
    <button t0Toggle>Bold</button>
    <button t0ToolbarButton>Save</button>
    <button t0ToolbarButton disabled>Archive</button>
    <button t0ToolbarButton disabled [focusableWhenDisabled]="false">Delete</button>
    <div t0ToolbarSeparator></div>
    <div t0ToolbarGroup aria-label="More"><a t0ToolbarLink href="#help">Help</a></div>
    <input t0ToolbarInput aria-label="Find" readonly />
  </div>
  <button>After</button>`;

// The reference model, from the WAI-ARIA toolbar pattern and ui-sdk's toolbar page. The toolbar is
// one tab stop: the item that had focus last, or the first one. Left and Right move between the items
// and wrap, and Up and Down do nothing. A disabled item takes focus unless it says otherwise. Home
// and End go to the ends, but stay in a field, whose caret they move. Space and Enter press the
// toggle that has focus, and moving never does.
const ITEMS = ['Bold', 'Save', 'Archive', 'Help', 'Find'] as const;
type Item = (typeof ITEMS)[number];
interface State {
  readonly focus: 'page' | 'Before' | Item | 'After';
  readonly stop: Item;
  readonly bold: boolean;
}
const isItem = (focus: string): focus is Item => (ITEMS as readonly string[]).includes(focus);
const to = (state: State, focus: State['focus']): State => ({ ...state, focus, stop: isItem(focus) ? focus : state.stop });
const tab = (state: State, by: 1 | -1): State => {
  const stops: State['focus'][] = ['Before', state.stop, 'After'];
  if (state.focus === 'page') return to(state, by === 1 ? 'Before' : 'After');
  return to(state, stops[(isItem(state.focus) ? 1 : stops.indexOf(state.focus)) + by] ?? 'page');
};
const arrow = (state: State, by: 1 | -1): State =>
  isItem(state.focus) ? to(state, ITEMS[(ITEMS.indexOf(state.focus) + by + ITEMS.length) % ITEMS.length]!) : state;
const nameOf = (element: Element | null | undefined) => element?.getAttribute('aria-label') ?? element?.textContent?.trim() ?? '';
const named = (name: string) => (body: HTMLElement) => [...body.querySelectorAll('button')].find((element) => nameOf(element) === name);

const model: Model<State> = {
  initial: { focus: 'Before', stop: 'Bold', bold: false },
  next(state, step) {
    if (step === 'press Tab') return tab(state, 1);
    if (step === 'press Shift+Tab') return tab(state, -1);
    if (step === 'press ArrowRight') return arrow(state, 1);
    if (step === 'press ArrowLeft') return arrow(state, -1);
    if (step === 'press Home' || step === 'press End') {
      if (!isItem(state.focus) || state.focus === 'Find') return state;
      return to(state, step === 'press Home' ? 'Bold' : 'Find');
    }
    if (step === 'press Space' || step === 'press Enter') return state.focus === 'Bold' ? { ...state, bold: !state.bold } : state;
    if (step === 'click Save') return to(state, 'Save');
    if (step === 'click Bold') return { ...to(state, 'Bold'), bold: !state.bold };
    return state;
  },
  view(body) {
    const active = body.ownerDocument.activeElement;
    const stop = body.querySelector('[role="toolbar"] [tabindex="0"]');
    return {
      focus: (!active || active === body ? 'page' : nameOf(active)) as State['focus'],
      stop: nameOf(stop) as Item,
      bold: named('Bold')(body)?.getAttribute('aria-pressed') === 'true',
    };
  },
};

const exploration = (parts: readonly unknown[]) => ({
  component: 'toolbar',
  mount: () => mount(fixture, [...parts, Toggle]),
  start: [press('Tab')],
  steps: [
    ...['Tab', 'Shift+Tab', 'ArrowRight', 'ArrowLeft', 'ArrowDown', 'ArrowUp', 'Home', 'End', 'Space', 'Enter'].map(press),
    click('Save', named('Save')),
    click('Bold', named('Bold')),
  ],
  model,
  invariants: COMMON,
});

describe('Toolbar rules: K4', { timeout: scaled(60_000) }, () => {
  it('K4: every reachable state agrees with the model and keeps the focus and ARIA invariants', async ({ task }) => {
    holds(task, await explore(exploration(imports)));
  });

  it('catches a broken disabled button: a ToolbarButton that does not forward `focusableWhenDisabled`', async ({ task }) => {
    const Broken = forkPart(ToolbarButton, withoutInput(ToolbarButtonPrimitive, 'focusableWhenDisabled'));
    const result = await explore(exploration(swap(imports, ToolbarButton, Broken)));
    catches(task, result, /reference model: the model expects \{"focus":"Help".*the page shows \{"focus":"Delete"/);
  });
});
