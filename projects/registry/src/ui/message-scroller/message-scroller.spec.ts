import { render, screen, waitFor } from '@testing-library/angular';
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

// jsdom has no layout and no IntersectionObserver. Each row is `ROW` tall in a viewport of the same
// height, the viewport keeps the scroll position it is given, and the observer below reads those.
const ROW = 100;
const VIEWPORT = '[data-slot="scroll-area-viewport"]';
const scrolled = new WeakMap<Element, number>();
const isViewport = (element: Element) => element.matches(VIEWPORT);
const rowsOf = (element: Element) => [...(element.closest(VIEWPORT)?.querySelectorAll('[data-message-id]') ?? [])];
const topOf = (element: Element) => scrolled.get(element) ?? 0;

class StubIntersectionObserver {
  readonly #targets = new Set<Element>();
  readonly #root: Element | null;
  readonly #report = () => {
    queueMicrotask(() => {
      if (!this.#root || this.#targets.size === 0) return;
      const box = this.#root.getBoundingClientRect();
      const entries = [...this.#targets].map((target) => {
        const rect = target.getBoundingClientRect();
        return { target, isIntersecting: rect.bottom > box.top && rect.top < box.bottom };
      });
      this.callback(entries as IntersectionObserverEntry[], this as unknown as IntersectionObserver);
    });
  };

  constructor(
    private readonly callback: IntersectionObserverCallback,
    options?: IntersectionObserverInit,
  ) {
    this.#root = (options?.root as Element | null | undefined) ?? null;
    this.#root?.addEventListener('scroll', this.#report);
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
    this.#targets.clear();
  }
}

function stubLayout() {
  vi.stubGlobal('IntersectionObserver', StubIntersectionObserver);
  vi.spyOn(Element.prototype, 'clientHeight', 'get').mockImplementation(function (this: Element) {
    return isViewport(this) ? ROW : 0;
  });
  vi.spyOn(Element.prototype, 'scrollHeight', 'get').mockImplementation(function (this: Element) {
    return isViewport(this) ? ROW * rowsOf(this).length : 0;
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
    if (isViewport(this)) return new DOMRect(0, 0, ROW, ROW);
    const view = this.closest(VIEWPORT);
    const index = rowsOf(this).indexOf(this);
    return view && index >= 0 ? new DOMRect(0, ROW * index - topOf(view), ROW, ROW) : new DOMRect();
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

const view = () => screen.getByRole('region', { name: 'Messages' });
const jump = (name: string) => screen.getByText(name).closest('button')!;
// A smooth scroll is a spring in ui-sdk that takes about a second to come to rest.
const settled = (top: number, shows: string) =>
  waitFor(
    () => {
      expect(view().scrollTop).toBe(top);
      expect(screen.getByRole('status')).toHaveTextContent(shows);
    },
    { timeout: 4_000 },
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
