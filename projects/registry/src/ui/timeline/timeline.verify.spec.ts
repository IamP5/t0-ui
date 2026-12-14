// K3 and K4 for timeline.
//
// K3 property: for every combination of variant, orientation, feed, busy and user class on the
// timeline, and of status and user class on an event, each part renders with its role, name,
// data-slot, the state attributes of that combination and every class of the nova style.
// Harm: a connector that runs down in a row of events, an event whose status draws on one part and
// not on another, or a feed that a screen reader reads as a list.
//
// K4 property: from the first render, every state the steps below can reach agrees with the
// reference model, and the invariants hold in each. Harm: an arrow key that does not move focus, a
// list with a tab stop per event, or a link in an event that an arrow key takes focus from.
// K4 scope: a vertical list with a current event and a link in it, and a feed with the same link,
// each between two buttons, in jsdom, left to right. Not covered: `loop` set to false, a row and the
// controller (see timeline.spec.ts), and where the parts are on the page
// (verification/motion/timeline.test.ts measures it).
import { Timeline as TimelinePrimitive, TimelineItem as TimelineItemPrimitive } from '@ui-sdk/angular/timeline';
import { override } from '@/lib/utils';
import { click, explore, press, type Model } from '../../../testing/explore';
import { COMMON, type Invariant } from '../../../testing/invariants';
import { attrs, forkPart, mount, swap, withHost, withoutInput } from '../../../testing/mount';
import { catches, holds } from '../../../testing/rule';
import { scaled } from '../../../testing/timeouts';
import { allOf, checkVariants, type Combination, type PartContract } from '../../../testing/variants';
import {
  Timeline,
  TimelineConnector,
  TimelineDescription,
  TimelineItem,
  TimelineMarker,
  TimelineTime,
  TimelineTitle,
  type TimelineVariant,
} from './timeline';

const imports = [Timeline, TimelineConnector, TimelineDescription, TimelineItem, TimelineMarker, TimelineTime, TimelineTitle];

// ---- K3 ----------------------------------------------------------------------------------

const ROOT =
  'group/timeline flex flex-col gap-(--timeline-gap) [--timeline-gap:--spacing(6)] data-[orientation=horizontal]:flex-row data-[orientation=horizontal]:[--timeline-gap:--spacing(4)]';
const MARKER =
  'rounded-full motion-effects absolute start-0 top-(--timeline-marker-top) flex size-(--timeline-marker) items-center justify-center border data-complete:border-primary data-complete:bg-primary data-complete:text-primary-foreground data-current:border-primary data-current:ring-3 data-current:ring-primary/20 data-[orientation=horizontal]:top-0';
const DOT =
  'border-transparent bg-muted-foreground/60 data-current:bg-background data-upcoming:border-muted-foreground/60 data-upcoming:bg-transparent';
const ICON =
  "border-input dark:bg-input/30 text-foreground data-upcoming:text-foreground/70 dark:data-complete:bg-primary [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-3.5";
const ITEM =
  'rounded-lg text-sm leading-snug group/timeline-item relative flex flex-col gap-1 ps-[calc(var(--timeline-marker)+--spacing(3))] pt-[calc((max(var(--timeline-marker),1lh)-1lh)/2)] [--timeline-marker-top:calc((max(var(--timeline-marker),1lh)-var(--timeline-marker))/2)] focus-visible:outline-3 focus-visible:outline-offset-4 focus-visible:outline-ring/50 data-[orientation=horizontal]:min-w-0 data-[orientation=horizontal]:flex-1 data-[orientation=horizontal]:ps-0 data-[orientation=horizontal]:pt-[calc(var(--timeline-marker)+--spacing(2))] data-[orientation=horizontal]:wrap-anywhere data-[orientation=horizontal]:hyphens-auto';
const CONNECTOR =
  'group/timeline-connector absolute start-[calc((var(--timeline-marker)-1px)/2)] top-[calc(var(--timeline-marker-top)+var(--timeline-marker)+--spacing(1))] bottom-[calc(--spacing(1)-var(--timeline-gap)-var(--timeline-marker-top))] w-px bg-border [[data-last]>&]:hidden data-[orientation=horizontal]:start-[calc(var(--timeline-marker)+--spacing(1))] data-[orientation=horizontal]:end-[calc(--spacing(1)-var(--timeline-gap))] data-[orientation=horizontal]:top-[calc((var(--timeline-marker)-1px)/2)] data-[orientation=horizontal]:bottom-auto data-[orientation=horizontal]:h-px data-[orientation=horizontal]:w-auto [[data-slot=timeline]>:last-child>&]:hidden';
const FILL =
  'motion-morph absolute start-0 top-0 h-0 w-full bg-primary group-data-complete/timeline-connector:not-in-data-[reveal=pending]:h-full group-data-[orientation=horizontal]/timeline-connector:h-full group-data-[orientation=horizontal]/timeline-connector:w-0 group-data-[orientation=horizontal]/timeline-connector:group-data-complete/timeline-connector:not-in-data-[reveal=pending]:w-full';
const TITLE =
  'gap-2 text-sm leading-snug font-medium underline-offset-4 motion-effects data-upcoming:text-muted-foreground';
const TIME =
  'text-xs text-muted-foreground tabular-nums';
const DESCRIPTION =
  'text-muted-foreground text-start text-sm leading-normal group-data-[size=xs]/item:text-xs';
const SIZE = { default: '[--timeline-marker:--spacing(2.5)]', icon: '[--timeline-marker:--spacing(6)]' } as const;

const flag = (on: boolean) => (on ? '' : null);
const PARTS = (inner = '') => `
  <div t0TimelineMarker ${inner}></div>
  <div t0TimelineConnector ${inner}></div>
  <div t0TimelineTitle ${inner}>Shipped</div>
  <time t0TimelineTime ${inner}>Nov 3</time>
  <div t0TimelineDescription ${inner}>On its way.</div>`;

const rootAxes = {
  variant: [undefined, ...allOf<TimelineVariant>()(['default', 'icon'])],
  orientation: [undefined, 'horizontal', 'vertical'],
  feed: [false, true],
  busy: [false, true],
  userClass: [undefined, 'flex-row-reverse [--timeline-gap:2rem]'],
} as const;
type RootInputs = Combination<typeof rootAxes>;
const rootTemplate = ({ userClass, ...inputs }: RootInputs) =>
  `<div t0Timeline aria-label="Order" ${attrs({ ...inputs, class: userClass })}><div t0TimelineItem>${PARTS()}</div><div t0TimelineItem>${PARTS()}</div></div>`;
const rootParts = ({ variant = 'default', orientation = 'vertical', feed, busy, userClass }: RootInputs): PartContract[] => [
  {
    part: 'Timeline',
    selector: '[data-slot="timeline"]',
    role: feed ? 'feed' : 'list',
    name: 'Order',
    slot: 'timeline',
    attributes: { 'data-variant': variant, 'data-orientation': orientation, 'aria-busy': feed && busy ? 'true' : null },
    classes: override(`${ROOT} ${SIZE[variant]}`, userClass).split(' '),
    absent: userClass ? ['flex-col', '[--timeline-gap:--spacing(6)]'] : [],
  },
  {
    part: 'TimelineItem',
    selector: '[data-slot="timeline-item"]:first-child',
    role: feed ? 'article' : 'listitem',
    name: 'Shipped',
    attributes: { 'data-orientation': orientation, 'aria-posinset': feed ? '1' : null, 'aria-setsize': feed ? '2' : null },
  },
  {
    part: 'TimelineMarker',
    selector: '[data-slot="timeline-item"]:first-child > [data-slot="timeline-marker"]',
    attributes: { 'data-orientation': orientation, 'aria-hidden': 'true' },
    classes: override(`${MARKER} ${variant === 'icon' ? ICON : DOT}`, undefined).split(' '),
  },
  ...['connector', 'title', 'time', 'description'].map(
    (name): PartContract => ({
      part: `Timeline ${name}`,
      selector: `[data-slot="timeline-item"]:first-child > [data-slot="timeline-${name}"]`,
      attributes: { 'data-orientation': orientation },
    }),
  ),
];

const itemAxes = {
  status: [undefined, 'complete', 'current', 'upcoming'],
  itemClass: [undefined, 'gap-4 rounded-none'],
  partClass: [undefined, 'hidden text-2xl'],
} as const;
type ItemInputs = Combination<typeof itemAxes>;
const itemTemplate = ({ status, itemClass, partClass }: ItemInputs) =>
  `<div t0Timeline aria-label="Order"><div t0TimelineItem ${attrs({ status, class: itemClass })}>${PARTS(attrs({ class: partClass }))}</div></div>`;
const itemParts = ({ status, itemClass, partClass }: ItemInputs): PartContract[] => {
  const shows = {
    'data-complete': flag(status === 'complete'),
    'data-current': flag(status === 'current'),
    'data-upcoming': flag(status === 'upcoming'),
  };
  const inner = (part: string, slot: string, classes: string, attributes: PartContract['attributes'] = {}): PartContract => ({
    part,
    selector: `[data-slot="${slot}"]`,
    slot,
    attributes: { ...shows, ...attributes },
    classes: override(classes, partClass).split(' '),
  });
  return [
    {
      part: 'TimelineItem',
      selector: '[data-slot="timeline-item"]',
      role: 'listitem',
      name: 'Shipped',
      slot: 'timeline-item',
      attributes: { ...shows, 'aria-current': status === 'current' ? 'step' : null, 'data-first': '', 'data-last': '', tabindex: '0' },
      classes: override(ITEM, itemClass).split(' '),
      absent: itemClass ? ['gap-1', 'rounded-lg'] : [],
    },
    inner('TimelineMarker', 'timeline-marker', `${MARKER} ${DOT}`, { 'aria-hidden': 'true' }),
    inner('TimelineConnector', 'timeline-connector', CONNECTOR, { 'aria-hidden': 'true' }),
    { part: 'TimelineConnector', selector: '[data-slot="timeline-connector"] > [data-slot="timeline-connector-fill"]', classes: FILL.split(' ') },
    inner('TimelineTitle', 'timeline-title', TITLE),
    inner('TimelineTime', 'timeline-time', TIME),
    inner('TimelineDescription', 'timeline-description', DESCRIPTION),
  ];
};

const rootRule = { component: 'timeline', axes: rootAxes, template: rootTemplate, parts: rootParts };
const itemRule = { component: 'timeline', axes: itemAxes, template: itemTemplate, parts: itemParts };

describe('Timeline rules: K3', () => {
  it('K3: the timeline gives its variant and orientation to every part, and a user class wins', async ({ task }) => {
    holds(task, await checkVariants({ ...rootRule, imports }));
  });

  it('K3: an event and its parts hold their contract for every status and user class', async ({ task }) => {
    holds(task, await checkVariants({ ...itemRule, imports }));
  });

  it('catches a broken orientation input: a Timeline that does not forward `orientation`', async ({ task }) => {
    const Broken = forkPart(Timeline, withoutInput(TimelinePrimitive, 'orientation'));
    const result = await checkVariants({ ...rootRule, imports: swap(imports, Timeline, Broken) });
    catches(task, result, /orientation=horizontal, .*data-orientation is "vertical", expected "horizontal"/);
  });

  it('catches a broken status input: a TimelineItem that does not forward `status`', async ({ task }) => {
    const Broken = forkPart(TimelineItem, withoutInput(TimelineItemPrimitive, 'status'));
    const result = await checkVariants({ ...itemRule, imports: swap(imports, TimelineItem, Broken) });
    catches(task, result, /TimelineConnector \[status=complete, .*data-complete is null, expected ""/);
  });

  it('catches a broken class binding: a TimelineConnector that does not bind its classes to the host', async ({ task }) => {
    const Broken = forkPart(TimelineConnector, withHost('[class]', undefined));
    const result = await checkVariants({ ...itemRule, imports: swap(imports, TimelineConnector, Broken) });
    catches(task, result, /TimelineConnector \[.*lacks the class bg-border/);
  });
});

// ---- K4 ----------------------------------------------------------------------------------

const EVENTS = ['Placed', 'Shipped', 'Delivered'] as const;
type Event = (typeof EVENTS)[number];
type Focus = 'page' | 'Before' | Event | 'Track' | 'After';
/** What Tab can stop at, in the order of the page. Only one of the events is a stop at a time. */
const ORDER: readonly Focus[] = ['Before', 'Placed', 'Shipped', 'Track', 'Delivered', 'After'];

const fixture = (root: string) => `
  <button>Before</button>
  <div t0Timeline aria-label="Order" ${root}>
    <div t0TimelineItem status="complete"><div t0TimelineMarker></div><div t0TimelineConnector></div><div t0TimelineTitle>Placed</div></div>
    <div t0TimelineItem status="current">
      <div t0TimelineMarker></div><div t0TimelineConnector></div><div t0TimelineTitle>Shipped</div>
      <div t0TimelineDescription><a href="#track">Track</a></div>
    </div>
    <div t0TimelineItem status="upcoming"><div t0TimelineMarker></div><div t0TimelineConnector></div><div t0TimelineTitle>Delivered</div></div>
  </div>
  <button>After</button>`;

const item = (name: string) => (body: HTMLElement) =>
  [...body.querySelectorAll('[data-slot="timeline-item"]')].find((element) => element.querySelector('[data-slot="timeline-title"]')!.textContent === name);
const isEvent = (focus: Focus): focus is Event => (EVENTS as readonly string[]).includes(focus);

// The reference model, from ui-sdk's timeline page and the WAI-ARIA feed pattern. The events are one
// tab stop: the current event, and once an event had focus the one that had it last. Focus on the link
// does not move that stop. Up and Down
// wrap. Home and End go to the ends. An arrow key on the link does nothing. In a feed, Page Down and
// Page Up move to the next and the previous article, also from the link, and stop at the ends.
interface State {
  readonly stop: Event;
  readonly focus: Focus;
}
const model = (feed: boolean): Model<State> => ({
  initial: { stop: 'Shipped', focus: 'Before' },
  next(state, step) {
    const to = (focus: Focus): State => ({ stop: isEvent(focus) ? focus : state.stop, focus });
    if (/Tab$/.test(step)) {
      const stops = ORDER.filter((stop) => !isEvent(stop) || stop === state.stop);
      const by = step === 'press Tab' ? 1 : -1;
      if (state.focus === 'page') return to(by === 1 ? stops[0]! : stops.at(-1)!);
      return to(stops[stops.indexOf(state.focus) + by] ?? 'page');
    }
    if (step.startsWith('click ')) return to(step.slice(6) as Focus);
    const inside = state.focus === 'Track' ? 'Shipped' : state.focus;
    const at = (EVENTS as readonly Focus[]).indexOf(inside);
    if (feed && at >= 0 && step === 'press PageDown') return to(at === 2 ? state.focus : EVENTS[at + 1]!);
    if (feed && at >= 0 && step === 'press PageUp') return to(at === 0 ? state.focus : EVENTS[at - 1]!);
    if (!isEvent(state.focus)) return state;
    if (step === 'press ArrowDown') return to(EVENTS[(at + 1) % 3]!);
    if (step === 'press ArrowUp') return to(EVENTS[(at + 2) % 3]!);
    if (step === 'press Home') return to('Placed');
    if (step === 'press End') return to('Delivered');
    return state;
  },
  view(body) {
    const active = body.ownerDocument.activeElement!;
    const stop = EVENTS.filter((name) => item(name)(body)!.getAttribute('tabindex') === '0').join() as Event;
    const focus = active === body ? 'page' : (EVENTS.find((name) => item(name)(body) === active) ?? active.textContent!.trim());
    return { stop, focus: focus as Focus };
  },
});

const oneCurrent: Invariant = {
  name: 'the current event is the only one with aria-current, wherever focus is',
  check: ({ body }) => {
    const found = EVENTS.filter((name) => item(name)(body)!.getAttribute('aria-current') === 'step').join();
    return found === 'Shipped' ? undefined : `aria-current is on [${found}]`;
  },
};

const exploration = (feed: boolean, parts: readonly unknown[] = imports) => ({
  component: 'timeline',
  mount: () => mount(fixture(feed ? 'feed' : ''), parts),
  // Focus starts on the button before the list, as it would for someone who tabbed in.
  start: [press('Tab')],
  steps: [
    ...['Tab', 'Shift+Tab', 'ArrowDown', 'ArrowUp', 'ArrowRight', 'ArrowLeft', 'Home', 'End', 'PageDown', 'PageUp', 'Enter'].map(press),
    ...EVENTS.map((name) => click(name, item(name))),
  ],
  model: model(feed),
  invariants: [...COMMON, oneCurrent],
});

describe('Timeline rules: K4', { timeout: scaled(60_000) }, () => {
  it('K4: every reachable state of a list agrees with the model and keeps the focus and ARIA invariants', async ({ task }) => {
    holds(task, await explore(exploration(false)));
  });

  it('K4: every reachable state of a feed agrees with the model and keeps the focus and ARIA invariants', async ({ task }) => {
    holds(task, await explore(exploration(true)));
  });

  it('catches a broken feed input: a Timeline that does not forward `feed`', async ({ task }) => {
    const Broken = forkPart(Timeline, withoutInput(TimelinePrimitive, 'feed'));
    catches(task, await explore(exploration(true, swap(imports, Timeline, Broken))), /reference model: the model expects/);
  });

  it('catches a broken status input: a TimelineItem that does not forward `status`', async ({ task }) => {
    const Broken = forkPart(TimelineItem, withoutInput(TimelineItemPrimitive, 'status'));
    catches(task, await explore(exploration(false, swap(imports, TimelineItem, Broken))), /aria-current is on \[\]/);
  });
});
