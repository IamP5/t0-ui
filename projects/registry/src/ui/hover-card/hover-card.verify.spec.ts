// K3 and K4 for hover-card.
//
// K3 property: for every combination of each part's finite inputs, the part renders with its role,
// name, data-slot, attributes and classes. Harm: a card that opens on the wrong side, a link that
// draws as the wrong button variant, or a user class that does not win.
//
// K4 property: from the first render, every state the steps below can reach agrees with the
// reference model `model`, and the invariants hold in each. Harm: a card that stays open after the
// pointer and focus left, one that never opens for a keyboard user, or one Escape cannot close.
// K4 scope: one hover card with the default delays and text only, on a link between two page
// buttons, in jsdom. Not covered: a bound `delay` or `closeDelay` (hover-card.spec.ts tests both),
// `disabled`, a controlled `open`, a controller with several links, links inside the card, touch
// and placement.
import { signal } from '@angular/core';
import { HoverCard as HoverCardPrimitive, HoverCardContent as HoverCardContentPrimitive, HoverCardTrigger as HoverCardTriggerPrimitive } from '@ui-sdk/angular/hover-card';
import type { HoverCardContentProps } from '@ui-sdk/angular/hover-card';
import { ButtonStyle, buttonVariants, type ButtonSize, type ButtonVariant } from '@/components/ui/button/button';
import { override } from '@/lib/utils';
import { click, clickOutside, explore, hover, press, unhover, wait, SETTLE_MS, type Model } from '../../../testing/explore';
import { COMMON, isHidden, type Invariant } from '../../../testing/invariants';
import { attrs, forkPart, mount, swap, withHost, withoutHostDirective, withoutInput, withoutOutput } from '../../../testing/mount';
import { catches, holds } from '../../../testing/rule';
import { allOf, checkVariants, type Combination, type PartContract } from '../../../testing/variants';
import { HoverCard, HoverCardContent, HoverCardTrigger } from './hover-card';
import { scaled } from '../../../testing/timeouts';

const imports = [HoverCard, HoverCardContent, HoverCardTrigger];
const LINK = '@nextjs';
const BIO = 'The React Framework';

// ---- K3 ----------------------------------------------------------------------------------

// `open` and `defaultOpen` are one axis, because ui-sdk refuses a card that is given both.
// `disabled` is listed because it may not change the first render: it stops a card from opening,
// not one that starts open.
const STARTS = {
  'open=true': { open: true },
  'open=false': { open: false },
  'defaultOpen=true': { defaultOpen: true },
  'defaultOpen=false': { defaultOpen: false },
} as const;
const rootAxes = {
  starts: [undefined, 'open=true', 'open=false', 'defaultOpen=true', 'defaultOpen=false'],
  disabled: [undefined, true],
} as const;
type Root = Combination<typeof rootAxes>;
const rootTemplate = ({ starts, disabled }: Root) => `
  <ng-container t0HoverCard ${attrs({ ...(starts && STARTS[starts]), disabled })}>
    <a t0HoverCardTrigger href="#nextjs">${LINK}</a>
    <div t0HoverCardContent>${BIO}</div>
  </ng-container>`;
const rootParts = ({ starts }: Root): PartContract[] => {
  const shown = starts === 'open=true' || starts === 'defaultOpen=true';
  return [
    {
      // The trigger stays a plain link: it has no `aria-expanded` and points at nothing.
      part: 'HoverCardTrigger',
      selector: '[data-slot="hover-card-trigger"]',
      role: 'link',
      name: LINK,
      slot: 'hover-card-trigger',
      attributes: {
        href: '#nextjs',
        'data-open': shown ? '' : null,
        'data-closed': shown ? null : '',
        'aria-expanded': null,
        'aria-haspopup': null,
        'aria-describedby': null,
      },
    },
    {
      // The card is a preview beside the link, not a dialog, so it has no role. A closed card
      // stays in the page, hidden.
      part: 'HoverCardContent',
      selector: '[data-slot="hover-card-content"]',
      slot: 'hover-card-content',
      // ui-sdk's docs give a closed card `data-closed`. In 0.1.0-beta.24 a card that has never
      // opened lacks it, so the closed contract leaves the attribute out. The test 'still leaves
      // data-closed off a card that has never opened' pins that: the omission goes when it fails.
      attributes: { role: null, hidden: shown ? null : '', 'data-open': shown ? '' : null, ...(shown && { 'data-closed': null }) },
    },
  ];
};

type Side = NonNullable<HoverCardContentProps['side']>;
type Align = NonNullable<HoverCardContentProps['align']>;
// `data-side` is where the card landed, as a physical side. The fixture reads left to right.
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
  userClass: [undefined, 'w-80'],
} as const;
type Content = Combination<typeof contentAxes>;
const contentTemplate = ({ side, align, userClass }: Content) => `
  <ng-container t0HoverCard defaultOpen>
    <a t0HoverCardTrigger href="#nextjs">${LINK}</a>
    <div t0HoverCardContent ${attrs({ side, align, class: userClass })}>${BIO}</div>
  </ng-container>`;
const contentParts = ({ side, align, userClass }: Content): PartContract[] => [
  {
    part: 'HoverCardContent',
    selector: '[data-slot="hover-card-content"]',
    slot: 'hover-card-content',
    // shadcn's defaults, which are ui-sdk's too: below the link, centered.
    attributes: { 'data-side': LANDS[side ?? 'bottom'], 'data-align': align ?? 'center', 'data-open': '', hidden: null },
    classes: [
      'motion-presence', 'motion-fade', 'motion-zoom', 'motion-slide', 'origin-(--transform-origin)', 'rounded-lg', 'bg-popover',
      'p-2.5', 'text-sm',
      'text-popover-foreground', 'shadow-md', 'ring-1', 'ring-foreground/10', 'outline-hidden',
      userClass ?? 'w-64',
    ],
    absent: userClass ? ['w-64'] : [],
  },
];

// HoverCardTrigger takes the Button look only when it names a variant, as shadcn's demo does with
// `render={<Button variant="link" />}`.
const triggerAxes = {
  variant: [undefined, ...allOf<ButtonVariant>()(['default', 'secondary', 'outline', 'ghost', 'destructive', 'link'])],
  size: [undefined, ...allOf<ButtonSize>()(['default', 'xs', 'sm', 'lg', 'icon', 'icon-xs', 'icon-sm', 'icon-lg'])],
  userClass: [undefined, 'px-9'],
} as const;
type Trigger = Combination<typeof triggerAxes>;
const triggerTemplate = ({ variant, size, userClass }: Trigger) => `
  <ng-container t0HoverCard>
    <a t0HoverCardTrigger href="#nextjs" ${attrs({ variant, size, class: userClass })}>${LINK}</a>
    <div t0HoverCardContent>${BIO}</div>
  </ng-container>`;
const triggerParts = ({ variant, size, userClass }: Trigger): PartContract[] => [
  {
    part: 'HoverCardTrigger',
    selector: '[data-slot="hover-card-trigger"]',
    role: 'link',
    name: LINK,
    slot: 'hover-card-trigger',
    attributes: { 'data-variant': variant ?? null, 'data-size': variant ? (size ?? 'default') : null },
    classes: override(variant && buttonVariants({ variant, size }), userClass).split(' ').filter(Boolean),
    absent: variant && userClass ? ['px-2', 'px-2.5'] : [],
  },
];

describe('HoverCard rules: K3', () => {
  it('K3: the trigger and the content hold their contract for every combination of the root inputs', async ({ task }) => {
    holds(task, await checkVariants({ component: 'hover-card', axes: rootAxes, imports, template: rootTemplate, parts: rootParts }));
  });

  it('K3: HoverCardContent holds its contract for every side, align and user class', async ({ task }) => {
    holds(task, await checkVariants({ component: 'hover-card', axes: contentAxes, imports, template: contentTemplate, parts: contentParts }));
  });

  it('K3: HoverCardTrigger holds its contract for every variant, size and user class', async ({ task }) => {
    holds(task, await checkVariants({ component: 'hover-card', axes: triggerAxes, imports, template: triggerTemplate, parts: triggerParts }));
  });

  // A finding about @ui-sdk/angular 0.1.0-beta.24 and not about these parts. The hover-card docs
  // say `data-closed` is "Present while the card is closed". A card that has never opened lacks
  // it, and one that opened and closed has it, so `[data-closed]` styles miss the first render.
  // This test pins the finding. When it fails, ui-sdk has changed: give the closed card
  // `'data-closed': ''` in `rootParts`, and delete this test.
  it('still leaves data-closed off a card that has never opened', async () => {
    const open = signal(false);
    const { fixture } = await mount(
      `<ng-container t0HoverCard [open]="open()">
         <a t0HoverCardTrigger href="#nextjs">${LINK}</a>
         <div t0HoverCardContent>${BIO}</div>
       </ng-container>`,
      imports,
      { open },
    );
    const card = document.querySelector('[data-slot="hover-card-content"]')!;
    expect(card).toHaveAttribute('hidden');
    expect(card).not.toHaveAttribute('data-closed');

    open.set(true);
    await fixture.whenStable();
    expect(card).toHaveAttribute('data-open');
    open.set(false);
    await fixture.whenStable();
    expect(card).toHaveAttribute('hidden');
    expect(card).toHaveAttribute('data-closed');
  });

  it('catches a broken class binding: a HoverCardContent that does not bind its classes to the host', async ({ task }) => {
    const Broken = forkPart(HoverCardContent, withHost('[class]', undefined));
    const result = await checkVariants({
      component: 'hover-card',
      axes: contentAxes,
      imports: swap(imports, HoverCardContent, Broken),
      template: contentTemplate,
      parts: contentParts,
    });
    catches(task, result, /HoverCardContent .*lacks the class bg-popover/);
  });

  it('catches a broken side: a HoverCardContent that does not forward `side`', async ({ task }) => {
    const Broken = forkPart(HoverCardContent, withoutInput(HoverCardContentPrimitive, 'side'));
    const result = await checkVariants({
      component: 'hover-card',
      axes: contentAxes,
      imports: swap(imports, HoverCardContent, Broken),
      template: contentTemplate,
      parts: contentParts,
    });
    catches(task, result, /HoverCardContent \[side=top, .*data-side is "bottom", expected "top"/);
  });

  it('catches a broken start: a HoverCard that does not forward `defaultOpen`', async ({ task }) => {
    const Broken = forkPart(HoverCard, withoutInput(HoverCardPrimitive, 'defaultOpen'));
    const result = await checkVariants({
      component: 'hover-card',
      axes: rootAxes,
      imports: swap(imports, HoverCard, Broken),
      template: rootTemplate,
      parts: rootParts,
    });
    catches(task, result, /HoverCardTrigger \[starts=defaultOpen=true, .*data-open is null, expected ""/);
  });

  it('catches a broken look: a HoverCardTrigger that does not forward `variant`', async ({ task }) => {
    const Broken = forkPart(HoverCardTrigger, withoutInput(ButtonStyle, 'variant'));
    const result = await checkVariants({
      component: 'hover-card',
      axes: triggerAxes,
      imports: swap(imports, HoverCardTrigger, Broken),
      template: triggerTemplate,
      parts: triggerParts,
    });
    catches(task, result, /HoverCardTrigger \[variant=default, .*data-variant is null, expected "default"/);
  });
});

// ---- K4 ----------------------------------------------------------------------------------

// The fixture shows the reason `(beforeOpenChange)` gave for the last open, so the model can tell
// a card the pointer opened from one keyboard focus opened.
const fixture = `
  <button>Before</button>
  <ng-container t0HoverCard (beforeOpenChange)="reason = $event.value ? $event.reason : ''">
    <a t0HoverCardTrigger href="#nextjs">${LINK}</a>
    <div t0HoverCardContent>${BIO}</div>
  </ng-container>
  <button>After</button>
  <i id="reason" hidden>{{ reason }}</i>`;

const trigger = (body: HTMLElement) => body.querySelector('[data-slot="hover-card-trigger"]');
const content = (body: HTMLElement) => body.querySelector('[data-slot="hover-card-content"]');
const isOpen = (body: HTMLElement) => {
  const card = content(body);
  return !!card && !isHidden(card);
};

// ui-sdk's defaults: the pointer or keyboard focus rests on the link for `delay` before the card
// opens, and the card closes `closeDelay` after the pointer left the link and the card.
const DELAY_MS = 600;
const CLOSE_DELAY_MS = 300;
const steps = [
  press('Tab'),
  press('Shift+Tab'),
  press('Escape'),
  press('Enter'),
  hover('the link', trigger),
  hover('the card', content),
  unhover('the link', trigger),
  click('the link', trigger),
  clickOutside(),
  wait(DELAY_MS),
];

// The reference model, from the keyboard table and the "Tested Behavior" list of ui-sdk's hover
// card docs. The pointer or keyboard focus resting on the link for 600ms opens the card, and
// leaving before that stops the wait. The pointer can move onto the card. Once the pointer has
// left both, the card closes after 300ms unless the pointer comes back. Keyboard focus that
// reaches the link holds the card open, also one the pointer opened, until focus leaves or the
// card closes. Focus that moves anywhere but the link closes the card at once. Escape and a press
// outside close it at once. A press on the link follows it and changes nothing about the card,
// and a click that focuses the link is not keyboard focus. Opening on hover leaves focus alone.
//
// Time is part of the state. The explorer lets SETTLE_MS pass after every step, so six steps after
// the pointer left are the 300ms that close the card, and the model counts them down. Eleven steps
// of 50ms are less than 600ms, so within DEPTH only the `wait` step ends the wait to open.
//
// The docs do not say three things, and there the model records what ui-sdk 0.1.0-beta.24 does:
// Escape or a press outside while nothing on the page has focus puts focus on the link. The
// pointer and focus each wait on their own, and the one that came first gives the reason. Escape
// does not stop a wait to open.
type Focus = 'page' | 'Before' | typeof LINK | 'After';
type Pointer = 'away' | 'link' | 'card';
type Cause = 'pointer' | 'focus';
type Reason = '' | 'trigger-hover' | 'trigger-focus';
interface State {
  readonly open: boolean;
  /** What `(beforeOpenChange)` gave as the reason for the open, or nothing while closed. */
  readonly reason: Reason;
  readonly focus: Focus;
  readonly pointer: Pointer;
  /** What rests on the link while the delay has not passed, the one that came first in front. */
  readonly waiting: readonly Cause[];
  /** Keyboard focus reached the link of the open card, or opened it, and the card has not closed since. */
  readonly held: boolean;
  /** Milliseconds until the card closes because the pointer left. 0 while nothing counts down. */
  readonly closesIn: number;
}
const INITIAL: State = { open: false, reason: '', focus: 'page', pointer: 'away', waiting: [], held: false, closesIn: 0 };
const STOPS: readonly Focus[] = ['Before', LINK, 'After'];
/** Tab on the page: past either end it leaves the page, and from outside it enters at that end. */
const tabOnPage = (focus: Focus, by: 1 | -1): Focus => {
  if (focus === 'page') return by === 1 ? STOPS[0]! : STOPS.at(-1)!;
  return STOPS[STOPS.indexOf(focus) + by] ?? 'page';
};
const without = (waiting: readonly Cause[], cause: Cause) => waiting.filter((entry) => entry !== cause);
const closed = (state: State): State => ({ ...state, open: false, reason: '', held: false, closesIn: 0 });
const opened = (state: State): State => ({
  ...state,
  open: true,
  reason: state.waiting[0] === 'pointer' ? 'trigger-hover' : 'trigger-focus',
  waiting: [],
  held: state.waiting.includes('focus'),
});

const pointerOnto = (state: State, pointer: 'link' | 'card'): State => {
  // A pointer that is already there does not come back to it.
  if (state.pointer === pointer) return state;
  const rests = pointer === 'link' && !state.open;
  return { ...state, pointer, closesIn: 0, waiting: rests ? [...without(state.waiting, 'pointer'), 'pointer'] : state.waiting };
};
const pointerAway = (state: State): State => {
  if (state.pointer === 'away') return state;
  return { ...state, pointer: 'away', waiting: without(state.waiting, 'pointer'), closesIn: state.open && !state.held ? CLOSE_DELAY_MS : 0 };
};
const tabTo = (state: State, focus: Focus): State => {
  if (focus === LINK) return state.open ? { ...state, focus, held: true, closesIn: 0 } : { ...state, focus, waiting: [...state.waiting, 'focus'] };
  const left = { ...state, focus, waiting: without(state.waiting, 'focus') };
  // Tab past the last control leaves the page. Focus then went nowhere, and the card stays.
  return state.open && focus !== 'page' ? closed(left) : left;
};
/** Focus after Escape or a press outside closed the card. */
const afterDismissal = (focus: Focus, otherwise: Focus): Focus => (focus === 'page' ? LINK : otherwise);

const act = (state: State, step: string): State => {
  switch (step) {
    case 'press Tab':
      return tabTo(state, tabOnPage(state.focus, 1));
    case 'press Shift+Tab':
      return tabTo(state, tabOnPage(state.focus, -1));
    case 'press Escape':
      return state.open ? { ...closed(state), focus: afterDismissal(state.focus, state.focus) } : state;
    case 'hover the link':
      return pointerOnto(state, 'link');
    case 'hover the card':
      return pointerOnto(state, 'card');
    case 'unhover the link':
      return pointerAway(state);
    case 'click the link':
      return { ...pointerOnto(state, 'link'), focus: LINK };
    case 'click outside': {
      const away = pointerAway(state);
      return state.open
        ? { ...closed(away), focus: afterDismissal(state.focus, 'page') }
        : { ...away, focus: 'page', waiting: without(away.waiting, 'focus') };
    }
    default:
      // Enter follows the link, and time alone changes nothing here.
      return state;
  }
};
/** What `ms` of time does to a state. */
const pass = (state: State, ms: number): State => {
  if (state.closesIn > 0) return state.closesIn > ms ? { ...state, closesIn: state.closesIn - ms } : closed(state);
  return ms >= DELAY_MS && state.waiting.length > 0 ? opened(state) : state;
};
const next = (state: State, step: string): State =>
  pass(act(state, step), step === `wait ${DELAY_MS}ms` ? DELAY_MS + SETTLE_MS : SETTLE_MS);

// The page shows `open`, `reason` and `focus`. It does not show where the pointer is, what waits,
// what holds the card or how long it has left, and the model needs each to say what a step does.
// So they are part of its state, which keeps two states that differ only there apart in the
// search, and `view` hands them back as the model last gave them: the comparison with the page is
// on the three the page shows.
let unseen: Pick<State, 'pointer' | 'waiting' | 'held' | 'closesIn'> = INITIAL;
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
      waiting: unseen.waiting,
      held: unseen.held,
      closesIn: unseen.closesIn,
    };
  },
};

const linkMarksTheOpenCard: Invariant = {
  name: 'the link has data-open exactly while its card shows',
  check: ({ body }) => {
    const marked = !!trigger(body)?.hasAttribute('data-open');
    return marked === isOpen(body) ? undefined : `the card is ${isOpen(body) ? 'open' : 'closed'}, and the link ${marked ? 'has' : 'lacks'} data-open`;
  },
};
// The card holds text only, so nothing in it is a tab stop and no step moves focus into it.
const focusStaysOutOfTheCard: Invariant = {
  name: 'focus is never inside a card that holds no control',
  check: ({ body }) => (content(body)?.contains(body.ownerDocument.activeElement) ? 'focus is inside the card' : undefined),
};

// The default depth of 8 stops inside the countdown: the last 50ms of it are 8 steps from the
// first render, and the step after them closes the card. 11 is the most the model allows, above.
const DEPTH = 11;
const exploration = (parts: readonly unknown[]) => ({
  component: 'hover-card',
  mount: () => {
    unseen = INITIAL;
    return mount(fixture, parts, { reason: '' });
  },
  steps,
  model,
  invariants: [...COMMON, linkMarksTheOpenCard, focusStaysOutOfTheCard],
  bound: { depth: DEPTH },
});

describe('HoverCard rules: K4', { timeout: scaled(120_000) }, () => {
  it('K4: every reachable state agrees with the model and keeps the focus and ARIA invariants', async ({ task }) => {
    holds(task, await explore(exploration(imports)));
  });

  it('catches a broken trigger: a HoverCardTrigger that does not compose the ui-sdk HoverCardTrigger', async ({ task }) => {
    const Broken = forkPart(HoverCardTrigger, withoutHostDirective(HoverCardTriggerPrimitive));
    const result = await explore(exploration(swap(imports, HoverCardTrigger, Broken)));
    catches(task, result, /reference model: the model expects \{"open":true,"reason":"trigger-/);
  });

  it('catches a broken output: a HoverCard that does not forward `beforeOpenChange`', async ({ task }) => {
    const Broken = forkPart(HoverCard, withoutOutput(HoverCardPrimitive, 'beforeOpenChange'));
    const result = await explore(exploration(swap(imports, HoverCard, Broken)));
    catches(task, result, /reference model: the model expects \{"open":true,"reason":"trigger-[\s\S]*the page shows \{"open":true,"reason":""/);
  });
});
