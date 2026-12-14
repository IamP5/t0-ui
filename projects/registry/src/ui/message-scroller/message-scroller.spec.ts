import { render, screen, waitFor, within } from '@testing-library/angular';
import userEvent from '@testing-library/user-event';
import { createAgent } from '@ui-sdk/angular/agent';
import {
  MessageScroller,
  MessageScrollerButton,
  MessageScrollerContent,
  MessageScrollerItem,
  MessageScrollerProvider,
  ScrollAreaViewport,
} from './message-scroller';
import { scaled } from '../../../testing/timeouts';

// `more` and `closed` summarize components the snapshot left out; they are not controls.
const summaries = ['more', 'closed'];
const agent = createAgent();

const imports = [
  MessageScroller,
  MessageScrollerButton,
  MessageScrollerContent,
  MessageScrollerItem,
  MessageScrollerProvider,
  ScrollAreaViewport,
];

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

const transcript = (provider = '', scroller = '') => `
  <div t0MessageScrollerProvider #chat="t0MessageScrollerProvider" ${provider}>
    <div t0MessageScroller class="h-64" ${scroller}>
      <section t0ScrollAreaViewport>
        <div t0MessageScrollerContent aria-label="Chat transcript">
          <div t0MessageScrollerItem messageId="m1" scrollAnchor>Where is my order?</div>
          <div t0MessageScrollerItem messageId="m2">It left the warehouse today.</div>
          <div t0MessageScrollerItem messageId="m3" scrollAnchor>When does it arrive?</div>
          <div t0MessageScrollerItem messageId="m4">On Friday.</div>
        </div>
      </section>
      <button t0MessageScrollerButton direction="start"></button>
      <button t0MessageScrollerButton></button>
    </div>
    <button (click)="found = chat.scrollToMessage('m2')">Go to m2</button>
    <button (click)="found = chat.scrollToMessage('m9')">Go to m9</button>
  </div>
  <output>shows {{ chat.visibility().visibleMessageIds.join(' ') }}, anchor {{ chat.visibility().currentAnchorId }}, found {{ found }}</output>`;

// A transcript that grows: a turn or a reply at the end, and two earlier rows at the start.
interface Saved {
  id: string;
  anchor: boolean;
}
const saved = (): Saved[] => ['m1', 'm2', 'm3', 'm4'].map((id, index) => ({ id, anchor: index % 2 === 0 }));
const growing = (provider = '', viewport = '') => `
  <div t0MessageScrollerProvider #chat="t0MessageScrollerProvider" ${provider}>
    <div t0MessageScroller class="h-64">
      <section t0ScrollAreaViewport ${viewport}>
        <div t0MessageScrollerContent aria-label="Chat transcript">
          @for (message of messages; track message.id) {
            <div t0MessageScrollerItem [messageId]="message.id" [scrollAnchor]="message.anchor">{{ message.id }}</div>
          }
        </div>
      </section>
      <button t0MessageScrollerButton></button>
    </div>
    <button (click)="messages = messages.concat([{ id: 'm' + (messages.length + 1), anchor: true }])">Send</button>
    <button (click)="messages = messages.concat([{ id: 'm' + (messages.length + 1), anchor: false }])">Reply</button>
    <button (click)="messages = [{ id: 'e1', anchor: false }, { id: 'e2', anchor: false }].concat(messages)">Earlier</button>
  </div>
  <output>shows {{ chat.visibility().visibleMessageIds.join(' ') }}</output>`;

const view = () => screen.getByRole('region', { name: 'Messages' });
// The page's `<output>`, looked for in the fixture: ui-sdk's shared live regions sit on the body beside it.
const shown = () => within(view().closest<HTMLElement>('body > *')!).getByRole('status');
const rowTop = (id: string) => screen.getByText(id).getBoundingClientRect().top;
const at = (top: number) => waitFor(() => expect(view().scrollTop).toBe(top), { timeout: scaled(4_000) });
const edges = (sides: string) => waitFor(() => expect(view()).toHaveAttribute('data-scrollable', sides));
// Long enough for a scroll that should not happen to have started.
const pause = () => new Promise((resolve) => setTimeout(resolve, 150));
const jump = (name: string) => screen.getByText(name).closest('button')!;
// A smooth scroll is a spring in ui-sdk that takes about a second to come to rest.
const settled = (top: number, shows: string) =>
  waitFor(
    () => {
      expect(view().scrollTop).toBe(top);
      expect(shown()).toHaveTextContent(shows);
    },
    { timeout: scaled(4_000) },
  );
const active = (name: string, value: 'true' | 'false') => waitFor(() => expect(jump(name)).toHaveAttribute('data-active', value));
// ui-sdk measures the overflow when the content resizes. jsdom never resizes it, and a scroll event makes it measure too.
const measure = () => view().dispatchEvent(new Event('scroll'));

describe('MessageScroller', () => {
  beforeEach(stubLayout);
  afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
    delete (Element.prototype as { scrollTo?: unknown }).scrollTo;
  });

  it('renders a named region around a log of rows', async () => {
    await render(transcript(), { imports });
    const log = screen.getByRole('log', { name: 'Chat transcript' });
    expect(view()).toContainElement(log);
    expect(view()).toHaveAttribute('data-slot', 'scroll-area-viewport');
    await waitFor(() => expect(view()).toHaveAttribute('tabindex', '0'));
    expect(log).toHaveAttribute('aria-relevant', 'additions');
    expect(log).toHaveClass('flex', 'flex-col', 'gap-6');
    const rows = [...log.children];
    expect(rows.map((row) => row.getAttribute('data-message-id'))).toEqual(['m1', 'm2', 'm3', 'm4']);
    expect(rows.map((row) => row.getAttribute('data-scroll-anchor'))).toEqual(['true', 'false', 'true', 'false']);
    expect(view().closest('[data-slot="scroll-area"]')).toHaveClass('group/message-scroller', 'h-64');
  });

  it('opens at the end, where the end button is inert and the start button is live', async () => {
    await render(transcript(), { imports });
    await settled(300, 'shows m4, anchor m3');
    await active('Scroll to end', 'false');
    await active('Scroll to start', 'true');
    expect(jump('Scroll to end')).toHaveAttribute('inert');
    expect(jump('Scroll to start')).not.toHaveAttribute('inert');
    expect(view()).toHaveAttribute('data-scrollable', 'start');
    expect(view()).not.toHaveAttribute('data-pending-scroll');
  });

  it('opens at the start with defaultScrollPosition="start"', async () => {
    await render(transcript('defaultScrollPosition="start"'), { imports });
    await settled(0, 'shows m1, anchor m1');
    measure();
    await active('Scroll to end', 'true');
    expect(jump('Scroll to start')).toHaveAttribute('inert');
    expect(view()).toHaveAttribute('data-scrollable', 'end');
  });

  it('opens on the last anchor row with defaultScrollPosition="last-anchor"', async () => {
    await render(transcript('defaultScrollPosition="last-anchor"'), { imports });
    await settled(200, 'shows m3, anchor m3');
    await waitFor(() => expect(view()).toHaveAttribute('data-scrollable', 'start end'));
  });

  it('leaves a gap of scrollMargin above the row it opens on', async () => {
    await render(transcript('defaultScrollPosition="last-anchor" scrollMargin="20"'), { imports });
    await settled(180, 'shows m2 m3, anchor m1');
  });

  it('scrolls to an end from its button, and a press from the keyboard hands focus to the viewport', async () => {
    const user = userEvent.setup();
    await render(transcript(), { imports });
    await settled(300, 'shows m4');
    await active('Scroll to start', 'true');

    await user.click(jump('Scroll to start'));
    await settled(0, 'shows m1, anchor m1');
    await active('Scroll to end', 'true');

    jump('Scroll to end').focus();
    await user.keyboard('{Enter}');
    await settled(300, 'shows m4, anchor m3');
    await waitFor(() => expect(view()).toHaveFocus());
  });

  it('scrolls to one row by its id, and says so when there is no such row', async () => {
    const user = userEvent.setup();
    await render(transcript(), { imports });
    await settled(300, 'shows m4');

    await user.click(screen.getByRole('button', { name: 'Go to m2' }));
    await settled(100, 'shows m2, anchor m1, found true');

    await user.click(screen.getByRole('button', { name: 'Go to m9' }));
    await settled(100, 'shows m2, anchor m1, found false');
  });

  it('counts a position within scrollEdgeThreshold of an edge as at that edge', async () => {
    await render(transcript('defaultScrollPosition="start"'), { imports });
    await settled(0, 'shows m1, anchor m1');

    view().scrollTop = 12;
    await edges('start end');
    view().scrollTop = 5;
    await edges('end');
    await active('Scroll to start', 'false');
    view().scrollTop = 288;
    await edges('start end');
    view().scrollTop = 295;
    await edges('start');
    await active('Scroll to end', 'false');
  });

  it('counts only the edge itself with scrollEdgeThreshold="0"', async () => {
    await render(transcript('defaultScrollPosition="start" scrollEdgeThreshold="0"'), { imports });
    await settled(0, 'shows m1, anchor m1');

    view().scrollTop = 5;
    await edges('start end');
    view().scrollTop = 295;
    await edges('start end');
    view().scrollTop = 300;
    await edges('start');
  });

  it('settles a new turn at the top of the viewport, under a peek of the row before it', async () => {
    const user = userEvent.setup();
    height = 300;
    await render(growing(), { imports, componentProperties: { messages: saved() } });
    await at(100);

    await user.click(screen.getByRole('button', { name: 'Send' }));
    // m5 starts 400 down the rows. It settles 64 below the top, with the end of m4 above it.
    await at(336);
    expect(rowTop('m5')).toBe(64);
    // The log is as tall as the scroll position and one viewport, so the turn is as far as it scrolls.
    expect(screen.getByRole('log').style.minHeight).toBe('636px');
    await waitFor(() => expect(view()).not.toHaveAttribute('data-autoscrolling'));
    await edges('start');

    // The reply fills the room under the turn, and nothing moves.
    await user.click(screen.getByRole('button', { name: 'Reply' }));
    await screen.findByText('m6');
    await pause();
    expect(view().scrollTop).toBe(336);
    expect(rowTop('m5')).toBe(64);
    expect(rowTop('m6')).toBe(164);
  });

  it('keeps the end button inert while the scroller takes a new turn up, and gives it to a reader who scrolls away', async () => {
    const user = userEvent.setup();
    height = 300;
    await render(growing(), { imports, componentProperties: { messages: saved() } });
    await at(100);
    await active('Scroll to end', 'false');
    // Every value of `data-active` from here on. The view is away from its end for as long as the scroll takes.
    const seen: (string | null)[] = [];
    const watcher = new MutationObserver(() => seen.push(jump('Scroll to end').getAttribute('data-active')));
    watcher.observe(jump('Scroll to end'), { attributes: true, attributeFilter: ['data-active'] });

    await user.click(screen.getByRole('button', { name: 'Send' }));
    await waitFor(() => expect(view()).toHaveAttribute('data-autoscrolling'));
    expect(view().scrollTop).toBeLessThan(336);
    expect(jump('Scroll to end')).toHaveAttribute('inert');
    await at(336);
    await waitFor(() => expect(view()).not.toHaveAttribute('data-autoscrolling'));
    await pause();
    watcher.disconnect();
    expect(seen).not.toContain('true');

    view().scrollTop = 100;
    await active('Scroll to end', 'true');
    expect(jump('Scroll to end')).not.toHaveAttribute('inert');
  });

  it('takes the peek from scrollPreviousItemPeek and adds scrollMargin to it', async () => {
    const user = userEvent.setup();
    height = 300;
    await render(growing('scrollPreviousItemPeek="0" scrollMargin="20"'), { imports, componentProperties: { messages: saved() } });
    await at(100);

    await user.click(screen.getByRole('button', { name: 'Send' }));
    await at(380);
    expect(rowTop('m5')).toBe(20);
  });

  it('does not move for a new row that is not an anchor', async () => {
    const user = userEvent.setup();
    height = 300;
    await render(growing(), { imports, componentProperties: { messages: saved() } });
    await at(100);

    await user.click(screen.getByRole('button', { name: 'Reply' }));
    await screen.findByText('m5');
    await pause();
    expect(view().scrollTop).toBe(100);
    expect(screen.getByRole('log').style.minHeight).toBe('');
  });

  it('keeps the first row in view where it is when rows load above it', async () => {
    const user = userEvent.setup();
    height = 300;
    await render(growing(), { imports, componentProperties: { messages: saved() } });
    await at(100);
    await waitFor(() => expect(shown()).toHaveTextContent('shows m2 m3 m4'));
    expect(rowTop('m2')).toBe(0);

    await user.click(screen.getByRole('button', { name: 'Earlier' }));
    await at(300);
    expect(rowTop('m2')).toBe(0);
    expect(rowTop('e2')).toBe(-200);
  });

  it('lets rows that load above push the rows in view down with preserveScrollOnPrepend off', async () => {
    const user = userEvent.setup();
    height = 300;
    await render(growing('', '[preserveScrollOnPrepend]="false"'), { imports, componentProperties: { messages: saved() } });
    await at(100);

    await user.click(screen.getByRole('button', { name: 'Earlier' }));
    await screen.findByText('e1');
    await pause();
    expect(view().scrollTop).toBe(100);
    expect(rowTop('m2')).toBe(200);
  });

  it('merges a class from the user on every part', async () => {
    await render(
      `<div t0MessageScrollerProvider>
         <div t0MessageScroller class="h-64">
           <section t0ScrollAreaViewport class="px-4">
             <div t0MessageScrollerContent aria-label="Chat transcript" class="gap-2">
               <div t0MessageScrollerItem messageId="m1" class="shrink">Hello</div>
             </div>
           </section>
           <button t0MessageScrollerButton class="bottom-2">Latest</button>
         </div>
       </div>`,
      { imports },
    );
    expect(view()).toHaveClass('px-4', 'overflow-y-auto');
    expect(screen.getByRole('log')).toHaveClass('gap-2');
    expect(screen.getByRole('log')).not.toHaveClass('gap-6');
    expect(screen.getByText('Hello')).toHaveClass('shrink', 'min-w-0');
    expect(screen.getByText('Hello')).not.toHaveClass('shrink-0');
    expect(screen.getByText('Latest')).toHaveClass('bottom-2', 'absolute');
  });

  it('shows an agent the transcript and its rows, and lets it scroll to the latest message', async () => {
    await render(transcript('defaultScrollPosition="start"'), { imports });
    await settled(0, 'shows m1, anchor m1');
    measure();
    await active('Scroll to end', 'true');

    const entries = agent
      .snapshot()
      .filter((entry) => !entry.offPage && !summaries.includes(entry.component) && entry.component !== 'button');
    for (const entry of entries) {
      expect(entry.label, `${entry.component} ${entry.ref} has no name`).toBeTruthy();
    }
    expect(entries.map((entry) => [entry.component, entry.label, entry.actions])).toEqual([
      ['scroll-area', 'Messages', []],
      ['message-scroller', 'Chat transcript', ['scrollToEnd', 'scrollToStart', 'scrollToMessage']],
    ]);
    const buttons = agent.snapshot().filter((entry) => entry.component === 'button');
    expect(buttons.map((entry) => [entry.label, entry.actions])).toEqual(
      expect.arrayContaining([
        ['Scroll to start', []],
        ['Scroll to end', ['press']],
      ]),
    );

    const latest = await agent.act({ steps: [{ ref: 'Chat transcript', action: 'scrollToEnd' }] });
    expect(latest.ok, latest.error?.message).toBe(true);
    await settled(300, 'shows m4, anchor m3');

    const row = await agent.act({ steps: [{ ref: 'Chat transcript', action: 'scrollToMessage', args: ['m2'] }] });
    expect(row.ok, row.error?.message).toBe(true);
    await settled(100, 'shows m2, anchor m1');

    const missing = await agent.act({ steps: [{ ref: 'Chat transcript', action: 'scrollToMessage', args: ['m9'] }] });
    expect(missing.ok).toBe(false);
    expect(missing.error?.message).toContain('No message "m9". Messages: m1, m2, m3, m4.');

    const pressed = await agent.act({ steps: [{ ref: 'Scroll to end', action: 'press' }] });
    expect(pressed.ok, pressed.error?.message).toBe(true);
    await settled(300, 'shows m4, anchor m3');
  });
});
