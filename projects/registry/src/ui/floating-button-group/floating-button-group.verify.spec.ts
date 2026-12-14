// K3 and K4 for floating-button-group.
//
// K3 property: for every combination of orientation, side, open, disabled and user class on the bar,
// and of variant, size, disabled, `focusableWhenDisabled` and user class on an item, each part renders
// with its role, name, data-slot, the state attributes of that combination and every class of the nova
// style. Harm: a closed bar that a person can see or tab to, a bar that comes in from another side than
// asked for, a separator that runs along the bar, or an item that draws as another variant.
//
// K4 property: from the first render, every state the steps below can reach agrees with the reference
// model, and the invariants hold in each. Harm: a bar that stays after it is told to go, focus that is
// lost when the bar goes with it inside, an arrow key that does not move, or Tab that stops at a
// hidden bar.
// K4 scope: one horizontal bar in jsdom, left to right, between the button that opens it and another
// button. It has an item that does nothing, a disabled one, and one that closes the bar. jsdom runs no
// transition, so an exit is over after two frames, which the model waits for. Not covered: a column, a
// controller, a press in the bar while nothing has focus, focus whose origin is gone (see floating-button-group.spec.ts), and the motion, which
// verification/motion/floating-button-group.test.ts measures.
import { signal } from '@angular/core';
import {
  Toolbar as ToolbarPrimitive,
  ToolbarButton as ToolbarButtonPrimitive,
} from '@ui-sdk/angular/toolbar';
import { buttonVariants, type ButtonSize, type ButtonVariant } from '@/components/ui/button/button';
import { cn, override } from '@/lib/utils';
import { click, explore, press, type Model } from '../../../testing/explore';
import { COMMON } from '../../../testing/invariants';
import { attrs, forkPart, mount, swap, withHost, withoutInput } from '../../../testing/mount';
import { catches, holds } from '../../../testing/rule';
import { scaled } from '../../../testing/timeouts';
import { allOf, checkVariants, type Combination, type PartContract } from '../../../testing/variants';
import {
  FloatingButtonGroup,
  FloatingButtonGroupItem,
  FloatingButtonGroupSeparator,
  type FloatingButtonGroupSide,
} from './floating-button-group';

const imports = [FloatingButtonGroup, FloatingButtonGroupItem, FloatingButtonGroupSeparator];
const flag = (on: boolean | undefined) => (on ? '' : null);
const aria = (on: boolean | undefined) => (on ? 'true' : null);

// ---- K3 ----------------------------------------------------------------------------------

const BAR =
  'bg-popover text-popover-foreground ring-foreground/10 text-sm shadow-md ring-1 p-1 rounded-xl flex w-fit max-w-full items-center gap-1 overflow-x-auto scrollbar-none whitespace-nowrap motion-presence motion-fade motion-slide data-[orientation=vertical]:flex-col data-[side=bottom]:motion-slide-from-bottom data-[side=end]:motion-slide-from-end data-[side=start]:motion-slide-from-start data-[side=top]:motion-slide-from-top';
const SEPARATOR =
  'shrink-0 self-stretch bg-border data-[orientation=horizontal]:mx-1 data-[orientation=horizontal]:h-px data-[orientation=vertical]:my-1 data-[orientation=vertical]:w-px';
const HOVER = 'data-[variant=default]:hover:bg-primary';

const barAxes = {
  orientation: [undefined, 'horizontal', 'vertical'],
  side: [undefined, ...allOf<FloatingButtonGroupSide>()(['top', 'bottom', 'start', 'end'])],
  open: [undefined, true, false],
  disabled: [false, true],
  userClass: [undefined, 'shadow-none'],
} as const;
type BarInputs = Combination<typeof barAxes>;
const barTemplate = ({ orientation, side, open, disabled, userClass }: BarInputs) =>
  `<div t0FloatingButtonGroup aria-label="Selection" ${attrs({ orientation, side, disabled, class: userClass })} ${open === undefined ? '' : `[open]="${open}"`}>
    <button t0FloatingButtonGroupItem>Archive</button>
    <div t0FloatingButtonGroupSeparator></div>
  </div>`;
const barParts = ({ orientation = 'horizontal', side = 'bottom', open = true, disabled, userClass }: BarInputs): PartContract[] => [
  {
    part: 'FloatingButtonGroup',
    selector: '[data-slot="toolbar"]',
    ...(open ? { role: 'toolbar', name: 'Selection' } : {}),
    slot: 'toolbar',
    attributes: {
      'data-orientation': orientation,
      'aria-orientation': orientation,
      'data-side': side,
      'data-disabled': flag(disabled),
      hidden: flag(!open),
    },
    classes: override(BAR, userClass).split(' '),
    absent: userClass ? ['shadow-md'] : [],
  },
  {
    part: 'FloatingButtonGroupSeparator',
    selector: '[data-slot="toolbar-separator"]',
    ...(open ? { role: 'separator' } : {}),
    slot: 'toolbar-separator',
    attributes: { 'data-orientation': orientation === 'vertical' ? 'horizontal' : 'vertical' },
    classes: SEPARATOR.split(' '),
  },
];

const itemAxes = {
  variant: [undefined, ...allOf<ButtonVariant>()(['default', 'secondary', 'outline', 'ghost', 'destructive', 'link'])],
  size: [undefined, ...allOf<ButtonSize>()(['default', 'xs', 'sm', 'lg', 'icon', 'icon-xs', 'icon-sm', 'icon-lg'])],
  disabled: [false, true],
  focusableWhenDisabled: [undefined, false, true],
  userClass: [undefined, 'rounded-full'],
} as const;
type ItemInputs = Combination<typeof itemAxes>;
const itemTemplate = ({ variant, size, disabled, focusableWhenDisabled, userClass }: ItemInputs) =>
  `<div t0FloatingButtonGroup aria-label="Selection">
    <button t0FloatingButtonGroupItem ${attrs({ variant, size, disabled, focusableWhenDisabled, class: userClass })}>Archive</button>
  </div>`;
const itemParts = ({ variant = 'ghost', size = 'sm', disabled, focusableWhenDisabled = true, userClass }: ItemInputs): PartContract[] => [
  {
    part: 'FloatingButtonGroupItem',
    selector: '[data-slot="toolbar-button"]',
    role: 'button',
    name: 'Archive',
    slot: 'toolbar-button',
    attributes: {
      'data-variant': variant,
      'data-size': size,
      'data-disabled': flag(disabled),
      'aria-disabled': aria(disabled && focusableWhenDisabled),
      disabled: flag(disabled && !focusableWhenDisabled),
    },
    classes: override(cn(buttonVariants({ variant, size }), HOVER), userClass).split(' '),
    absent: userClass ? ['rounded-lg'] : [],
  },
];

const barRule = { component: 'floating-button-group', axes: barAxes, template: barTemplate, parts: barParts };
const itemRule = { component: 'floating-button-group', axes: itemAxes, template: itemTemplate, parts: itemParts };

describe('FloatingButtonGroup rules: K3', { timeout: scaled(30_000) }, () => {
  it('K3: the bar and a separator hold their contract for every orientation, side and state', async ({ task }) => {
    holds(task, await checkVariants({ ...barRule, imports }));
  });

  it('K3: an item holds its contract for every variant, size, disabled state and user class', async ({ task }) => {
    holds(task, await checkVariants({ ...itemRule, imports }));
  });

  it('catches a broken open input: a FloatingButtonGroup that does not hide', async ({ task }) => {
    const Broken = forkPart(FloatingButtonGroup, withHost('[hidden]', undefined));
    const result = await checkVariants({ ...barRule, imports: swap(imports, FloatingButtonGroup, Broken) });
    catches(task, result, /open=false.*hidden is null, expected ""/);
  });

  it('catches a broken orientation input: a FloatingButtonGroup that does not forward `orientation`', async ({ task }) => {
    const Broken = forkPart(FloatingButtonGroup, withoutInput(ToolbarPrimitive, 'orientation'));
    const result = await checkVariants({ ...barRule, imports: swap(imports, FloatingButtonGroup, Broken) });
    catches(task, result, /data-orientation is "horizontal", expected "vertical"/);
  });

  it('catches a broken disabled item: a FloatingButtonGroupItem that does not forward `disabled`', async ({ task }) => {
    const Broken = forkPart(FloatingButtonGroupItem, withoutInput(ToolbarButtonPrimitive, 'disabled'));
    const result = await checkVariants({ ...itemRule, imports: swap(imports, FloatingButtonGroupItem, Broken) });
    catches(task, result, /data-disabled is null, expected ""/);
  });

  it('catches a broken class binding: a FloatingButtonGroupItem that does not bind its classes to the host', async ({ task }) => {
    const Broken = forkPart(FloatingButtonGroupItem, withHost('[class]', undefined));
    const result = await checkVariants({ ...itemRule, imports: swap(imports, FloatingButtonGroupItem, Broken) });
    catches(task, result, /FloatingButtonGroupItem .*lacks the class h-7/);
  });
});

// ---- K4 ----------------------------------------------------------------------------------

// The reference model, from the WAI-ARIA toolbar pattern, ui-sdk's toolbar page and the docs of
// `open`. An open bar is one tab stop: the item that had focus last, or the first one. Left and Right
// move between the items and wrap, Home and End go to the ends, and a disabled item takes focus. A
// closed bar is no tab stop. Focus that is in the bar when it closes goes back to the element it
// came from. Every step into the bar starts at one of the two buttons, so that is the one of them
// that had focus last, which the fixture writes down.
const ITEMS = ['Star', 'Locked', 'Close'] as const;
type Item = (typeof ITEMS)[number];
interface State {
  readonly focus: 'page' | 'Open' | Item | 'After';
  readonly open: boolean;
  readonly stop: Item;
  /** The button outside the bar that had focus last. */
  readonly from: '' | 'Open' | 'After';
}
const isItem = (focus: string): focus is Item => (ITEMS as readonly string[]).includes(focus);
const to = (state: State, focus: State['focus']): State => ({
  ...state,
  focus,
  stop: isItem(focus) ? focus : state.stop,
  from: focus === 'Open' || focus === 'After' ? focus : state.from,
});
const tab = (state: State, by: 1 | -1): State => {
  if (state.focus === 'page') return to(state, by === 1 ? 'Open' : 'After');
  const stops: State['focus'][] = state.open ? ['Open', state.stop, 'After'] : ['Open', 'After'];
  return to(state, stops[(isItem(state.focus) ? 1 : stops.indexOf(state.focus)) + by] ?? 'page');
};
const arrow = (state: State, by: 1 | -1): State =>
  isItem(state.focus) ? to(state, ITEMS[(ITEMS.indexOf(state.focus) + by + ITEMS.length) % ITEMS.length]!) : state;
const act = (state: State): State => {
  if (state.focus === 'Open') return { ...state, open: true };
  if (state.focus === 'Close') return { ...to(state, state.from || 'page'), open: false };
  return state;
};
const named = (name: string) => (body: HTMLElement) => [...body.querySelectorAll('button')].find((element) => element.textContent === name);

const model: Model<State> = {
  initial: { focus: 'page', open: false, stop: 'Star', from: '' },
  next(state, step) {
    if (step === 'press Tab') return tab(state, 1);
    if (step === 'press Shift+Tab') return tab(state, -1);
    if (step === 'press ArrowRight') return arrow(state, 1);
    if (step === 'press ArrowLeft') return arrow(state, -1);
    if (step === 'press Home' || step === 'press End') return isItem(state.focus) ? to(state, step === 'press Home' ? 'Star' : 'Close') : state;
    if (step === 'press Space' || step === 'press Enter') return act(state);
    if (step === 'click Open') return act(to(state, 'Open'));
    if (step === 'click Star') return state.open ? to(state, 'Star') : state;
    return state;
  },
  view(body) {
    const active = body.ownerDocument.activeElement;
    const bar = body.querySelector<HTMLElement>('[role="toolbar"]')!;
    return {
      focus: (!active || active === body ? 'page' : active.localName === 'button' ? active.textContent : active.localName) as State['focus'],
      open: !bar.hidden,
      stop: bar.querySelector('[tabindex="0"]')!.textContent as Item,
      from: bar.parentElement!.dataset['from'] as State['from'],
    };
  },
};

const fixture = `
  <div [attr.data-from]="from()">
    <button (focus)="from.set('Open')" (click)="open.set(true)">Open</button>
    <div t0FloatingButtonGroup [open]="open()" aria-label="Selection">
      <button t0FloatingButtonGroupItem>Star</button>
      <button t0FloatingButtonGroupItem disabled>Locked</button>
      <div t0FloatingButtonGroupSeparator></div>
      <button t0FloatingButtonGroupItem (click)="open.set(false)">Close</button>
    </div>
    <button (focus)="from.set('After')">After</button>
  </div>`;
// A click into the bar while nothing has focus comes from no element.
const fromButton = (name: string) => (body: HTMLElement) => (body.ownerDocument.activeElement === body ? undefined : named(name)(body));
const exploration = (parts: readonly unknown[]) => ({
  component: 'floating-button-group',
  mount: () => mount(fixture, parts, { open: signal(false), from: signal('') }),
  steps: [
    ...['Tab', 'Shift+Tab', 'ArrowRight', 'ArrowLeft', 'ArrowDown', 'ArrowUp', 'Home', 'End', 'Space', 'Enter'].map(press),
    click('Open', named('Open')),
    click('Star', fromButton('Star')),
  ],
  model,
  invariants: COMMON,
});

describe('FloatingButtonGroup rules: K4', { timeout: scaled(60_000) }, () => {
  it('K4: every reachable state agrees with the model and keeps the focus and ARIA invariants', async ({ task }) => {
    holds(task, await explore(exploration(imports)));
  });

  it('catches a broken return of focus: a FloatingButtonGroup that does not keep where focus came from', async ({ task }) => {
    const Broken = forkPart(FloatingButtonGroup, withHost('(focusin)', undefined));
    const result = await explore(exploration(swap(imports, FloatingButtonGroup, Broken)));
    catches(task, result, /reference model: the model expects \{"focus":"(Open|After)","open":false.*the page shows \{"focus":"div"/);
  });
});
