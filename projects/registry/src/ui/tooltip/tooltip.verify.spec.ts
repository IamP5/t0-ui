// K3 and K4 for tooltip.
//
// K3 property: for every combination of each part's finite inputs, the part renders with its role,
// name, data-slot, attributes and classes. Harm: a tooltip that does not name or describe its
// trigger, one that opens on the wrong side, or a user class that does not win.
//
// K4 property: from the first render, every state the steps below can reach agrees with the
// reference model `model`, and the invariants hold in each. Harm: a tooltip that stays open after
// the pointer and focus left, one that never opens for a keyboard user, or one Escape cannot close.
// K4 scope: one tooltip with the default delays on a text button, between two page buttons, in
// jsdom. Not covered: a bound `delay` or `closeDelay` (tooltip.spec.ts tests `delay`),
// `toggleable`, `closeOnPress="false"`, `disabled`, a controlled `open`, a controller, several
// tooltips that group, touch, placement and the arrow.
import { Tooltip as TooltipPrimitive, TooltipContent as TooltipContentPrimitive, TooltipTrigger as TooltipTriggerPrimitive } from '@ui-sdk/angular/tooltip';
import type { TooltipContentProps } from '@ui-sdk/angular/tooltip';
import { explore, press, wait, type Model, type Step } from '../../../testing/explore';
import { COMMON, isHidden, type Invariant } from '../../../testing/invariants';
import { attrs, forkPart, mount, swap, withHost, withoutHostDirective, withoutInput, withoutOutput } from '../../../testing/mount';
import { catches, holds } from '../../../testing/rule';
import { allOf, checkVariants, type Combination, type PartContract } from '../../../testing/variants';
import { Tooltip, TooltipContent, TooltipTrigger } from './tooltip';

const imports = [Tooltip, TooltipContent, TooltipTrigger];
const TIP = 'Anyone with the link can view';

// ---- K3 ----------------------------------------------------------------------------------

// The root's inputs that show in the first render. `open` and `defaultOpen` are one axis, because
// ui-sdk refuses a tooltip that is given both. `disabled` and `toggleable` are listed because
// neither may change the first render: `disabled` stops a tooltip from opening, not one that
// starts open.
const STARTS = {
  'open=true': { open: true },
  'open=false': { open: false },
  'defaultOpen=true': { defaultOpen: true },
  'defaultOpen=false': { defaultOpen: false },
} as const;
const rootAxes = {
  type: [undefined, 'label', 'description'],
  starts: [undefined, 'open=true', 'open=false', 'defaultOpen=true', 'defaultOpen=false'],
  disabled: [undefined, true],
  toggleable: [undefined, true],
  shortcut: [undefined, 'mod+s'],
} as const;
type Root = Combination<typeof rootAxes>;
const rootTemplate = ({ type, starts, disabled, toggleable, shortcut }: Root) => `
  <ng-container t0Tooltip ${attrs({ type, ...(starts && STARTS[starts]), disabled, toggleable, shortcut })}>
    <button t0TooltipTrigger>Share</button>
    <div t0TooltipContent id="tip">${TIP}</div>
  </ng-container>`;
const rootParts = ({ type, starts, shortcut }: Root): PartContract[] => {
  const shown = starts === 'open=true' || starts === 'defaultOpen=true';
  // A trigger with text of its own is described by the tooltip, unless `type` says it is named by it.
  const names = type === 'label';
  return [
    {
      part: 'TooltipTrigger',
      selector: '[data-slot="tooltip-trigger"]',
      role: 'button',
      name: names ? TIP : 'Share',
      slot: 'tooltip-trigger',
      attributes: {
        type: 'button',
        'aria-labelledby': names ? 'tip' : null,
        'aria-describedby': names ? null : 'tip',
        // jsdom is not an Apple platform, so `mod` is Control.
        'aria-keyshortcuts': shortcut ? 'Control+S' : null,
      },
    },
    {
      part: 'TooltipContent',
      selector: '[data-slot="tooltip-content"]',
      // A closed tooltip stays in the page, hidden, so its trigger can point at it. A hidden
      // element has no role to query, so the closed contract reads the attribute.
      ...(shown ? { role: 'tooltip' } : {}),
      slot: 'tooltip-content',
      attributes: {
        role: 'tooltip',
        id: 'tip',
        hidden: shown ? null : '',
        'data-open': shown ? '' : null,
        'data-closed': shown ? null : '',
      },
    },
  ];
};

type Side = NonNullable<TooltipContentProps['side']>;
type Align = NonNullable<TooltipContentProps['align']>;
// `data-side` is where the tooltip landed, as a physical side. The fixture reads left to right.
const LANDS: Readonly<Record<Side, string>> = {
  top: 'top',
  bottom: 'bottom',
  left: 'left',
  right: 'right',
  start: 'left',
  end: 'right',
  'inline-start': 'left',
  'inline-end': 'right',
};
const contentAxes = {
  side: [undefined, ...allOf<Side>()(['top', 'bottom', 'left', 'right', 'start', 'end', 'inline-start', 'inline-end'])],
  align: [undefined, ...allOf<Align>()(['start', 'center', 'end'])],
  userClass: [undefined, 'px-2'],
} as const;
type Content = Combination<typeof contentAxes>;
const contentTemplate = ({ side, align, userClass }: Content) => `
  <ng-container t0Tooltip defaultOpen>
    <button t0TooltipTrigger>Share</button>
    <div t0TooltipContent ${attrs({ side, align, class: userClass })}>${TIP}</div>
  </ng-container>`;
const contentParts = ({ side, align, userClass }: Content): PartContract[] => {
  // shadcn's defaults: above the trigger, centered.
  const placed = { 'data-side': LANDS[side ?? 'top'], 'data-align': align ?? 'center' };
  return [
    {
      part: 'TooltipContent',
      selector: '[data-slot="tooltip-content"]',
      role: 'tooltip',
      slot: 'tooltip-content',
      attributes: placed,
      classes: [
        'motion-effects', 'motion-zoom', 'motion-slide', 'inline-flex', 'w-fit', 'max-w-xs', 'items-center', 'gap-1.5',
        'rounded-md', 'bg-foreground', 'py-1.5', 'text-xs', 'text-background', 'has-data-[slot=kbd]:pr-1.5',
        '**:data-[slot=kbd]:relative', '**:data-[slot=kbd]:isolate', '**:data-[slot=kbd]:z-50', '**:data-[slot=kbd]:rounded-sm',
        userClass ?? 'px-3',
      ],
      absent: userClass ? ['px-3'] : [],
    },
    {
      // TooltipContent draws the arrow itself, as shadcn's does.
      part: 'TooltipArrow',
      selector: '[data-slot="tooltip-content"] > [data-slot="tooltip-arrow"]',
      slot: 'tooltip-arrow',
      attributes: { ...placed, 'aria-hidden': 'true' },
      classes: [
        'size-2.5', 'translate-y-[calc(-50%-2px)]', 'rotate-45', 'rounded-[2px]', 'bg-foreground', 'fill-foreground',
        'data-[side=bottom]:top-1', 'data-[side=left]:top-1/2!', 'data-[side=left]:-right-1', 'data-[side=left]:-translate-y-1/2',
        'data-[side=right]:top-1/2!', 'data-[side=right]:-left-1', 'data-[side=right]:-translate-y-1/2', 'data-[side=top]:-bottom-2.5',
      ],
    },
  ];
};

describe('Tooltip rules: K3', () => {
  it('K3: the trigger and the content hold their contract for every combination of the root inputs', async ({ task }) => {
    holds(task, await checkVariants({ component: 'tooltip', axes: rootAxes, imports, template: rootTemplate, parts: rootParts }));
  });

  it('K3: TooltipContent and its arrow hold their contract for every side, align and user class', async ({ task }) => {
    holds(task, await checkVariants({ component: 'tooltip', axes: contentAxes, imports, template: contentTemplate, parts: contentParts }));
  });

  it('catches a broken class binding: a TooltipContent that does not bind its classes to the host', async ({ task }) => {
    const Broken = forkPart(TooltipContent, withHost('[class]', undefined));
    const result = await checkVariants({
      component: 'tooltip',
      axes: contentAxes,
      imports: swap(imports, TooltipContent, Broken),
      template: contentTemplate,
      parts: contentParts,
    });
    catches(task, result, /TooltipContent .*lacks the class bg-foreground/);
  });

  it('catches a broken side: a TooltipContent that does not forward `side`', async ({ task }) => {
    const Broken = forkPart(TooltipContent, withoutInput(TooltipContentPrimitive, 'side'));
    const result = await checkVariants({
      component: 'tooltip',
      axes: contentAxes,
      imports: swap(imports, TooltipContent, Broken),
      template: contentTemplate,
      parts: contentParts,
    });
    catches(task, result, /TooltipArrow \[side=left, .*data-side is "top", expected "left"/);
  });

  it('catches a broken type: a Tooltip that does not forward `type`', async ({ task }) => {
    const Broken = forkPart(Tooltip, withoutInput(TooltipPrimitive, 'type'));
    const result = await checkVariants({
      component: 'tooltip',
      axes: rootAxes,
      imports: swap(imports, Tooltip, Broken),
      template: rootTemplate,
      parts: rootParts,
    });
    catches(task, result, /TooltipTrigger \[type=label, .*aria-labelledby is null, expected "tip"/);
  });
});

// ---- K4 ----------------------------------------------------------------------------------

// The fixture shows the reason `(beforeOpenChange)` gave for the last open, so the model can tell
// a tooltip the pointer opened from one keyboard focus opened. They close differently.
const fixture = `
  <button>Before</button>
  <ng-container t0Tooltip (beforeOpenChange)="reason = $event.value ? $event.reason : ''">
    <button t0TooltipTrigger>Share</button>
    <div t0TooltipContent>${TIP}</div>
  </ng-container>
  <button>After</button>
  <i id="reason" hidden>{{ reason }}</i>`;

const trigger = (body: HTMLElement) => body.querySelector('[data-slot="tooltip-trigger"]');
const content = (body: HTMLElement) => body.querySelector('[data-slot="tooltip-content"]');
const isOpen = (body: HTMLElement) => {
  const tooltip = content(body);
  return !!tooltip && !isHidden(tooltip);
};

// jsdom has no layout: every box is empty and sits at the origin. ui-sdk keeps a tooltip open
// while the pointer is inside the area that spans the trigger and the tooltip, so "on" is the
// origin and "away" is a point far from it. The explorer's own `hover` and `unhover` give no
// coordinates, which leaves the pointer at the origin and so never away.
type Pointer = 'away' | 'trigger' | 'tooltip';
const ON = { clientX: 0, clientY: 0 };
const AWAY = { clientX: 500, clientY: 500 };
const pointerStep = (name: string, to: Pointer, target: (body: HTMLElement) => Element | null, down: boolean): Step => ({
  name,
  enabled: (body) => {
    const element = target(body);
    return !!element && !isHidden(element);
  },
  run: async (user, body) => {
    const position = { target: target(body)!, coords: to === 'away' ? AWAY : ON };
    await user.pointer(down ? [position, { keys: '[MouseLeft]', ...position }] : position);
  },
});

const DELAY_MS = 600;
// For this long after a tooltip closes, the pointer opens the next one at once.
const WARM_MS = 400;
const steps = [
  press('Tab'),
  press('Shift+Tab'),
  press('Escape'),
  press('Enter'),
  press('Space'),
  pointerStep('hover the trigger', 'trigger', trigger, false),
  pointerStep('hover the tooltip', 'tooltip', content, false),
  pointerStep('move the pointer away', 'away', (body) => body, false),
  pointerStep('click the trigger', 'trigger', trigger, true),
  pointerStep('click outside', 'away', (body) => body, true),
  // ui-sdk's default `delay`: the pointer rests on the trigger this long before the tooltip opens.
  wait(DELAY_MS),
];

// The reference model, from the keyboard table and the "Tested Behavior" list of ui-sdk's tooltip
// docs, which follow the WAI-ARIA tooltip pattern. The pointer resting on the trigger for
// ui-sdk's default delay of 600ms opens the tooltip, and moving away closes it or stops the wait.
// For 400ms after a tooltip closes, the pointer opens it at once. No path here is longer than
// 6 steps of 50ms, so only the `wait` step ends that time. The pointer can
// move onto the tooltip without closing it. Keyboard focus on the trigger opens it and focus
// leaving closes it. Escape closes it and leaves focus where it was. Pressing the trigger closes
// it, and it stays closed until the pointer or focus comes back. A click that focuses the trigger
// does not open it. Opening on hover leaves focus where it was.
// The docs do not say what happens when the pointer and focus are both on the trigger. There the
// model records what ui-sdk 0.1.0-beta.24 does: keyboard focus that reaches the trigger holds the
// tooltip from then on, also one the pointer opened, and the pointer never takes over a tooltip
// that focus holds. A tooltip closes when what holds it leaves. Escape closes an open tooltip and
// does not stop one the pointer is waiting for. Taking over is not an open, so the
// reason a consumer was given stays.
type Focus = 'page' | 'Before' | 'Share' | 'After';
type Reason = '' | 'trigger-hover' | 'trigger-focus';
interface State {
  readonly open: boolean;
  /** What `(beforeOpenChange)` gave as the reason for the open, or nothing while closed. */
  readonly reason: Reason;
  readonly focus: Focus;
  readonly pointer: Pointer;
  readonly holder: '' | 'pointer' | 'focus';
  /** The pointer came to the trigger and the delay has not passed. */
  readonly pending: boolean;
  /** A tooltip closed less than 400ms ago, so the pointer opens the next one at once. */
  readonly warm: boolean;
}
const INITIAL: State = { open: false, reason: '', focus: 'page', pointer: 'away', holder: '', pending: false, warm: false };
const BUTTONS: readonly Focus[] = ['Before', 'Share', 'After'];
/** Tab on the page: past either end it leaves the page, and from outside it enters at that end. */
const tabOnPage = (focus: Focus, by: 1 | -1): Focus => {
  if (focus === 'page') return by === 1 ? BUTTONS[0]! : BUTTONS.at(-1)!;
  return BUTTONS[BUTTONS.indexOf(focus) + by] ?? 'page';
};
const closed = (state: State): State => ({ ...state, open: false, reason: '', holder: '', pending: false, warm: state.open || state.warm });
const hoverOpened = (state: State): State => ({ ...state, open: true, reason: 'trigger-hover', holder: 'pointer', pending: false });

const next = (state: State, step: string): State => {
  switch (step) {
    case 'press Tab':
    case 'press Shift+Tab': {
      const focus = tabOnPage(state.focus, step === 'press Tab' ? 1 : -1);
      if (focus === 'Share') return { ...state, open: true, reason: state.open ? state.reason : 'trigger-focus', focus, holder: 'focus', pending: false };
      return state.focus === 'Share' && state.holder === 'focus' ? { ...closed(state), focus } : { ...state, focus };
    }
    case 'press Escape':
      return state.open ? closed(state) : state;
    case 'press Enter':
    case 'press Space':
      return state.focus === 'Share' ? closed(state) : state;
    case 'hover the trigger':
      // A pointer that is already on the trigger does not come back to it.
      if (state.pointer === 'trigger' || state.open) return { ...state, pointer: 'trigger' };
      return state.warm ? { ...hoverOpened(state), pointer: 'trigger' } : { ...state, pointer: 'trigger', pending: true };
    case 'hover the tooltip':
      return { ...state, pointer: 'tooltip' };
    case 'move the pointer away':
      return state.holder === 'pointer' ? { ...closed(state), pointer: 'away' } : { ...state, pointer: 'away', pending: false };
    case 'click the trigger':
      return { ...closed(state), focus: 'Share', pointer: 'trigger' };
    case 'click outside':
      return { ...closed(state), focus: 'page', pointer: 'away' };
    case `wait ${DELAY_MS}ms`:
      return state.pending ? { ...hoverOpened(state), warm: false } : { ...state, warm: false };
    default:
      return state;
  }
};

// The page shows `open`, `reason` and `focus`. It does not show where the pointer is or what holds
// the tooltip, and the model needs both to say what a step does. So they are part of its state,
// which keeps two states that differ only there apart in the search, and `view` hands them back as
// the model last gave them: the comparison with the page is on the three the page shows.
let unseen: Pick<State, 'pointer' | 'holder' | 'pending' | 'warm'> = INITIAL;
const model: Model<State> = {
  initial: INITIAL,
  next: (state, step) => (unseen = next(state, step)),
  view(body) {
    const active = body.ownerDocument.activeElement;
    return {
      open: isOpen(body),
      reason: (body.querySelector('#reason')?.textContent ?? '') as Reason,
      focus: !active || active === body ? 'page' : (active.textContent?.trim() as Focus),
      pointer: unseen.pointer,
      holder: unseen.holder,
      pending: unseen.pending,
      warm: unseen.warm,
    };
  },
};

// The tooltip is in the page from the start, so the trigger is described before focus reaches it.
const triggerIsDescribed: Invariant = {
  name: 'the trigger is described by its tooltip, open or closed',
  check: ({ body }) => {
    const id = trigger(body)?.getAttribute('aria-describedby');
    const described = id ? body.ownerDocument.getElementById(id) : null;
    return described && described === content(body) && described.getAttribute('role') === 'tooltip' && described.textContent?.trim()
      ? undefined
      : 'the trigger has no aria-describedby that points to a tooltip with text';
  },
};
// A tooltip can't be focused: nothing in it is a tab stop and no step moves focus into it.
const focusStaysOutOfTheTooltip: Invariant = {
  name: 'focus is never inside the tooltip',
  check: ({ body }) => (content(body)?.contains(body.ownerDocument.activeElement) ? 'focus is inside the tooltip' : undefined),
};

// ui-sdk reads the wall clock to tell how long ago the last tooltip on the page closed, and keeps
// that time for the whole page. The explorer fakes timers and not the wall clock, so without this
// a mount would be warm or cold by what an earlier mount did and how fast the machine is. Each
// exploration puts `Date` and `performance` on the explorer's fake clock, and starts that clock
// later than any time an earlier exploration reached, so no close is ever in the future.
const FAKED = ['setTimeout', 'clearTimeout', 'setInterval', 'clearInterval', 'requestAnimationFrame', 'cancelAnimationFrame', 'Date', 'performance'] as const;
let reached = 0;
const exploration = (parts: readonly unknown[]) => {
  let onFakeClock = false;
  return {
    component: 'tooltip',
    mount: () => {
      if (!onFakeClock) {
        vi.useRealTimers();
        vi.useFakeTimers({ toFake: [...FAKED] });
        vi.advanceTimersByTime(reached);
        onFakeClock = true;
      }
      // A minute is longer than one mount runs: 8 steps of 650ms at most.
      reached = performance.now() + 60_000;
      unseen = INITIAL;
      return mount(fixture, parts, { reason: '' });
    },
    // Every mount starts with the pointer away, wherever the last one left it, and cold.
    start: [pointerStep('move the pointer away', 'away', (body) => body, false), wait(WARM_MS)],
    steps,
    model,
    invariants: [...COMMON, triggerIsDescribed, focusStaysOutOfTheTooltip],
  };
};

describe('Tooltip rules: K4', { timeout: 30_000 }, () => {
  it('K4: every reachable state agrees with the model and keeps the focus and ARIA invariants', async ({ task }) => {
    holds(task, await explore(exploration(imports)));
  });

  it('catches a broken trigger: a TooltipTrigger that does not compose the ui-sdk TooltipTrigger', async ({ task }) => {
    const Broken = forkPart(TooltipTrigger, withoutHostDirective(TooltipTriggerPrimitive));
    const result = await explore(exploration(swap(imports, TooltipTrigger, Broken)));
    catches(task, result, /reference model: the model expects \{"open":true,"reason":"trigger-focus"[\s\S]*press Tab -> press Tab$/);
  });

  it('catches a broken output: a Tooltip that does not forward `beforeOpenChange`', async ({ task }) => {
    const Broken = forkPart(Tooltip, withoutOutput(TooltipPrimitive, 'beforeOpenChange'));
    const result = await explore(exploration(swap(imports, Tooltip, Broken)));
    catches(task, result, /reference model: the model expects \{"open":true,"reason":"trigger-focus"[\s\S]*the page shows \{"open":true,"reason":""/);
  });
});
