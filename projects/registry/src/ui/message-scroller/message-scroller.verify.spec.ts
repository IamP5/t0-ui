// K3 and K4 for message-scroller.
//
// K3 property: for every combination of each part's finite inputs, the part renders with its role,
// name, data-slot, attributes and classes. Harm: a transcript assistive tech cannot name or does
// not announce, a viewport that loses its scrolling classes, a row an app cannot find by its id,
// or a jump button that draws as another variant or points the other way.
// K3 scope: the first render in jsdom, a frame after the mount, with one row that fits in the
// viewport. So nothing overflows, the opening scroll is over, and the jump button is inert.
// The third K3 rule has three rows and a viewport scrolled 5 pixels from the start, which is at
// the start edge or not by `scrollEdgeThreshold`. `scrollPreviousItemPeek` and
// `preserveScrollOnPrepend` are axes of it and change no part's contract at rest: the second K4
// rule and the behavior spec have what they do when rows arrive.
//
// K4 property: from the first render, every state the steps below can reach agrees with the
// reference model `model`, and the invariants hold in each. Harm: a jump button that is live with
// nowhere to go or inert with rows out of view, focus left on an inert button, a press that does
// not reach the end, or a provider that reports rows that are not the ones in view.
// K4 scope: one transcript of three rows, one to a viewport, opened at the end, in jsdom. jsdom has
// no layout and no IntersectionObserver, so `stubLayout` gives the viewport and the rows a size,
// keeps the scroll position ui-sdk writes, and reports which rows meet the viewport from those.
// Each step is followed by `REST_MS`, so a smooth scroll has come to rest.
// Covered: the three scroll positions, which jump button is live, inert and a Tab stop in each,
// where focus goes when the focused button goes inert, Enter, Space and clicks on both buttons,
// a scroll by the user, the rows and the anchor the provider reports, and the edges on the viewport.
// The second K4 rule lets the same transcript grow: a turn sent once at the end and two earlier
// rows loaded once at the start, in either order and from every scroll position, against the model
// `growth`. Covered there: where a new turn settles under its peek, the place kept while rows load
// above, and the edges, the jump buttons and the provider's report in each state.
// Not covered: pixels and the fade, states in the middle of a scroll, the real stick to the end
// while a response streams, a turn that fits with room under it (the behavior spec has it, in a
// taller viewport), rows removed, a second turn, `scrollToMessage` (the behavior spec has it),
// wheels, touch and the arrow keys a browser scrolls with, right to left.
import { cn, override } from '@/lib/utils';
import { buttonVariants, type ButtonSize, type ButtonVariant } from '@/components/ui/button/button';
import { click, explore, press, wait, type Model, type Step } from '../../../testing/explore';
import { COMMON, type Invariant } from '../../../testing/invariants';
import { attrs, forkPart, mount, swap, withHost } from '../../../testing/mount';
import { catches, holds } from '../../../testing/rule';
import { allOf, checkVariants, type Combination, type PartContract } from '../../../testing/variants';
import {
  MessageScroller,
  MessageScrollerButton,
  MessageScrollerContent,
  MessageScrollerItem,
  MessageScrollerProvider,
  ScrollAreaViewport,
  type MessageScrollerDirection,
  type MessageScrollerPosition,
} from './message-scroller';
import { scaled } from '../../../testing/timeouts';

const imports = [
  MessageScroller,
  MessageScrollerButton,
  MessageScrollerContent,
  MessageScrollerItem,
  MessageScrollerProvider,
  ScrollAreaViewport,
];

// ---- The layout jsdom lacks ---------------------------------------------------------------

// jsdom has no layout and no IntersectionObserver, so `stubLayout` gives the transcript one. Each
// row is `ROW` tall, the viewport is `height` tall and keeps the scroll position it is given, the
// log is as tall as its rows or its inline min-height, and an edge is a line at each end of it.
// The observer below reads those boxes when the viewport scrolls and when its content changes.
// What this does not cover: pixels, rows of other heights and the estimate `content-visibility`
// gives a row off screen, the frames of a smooth scroll, the browser's own scroll anchoring, and
// ui-sdk's stick to the end, which follows a ResizeObserver that jsdom lacks.
const ROW = 100;
const VIEWPORT = '[data-slot="scroll-area-viewport"]';
let height = ROW;
const scrolled = new WeakMap<Element, number>();
const isViewport = (element: Element) => element.matches(VIEWPORT);
const rowsOf = (element: Element) => [...(element.closest(VIEWPORT)?.querySelectorAll('[data-message-id]') ?? [])];
const topOf = (element: Element) => scrolled.get(element) ?? 0;
const logOf = (view: Element) => Math.max(ROW * rowsOf(view).length, parseFloat(view.querySelector<HTMLElement>('[role="log"]')?.style.minHeight ?? '') || 0);
const contentOf = (view: Element) => Math.max(height, logOf(view));

class StubIntersectionObserver {
  readonly #targets = new Set<Element>();
  readonly #root: Element | null;
  readonly #margin: number;
  readonly #changes = new MutationObserver(() => this.#report());
  readonly #report = () => {
    queueMicrotask(() => {
      if (!this.#root || this.#targets.size === 0) return;
      const box = this.#root.getBoundingClientRect();
      const top = box.top - this.#margin;
      const bottom = box.bottom + this.#margin;
      const entries = [...this.#targets].map((target) => {
        const rect = target.getBoundingClientRect();
        // A line that touches the root meets it. A box has to overlap it.
        const isIntersecting = rect.height === 0 ? rect.top >= top && rect.top <= bottom : rect.bottom > top && rect.top < bottom;
        return { target, isIntersecting };
      });
      this.callback(entries as IntersectionObserverEntry[], this as unknown as IntersectionObserver);
    });
  };

  constructor(
    private readonly callback: IntersectionObserverCallback,
    options?: IntersectionObserverInit,
  ) {
    this.#root = (options?.root as Element | null | undefined) ?? null;
    this.#margin = parseFloat(options?.rootMargin ?? '') || 0;
    this.#root?.addEventListener('scroll', this.#report);
    if (this.#root) this.#changes.observe(this.#root, { childList: true, subtree: true, attributes: true, attributeFilter: ['style'] });
  }

  observe(target: Element) {
    this.#targets.add(target);
    this.#report();
  }

  unobserve(target: Element) {
    this.#targets.delete(target);
  }

  disconnect() {
    this.#root?.removeEventListener('scroll', this.#report);
    this.#changes.disconnect();
    this.#targets.clear();
  }
}

function stubLayout() {
  height = ROW;
  vi.stubGlobal('IntersectionObserver', StubIntersectionObserver);
  vi.spyOn(Element.prototype, 'clientHeight', 'get').mockImplementation(function (this: Element) {
    return isViewport(this) ? height : 0;
  });
  vi.spyOn(Element.prototype, 'scrollHeight', 'get').mockImplementation(function (this: Element) {
    return isViewport(this) ? contentOf(this) : 0;
  });
  vi.spyOn(Element.prototype, 'scrollTop', 'get').mockImplementation(function (this: Element) {
    return topOf(this);
  });
  vi.spyOn(Element.prototype, 'scrollTop', 'set').mockImplementation(function (this: Element, top: number) {
    // A browser keeps the position on a device pixel. ui-sdk's spring stops a fraction short of the end.
    scrolled.set(this, Math.round(Math.max(0, Math.min(top, this.scrollHeight - this.clientHeight))));
    this.dispatchEvent(new Event('scroll'));
  });
  vi.spyOn(Element.prototype, 'getBoundingClientRect').mockImplementation(function (this: Element) {
    if (isViewport(this)) return new DOMRect(0, 0, ROW, height);
    const view = this.closest(VIEWPORT);
    if (!view) return new DOMRect();
    const top = topOf(view);
    const side = this.getAttribute('data-slot') === 'message-scroller-edge' ? this.getAttribute('data-side') : null;
    if (side) return new DOMRect(0, (side === 'start' ? 0 : contentOf(view)) - top, ROW, 0);
    if (this.getAttribute('role') === 'log') return new DOMRect(0, -top, ROW, logOf(view));
    const index = rowsOf(this).indexOf(this);
    return index >= 0 ? new DOMRect(0, ROW * index - top, ROW, ROW) : new DOMRect();
  });
  // The place of a row in the log, which is the same wherever the viewport is scrolled.
  vi.spyOn(HTMLElement.prototype, 'offsetTop', 'get').mockImplementation(function (this: HTMLElement) {
    return ROW * Math.max(0, rowsOf(this).indexOf(this));
  });
  Element.prototype.scrollTo = function (this: Element, options?: ScrollToOptions | number) {
    if (typeof options === 'object' && options.top !== undefined) this.scrollTop = options.top;
  } as Element['scrollTo'];
}
function restoreLayout() {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
  delete (Element.prototype as { scrollTo?: unknown }).scrollTo;
}

// ---- K3 ----------------------------------------------------------------------------------

// The opening scroll waits one frame for the rows.
const opened = () => new Promise<void>((resolve) => setTimeout(resolve, 40));
const present = (...classes: (string | undefined)[]) => classes.filter((name) => name !== undefined);

const structureAxes = {
  defaultScrollPosition: [undefined, ...allOf<MessageScrollerPosition>()(['start', 'end', 'last-anchor'])],
  userClass: [undefined, 'h-64'],
  viewportClass: [undefined, 'px-4'],
  label: [undefined, 'Thread'],
  contentClass: [undefined, 'gap-2'],
  itemClass: [undefined, 'shrink'],
  scrollAnchor: [undefined, true],
} as const;
type Structure = Combination<typeof structureAxes>;
const structureTemplate = ({ defaultScrollPosition, userClass, viewportClass, label, contentClass, itemClass, scrollAnchor }: Structure) => `
  <div t0MessageScrollerProvider ${attrs({ defaultScrollPosition })}>
    <div t0MessageScroller ${attrs({ class: userClass })}>
      <section t0ScrollAreaViewport ${attrs({ class: viewportClass, label })}>
        <div t0MessageScrollerContent aria-label="Chat transcript" ${attrs({ class: contentClass })}>
          <div t0MessageScrollerItem messageId="m1" ${attrs({ class: itemClass, scrollAnchor })}>Hello</div>
        </div>
      </section>
    </div>
  </div>`;
const settledEdges = { 'data-scrollable': null, 'data-autoscrolling': null, 'data-pending-scroll': null };
const structureParts = ({ userClass, viewportClass, label, contentClass, itemClass, scrollAnchor }: Structure): PartContract[] => [
  {
    part: 'MessageScroller',
    selector: '[data-slot="scroll-area"]',
    slot: 'scroll-area',
    attributes: settledEdges,
    classes: present('group/message-scroller', 'relative', 'flex', 'min-h-0', 'flex-col', 'overflow-hidden', userClass),
  },
  {
    part: 'ScrollAreaViewport',
    selector: 'section[data-slot="scroll-area-viewport"]',
    role: 'region',
    name: label ?? 'Messages',
    slot: 'scroll-area-viewport',
    attributes: settledEdges,
    classes: present(
      'size-full',
      'min-h-0',
      'min-w-0',
      'scrollbar-thin',
      'scrollbar-gutter-stable',
      'overflow-y-auto',
      'overscroll-contain',
      'contain-content',
      'data-[scrollable=end]:scroll-fade-b',
      'data-[scrollable=start]:scroll-fade-t',
      'data-[scrollable=start_end]:scroll-fade-y',
      'data-autoscrolling:scrollbar-thumb-transparent',
      'data-autoscrolling:scrollbar-track-transparent',
      'data-pending-scroll:invisible',
      viewportClass,
    ),
  },
  {
    part: 'ScrollAreaViewport content',
    selector: '[data-slot="scroll-area-viewport"] > [data-slot="scroll-area-content"]',
    slot: 'scroll-area-content',
    classes: ['flex', 'min-h-full', 'flex-col'],
    absent: present(viewportClass),
  },
  {
    part: 'MessageScrollerContent',
    selector: '[data-slot="scroll-area-content"] > [data-slot="message-scroller-content"]',
    role: 'log',
    name: 'Chat transcript',
    slot: 'message-scroller-content',
    attributes: { 'aria-relevant': 'additions' },
    classes: present('flex', 'h-max', 'min-h-full', 'grow', 'flex-col', contentClass ?? 'gap-6'),
    absent: contentClass ? ['gap-6'] : [],
  },
  {
    part: 'MessageScrollerItem',
    selector: '[data-slot="message-scroller-content"] > [data-slot="message-scroller-item"]',
    slot: 'message-scroller-item',
    attributes: { 'data-message-id': 'm1', 'data-scroll-anchor': String(scrollAnchor ?? false) },
    classes: present('min-w-0', itemClass ?? 'shrink-0', '[contain-intrinsic-size:auto_10rem]', '[content-visibility:auto]'),
    absent: itemClass ? ['shrink-0'] : [],
  },
];

const VARIANTS = [undefined, ...allOf<ButtonVariant>()(['default', 'secondary', 'outline', 'ghost', 'destructive', 'link'])] as const;
const SIZES = [undefined, ...allOf<ButtonSize>()(['default', 'xs', 'sm', 'lg', 'icon', 'icon-xs', 'icon-sm', 'icon-lg'])] as const;
const buttonAxes = {
  direction: [undefined, ...allOf<MessageScrollerDirection>()(['start', 'end'])],
  variant: VARIANTS,
  size: SIZES,
  userClass: [undefined, 'static'],
} as const;
type ButtonInputs = Combination<typeof buttonAxes>;
const buttonTemplate = ({ direction, variant, size, userClass }: ButtonInputs) => `
  <div t0MessageScrollerProvider>
    <div t0MessageScroller>
      <section t0ScrollAreaViewport>
        <div t0MessageScrollerContent aria-label="Chat transcript"><div t0MessageScrollerItem messageId="m1">Hello</div></div>
      </section>
      <button t0MessageScrollerButton ${attrs({ direction, variant, size, class: userClass })}></button>
    </div>
  </div>`;
// The classes shadcn writes on the button, after the Button look and before the user's.
const JUMP =
  'absolute inset-s-1/2 -translate-x-1/2 border-border bg-background text-foreground transition-[translate,scale,opacity] duration-motion-moderate hover:bg-muted hover:text-foreground data-[active=false]:pointer-events-none data-[active=false]:scale-95 data-[active=false]:opacity-0 data-[active=false]:duration-motion-slower data-[active=false]:ease-motion-accelerate data-[active=true]:translate-y-0 data-[active=true]:scale-100 data-[active=true]:opacity-100 data-[active=true]:ease-motion-decelerate data-[direction=end]:bottom-4 data-[direction=end]:data-[active=false]:translate-y-full data-[direction=start]:top-4 data-[direction=start]:data-[active=false]:-translate-y-full rtl:translate-x-1/2 data-[direction=start]:[&_svg]:rotate-180';
const buttonParts = ({ direction = 'end', variant = 'secondary', size = 'icon-sm', userClass }: ButtonInputs): PartContract[] => [
  {
    part: 'MessageScrollerButton',
    selector: 'button[data-slot="button"]',
    role: 'button',
    name: direction === 'end' ? 'Scroll to end' : 'Scroll to start',
    slot: 'button',
    attributes: {
      type: 'button',
      'data-direction': direction,
      'data-variant': variant,
      'data-size': size,
      // One row fits, so there is nowhere to scroll.
      'data-active': 'false',
      inert: '',
      tabindex: '-1',
    },
    classes: override(cn(buttonVariants({ variant, size }), JUMP), userClass).split(' '),
    absent: userClass ? ['absolute'] : [],
  },
  { part: 'MessageScrollerButton icon', selector: 'button[data-slot="button"] > svg', attributes: { 'aria-hidden': 'true' } },
  { part: 'MessageScrollerButton name', selector: 'button[data-slot="button"] > span', classes: ['sr-only'] },
];

// Five pixels from the start: at the start edge with a threshold of 8 or 24, and past it with 0.
const NEAR = 5;
const edgeAxes = {
  scrollEdgeThreshold: [undefined, 0, 24],
  scrollPreviousItemPeek: [undefined, 0],
  preserveScrollOnPrepend: [undefined, false],
} as const;
type Edges = Combination<typeof edgeAxes>;
const edgeTemplate = ({ scrollEdgeThreshold, scrollPreviousItemPeek, preserveScrollOnPrepend }: Edges) => `
  <div t0MessageScrollerProvider defaultScrollPosition="start" ${attrs({ scrollEdgeThreshold, scrollPreviousItemPeek })}>
    <div t0MessageScroller>
      <section t0ScrollAreaViewport ${attrs({ preserveScrollOnPrepend })}>
        <div t0MessageScrollerContent aria-label="Chat transcript">
          <div t0MessageScrollerItem messageId="m1">One</div>
          <div t0MessageScrollerItem messageId="m2">Two</div>
          <div t0MessageScrollerItem messageId="m3">Three</div>
        </div>
      </section>
      <button t0MessageScrollerButton direction="start"></button>
    </div>
  </div>`;
const nearTheStart = async ({ root }: { root: HTMLElement }) => {
  await opened();
  root.querySelector<HTMLElement>(VIEWPORT)!.scrollTop = NEAR;
  await opened();
};
const edgeParts = ({ scrollEdgeThreshold }: Edges): PartContract[] => {
  const atStart = NEAR <= (scrollEdgeThreshold ?? 8);
  const sides = atStart ? 'end' : 'start end';
  return [
    {
      part: 'ScrollAreaViewport start edge',
      selector: '[data-slot="scroll-area-content"] > [data-slot="message-scroller-edge"]:first-child',
      slot: 'message-scroller-edge',
      attributes: { 'data-side': 'start', 'aria-hidden': 'true', class: null },
    },
    {
      part: 'ScrollAreaViewport end edge',
      selector: '[data-slot="scroll-area-content"] > [data-slot="message-scroller-edge"]:last-child',
      slot: 'message-scroller-edge',
      attributes: { 'data-side': 'end', 'aria-hidden': 'true', class: null },
    },
    { part: 'MessageScroller', selector: '[data-slot="scroll-area"]', attributes: { 'data-scrollable': sides } },
    { part: 'ScrollAreaViewport', selector: 'section[data-slot="scroll-area-viewport"]', attributes: { 'data-scrollable': sides } },
    {
      part: 'MessageScrollerButton',
      selector: 'button[data-slot="button"]',
      role: atStart ? undefined : 'button',
      attributes: { 'data-direction': 'start', 'data-active': String(!atStart), inert: atStart ? '' : null },
    },
  ];
};

describe('MessageScroller rules: K3', { timeout: scaled(120_000) }, () => {
  beforeEach(stubLayout);
  afterEach(restoreLayout);

  it('K3: the scroller, its viewport, its log and its rows hold their contract for every combination of inputs', async ({ task }) => {
    holds(
      task,
      await checkVariants({ component: 'message-scroller', axes: structureAxes, imports, template: structureTemplate, parts: structureParts, prepare: opened }),
    );
  });

  it('K3: MessageScrollerButton holds its contract for every direction, variant, size and user class', async ({ task }) => {
    holds(
      task,
      await checkVariants({ component: 'message-scroller', axes: buttonAxes, imports, template: buttonTemplate, parts: buttonParts, prepare: opened }),
    );
  });

  it('K3: the edges and the start button hold their contract for every threshold, peek and prepend setting', async ({ task }) => {
    holds(
      task,
      await checkVariants({ component: 'message-scroller', axes: edgeAxes, imports, template: edgeTemplate, parts: edgeParts, prepare: nearTheStart }),
    );
  });

  it('catches a broken class binding: a MessageScrollerContent that does not bind its classes', async ({ task }) => {
    const Broken = forkPart(MessageScrollerContent, withHost('[class]', undefined));
    const result = await checkVariants({
      component: 'message-scroller',
      axes: structureAxes,
      imports: swap(imports, MessageScrollerContent, Broken),
      template: structureTemplate,
      parts: structureParts,
      prepare: opened,
    });
    catches(task, result, /MessageScrollerContent \[.*contentClass=unset, .*lacks the class gap-6/);
  });

  it('catches a broken direction: a MessageScrollerButton that does not write its direction to the host', async ({ task }) => {
    const Broken = forkPart(MessageScrollerButton, withHost('[attr.data-direction]', undefined));
    const result = await checkVariants({
      component: 'message-scroller',
      axes: buttonAxes,
      imports: swap(imports, MessageScrollerButton, Broken),
      template: buttonTemplate,
      parts: buttonParts,
      prepare: opened,
    });
    catches(task, result, /MessageScrollerButton \[direction=start, .*data-direction is null, expected "start"/);
  });
});

// ---- K4 ----------------------------------------------------------------------------------

const fixture = `
  <button>Before</button>
  <div t0MessageScrollerProvider #chat="t0MessageScrollerProvider">
    <div t0MessageScroller>
      <section t0ScrollAreaViewport>
        <div t0MessageScrollerContent aria-label="Chat transcript">
          <div t0MessageScrollerItem messageId="m1" scrollAnchor>Where is my order?</div>
          <div t0MessageScrollerItem messageId="m2">It left the warehouse today.</div>
          <div t0MessageScrollerItem messageId="m3" scrollAnchor>When does it arrive?</div>
        </div>
      </section>
      <button t0MessageScrollerButton direction="start"></button>
      <button t0MessageScrollerButton></button>
    </div>
    <output>{{ chat.visibility().visibleMessageIds.join(' ') }} after {{ chat.visibility().currentAnchorId }}</output>
  </div>
  <button>After</button>`;

const ROWS = 3;
const START = 'Scroll to start';
const END = 'Scroll to end';
const viewportOf = (body: HTMLElement) => body.querySelector<HTMLElement>(VIEWPORT)!;
const control = (name: string) => (body: HTMLElement) =>
  [...body.querySelectorAll('button')].find((element) => element.textContent?.trim() === name);
const rowAt = (body: HTMLElement) => Math.round(viewportOf(body).scrollTop / ROW);

// A smooth scroll is a spring in ui-sdk that takes about a second. Two seconds after a step it is at rest.
const REST_MS = 2_000;
const atRest = (step: Step): Step => ({
  ...step,
  run: async (user, body) => {
    await step.run(user, body);
    await wait(REST_MS).run(user, body);
  },
});
// What a wheel or a drag of the scrollbar does: the browser moves the viewport and says so.
const scrollBy = (name: string, rows: number): Step => ({
  name,
  run: async (_user, body) => {
    viewportOf(body).scrollTop += rows * ROW;
  },
});

const steps = [
  press('Tab'),
  press('Shift+Tab'),
  press('Enter'),
  press('Space'),
  click(START, control(START)),
  click(END, control(END)),
  scrollBy('scroll up one row', -1),
  scrollBy('scroll down one row', 1),
].map(atRest);

// The reference model, from shadcn's message-scroller docs: a jump button is live while there are
// rows out of view on its side and leaves the Tab order when there are none, a press scrolls to
// that end, and focus is never left on a button that went inert: the viewport takes it.
// `row` is the first row in view, from 0. `page` is focus outside every control.
type Focus = 'page' | 'Before' | 'messages' | typeof START | typeof END | 'After';
interface State {
  readonly row: number;
  readonly focus: Focus;
}
const order = (row: number): Focus[] => ['Before', 'messages', ...(row > 0 ? [START] : []), ...(row < ROWS - 1 ? [END] : []), 'After'] as Focus[];
const tab = ({ row, focus }: State, by: 1 | -1): Focus => {
  const stops = order(row);
  if (focus === 'page') return by === 1 ? stops[0]! : stops.at(-1)!;
  return stops[stops.indexOf(focus) + by] ?? 'page';
};
const moved = (row: number, focus: Focus): State => ({ row, focus: order(row).includes(focus) || focus === 'page' ? focus : 'messages' });

const model: Model<State> = {
  initial: { row: ROWS - 1, focus: 'page' },
  next(state, step) {
    const { row, focus } = state;
    if (step === 'press Tab') return { row, focus: tab(state, 1) };
    if (step === 'press Shift+Tab') return { row, focus: tab(state, -1) };
    if (step === `click ${START}`) return moved(0, START);
    if (step === `click ${END}`) return moved(ROWS - 1, END);
    if (step === 'scroll up one row') return moved(Math.max(0, row - 1), focus);
    if (step === 'scroll down one row') return moved(Math.min(ROWS - 1, row + 1), focus);
    if (step === 'press Enter' || step === 'press Space') {
      if (focus === START) return moved(0, focus);
      if (focus === END) return moved(ROWS - 1, focus);
    }
    return state;
  },
  view(body) {
    const active = body.ownerDocument.activeElement;
    const focus = !active || active === body ? 'page' : active.matches(VIEWPORT) ? 'messages' : active.textContent?.trim();
    return { row: rowAt(body), focus: focus as Focus };
  },
};

const jumpButtonsMatchTheEdges: Invariant = {
  name: 'a jump button is live exactly while rows are out of view on its side, and the viewport says which sides',
  check: ({ body }) => {
    const row = rowAt(body);
    const sides = [
      [START, 'start', row > 0],
      [END, 'end', row < ROWS - 1],
    ] as const;
    for (const [name, , live] of sides) {
      const button = control(name)(body)!;
      if (button.getAttribute('data-active') !== String(live) || button.hasAttribute('inert') === live)
        return `with row ${row + 1} of ${ROWS} in view, ${name} has data-active="${button.getAttribute('data-active')}" and ${button.hasAttribute('inert') ? 'is' : 'is not'} inert`;
    }
    const edges = sides.flatMap(([, side, live]) => (live ? [side] : [])).join(' ') || null;
    const view = viewportOf(body);
    if (view.getAttribute('data-scrollable') !== edges)
      return `with row ${row + 1} of ${ROWS} in view, the viewport has data-scrollable="${view.getAttribute('data-scrollable')}", expected ${JSON.stringify(edges)}`;
    return view.hasAttribute('data-pending-scroll') || view.hasAttribute('data-autoscrolling')
      ? 'the viewport is at rest and still says it is opening or scrolling to the end'
      : undefined;
  },
};

const ANCHORS = ['m1', 'm1', 'm3'];
const theProviderReportsTheRowInView: Invariant = {
  name: 'the provider reports the row in view and the anchor at or above it',
  check: ({ body }) => {
    const row = rowAt(body);
    const expected = `m${row + 1} after ${ANCHORS[row]}`;
    const shown = body.querySelector('output')!.textContent?.trim();
    return shown === expected ? undefined : `with row ${row + 1} of ${ROWS} in view, the provider reports "${shown}", expected "${expected}"`;
  },
};

// ---- K4, a transcript that grows -----------------------------------------------------------

interface Grown {
  messages: { id: string; anchor: boolean }[];
  send(): void;
  earlier(): void;
}
// A turn is sent once and earlier rows load once, so the states are finite.
const grown = (): Grown => ({
  messages: [
    { id: 'm1', anchor: true },
    { id: 'm2', anchor: false },
    { id: 'm3', anchor: true },
  ],
  send(this: Grown) {
    if (!this.messages.some((message) => message.id === 'm4')) this.messages = [...this.messages, { id: 'm4', anchor: true }];
  },
  earlier(this: Grown) {
    if (this.messages[0]!.id !== 'e1') this.messages = [{ id: 'e1', anchor: false }, { id: 'e2', anchor: false }, ...this.messages];
  },
});
const growing = `
  <div t0MessageScrollerProvider #chat="t0MessageScrollerProvider">
    <div t0MessageScroller>
      <section t0ScrollAreaViewport>
        <div t0MessageScrollerContent aria-label="Chat transcript">
          @for (message of messages; track message.id) {
            <div t0MessageScrollerItem [messageId]="message.id" [scrollAnchor]="message.anchor">{{ message.id }}</div>
          }
        </div>
      </section>
      <button t0MessageScrollerButton direction="start"></button>
      <button t0MessageScrollerButton></button>
    </div>
    <output>{{ chat.visibility().visibleMessageIds.join(' ') }} after {{ chat.visibility().currentAnchorId }}</output>
    <button (click)="send()">Send</button>
    <button (click)="earlier()">Earlier</button>
  </div>`;

// What the app does when a message is sent or history arrives: it changes the rows. Focus stays put.
const app = (name: string, label: string): Step => ({
  name,
  run: async (_user, body) => {
    control(label)(body)!.click();
  },
});
const growthSteps = [
  app('send a turn', 'Send'),
  app('load earlier rows', 'Earlier'),
  scrollBy('scroll up one row', -1),
  scrollBy('scroll down one row', 1),
].map(atRest);

// The reference model, from shadcn's message-scroller docs: a new turn settles at the top of the
// viewport under `scrollPreviousItemPeek` of the row before it, 64 by default, and rows that load
// above leave the rows in view where they are. The viewport is one row tall here, so the turn
// never fits with room to spare and the end of it stays 64 below the fold.
// `top` is the scroll position in pixels.
const PEEK = 64;
const THRESHOLD = 8;
interface Growth {
  readonly above: number;
  readonly turn: boolean;
  readonly top: number;
}
const countOf = ({ above, turn }: Growth) => ROWS + above + (turn ? 1 : 0);
const endOf = (state: Growth) => (countOf(state) - 1) * ROW;
const growth: Model<Growth> = {
  initial: { above: 0, turn: false, top: (ROWS - 1) * ROW },
  next(state, step) {
    if (step === 'send a turn') return state.turn ? state : { ...state, turn: true, top: countOf(state) * ROW - PEEK };
    if (step === 'load earlier rows') return state.above ? state : { ...state, above: 2, top: state.top + 2 * ROW };
    if (step === 'scroll up one row') return { ...state, top: Math.max(0, state.top - ROW) };
    if (step === 'scroll down one row') return { ...state, top: Math.min(endOf(state), state.top + ROW) };
    return state;
  },
  view(body) {
    const ids = [...body.querySelectorAll('[data-message-id]')].map((row) => row.getAttribute('data-message-id'));
    return { above: ids.indexOf('m1'), turn: ids.includes('m4'), top: viewportOf(body).scrollTop };
  },
};

const jumpButtonsMatchTheThreshold: Invariant = {
  name: 'a jump button is live exactly while its edge is more than the threshold away, and the viewport says which sides',
  check: ({ body }) => {
    const view = viewportOf(body);
    const top = view.scrollTop;
    const end = view.scrollHeight - view.clientHeight;
    const sides = [
      [START, 'start', top > THRESHOLD],
      [END, 'end', end - top > THRESHOLD],
    ] as const;
    for (const [name, , live] of sides) {
      const button = control(name)(body)!;
      if (button.getAttribute('data-active') !== String(live) || button.hasAttribute('inert') === live)
        return `at ${top} of ${end}, ${name} has data-active="${button.getAttribute('data-active')}" and ${button.hasAttribute('inert') ? 'is' : 'is not'} inert`;
    }
    const edges = sides.flatMap(([, side, live]) => (live ? [side] : [])).join(' ') || null;
    if (view.getAttribute('data-scrollable') !== edges)
      return `at ${top} of ${end}, the viewport has data-scrollable="${view.getAttribute('data-scrollable')}", expected ${JSON.stringify(edges)}`;
    return view.hasAttribute('data-pending-scroll') || view.hasAttribute('data-autoscrolling')
      ? 'the viewport is at rest and still says it is opening or scrolling to the end'
      : undefined;
  },
};

const theProviderReportsTheRowsInView: Invariant = {
  name: 'the provider reports every row that meets the viewport and the anchor at or above the first of them',
  check: ({ body }) => {
    const top = viewportOf(body).scrollTop;
    const rows = [...body.querySelectorAll('[data-message-id]')];
    const inView = rows.filter((_row, index) => ROW * (index + 1) > top && ROW * index < top + ROW);
    const anchor = rows
      .slice(0, rows.indexOf(inView[0]!) + 1)
      .filter((row) => row.getAttribute('data-scroll-anchor') === 'true')
      .at(-1);
    const expected = `${inView.map((row) => row.getAttribute('data-message-id')).join(' ')} after ${anchor?.getAttribute('data-message-id') ?? ''}`;
    const shown = body.querySelector('output')!.textContent?.trim();
    return shown === expected.trim() ? undefined : `at ${top}, the provider reports "${shown}", expected "${expected.trim()}"`;
  },
};

const growthExploration = (parts: readonly unknown[]) => ({
  component: 'message-scroller',
  mount: () => mount(growing, parts, { ...grown() }),
  start: [wait(REST_MS)],
  steps: growthSteps,
  model: growth,
  invariants: [...COMMON, jumpButtonsMatchTheThreshold, theProviderReportsTheRowsInView],
  bound: { depth: 12 },
});

const exploration = (parts: readonly unknown[]) => ({
  component: 'message-scroller',
  mount: () => mount(fixture, parts),
  // The opening scroll waits a frame for the rows, and ui-sdk measures the edges after it.
  start: [wait(REST_MS)],
  steps,
  model,
  invariants: [...COMMON, jumpButtonsMatchTheEdges, theProviderReportsTheRowInView],
});

describe('MessageScroller rules: K4', { timeout: scaled(120_000) }, () => {
  beforeEach(stubLayout);
  afterEach(restoreLayout);

  it('K4: every reachable state agrees with the model and keeps the focus, edge and visibility invariants', async ({ task }) => {
    holds(task, await explore(exploration(imports)));
  });

  it('K4: a transcript that grows at either end agrees with the model in every reachable state', async ({ task }) => {
    holds(task, await explore(growthExploration(imports)));
  });

  it('catches a broken button: a MessageScrollerButton that stays in the Tab order with nowhere to scroll', async ({ task }) => {
    const Broken = forkPart(MessageScrollerButton, withHost('[attr.tabindex]', undefined));
    const result = await explore(exploration(swap(imports, MessageScrollerButton, Broken)));
    catches(task, result, /focus is never in hidden content: focus is on button, which is hidden, inert or aria-hidden/);
  });

  it('catches a broken viewport: a ScrollAreaViewport that does not say which sides have rows out of view', async ({ task }) => {
    const Broken = forkPart(ScrollAreaViewport, withHost('[attr.data-scrollable]', undefined));
    const result = await explore(exploration(swap(imports, ScrollAreaViewport, Broken)));
    catches(task, result, /the viewport has data-scrollable="null", expected "start"/);
  });
});
