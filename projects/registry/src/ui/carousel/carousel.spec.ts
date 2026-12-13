import { render, screen, waitFor, within } from '@testing-library/angular';
import userEvent from '@testing-library/user-event';
import { createAgent } from '@ui-sdk/angular/agent';
import type { CarouselPageChange } from '@ui-sdk/angular/carousel';
import { Carousel, CarouselItem, CarouselNext, CarouselPrevious, CarouselViewport, createCarouselController } from './carousel';
import { scaled } from '../../../testing/timeouts';

// `more` and `closed` summarize components the snapshot left out; they are not controls.
const summaries = ['more', 'closed'];
const agent = createAgent();
const imports = [Carousel, CarouselItem, CarouselNext, CarouselPrevious, CarouselViewport];

// jsdom has no layout. Each slide fills a viewport of `SLIDE` px along the carousel's axis, and the
// viewport keeps the scroll position ui-sdk writes, so the primitive measures one page per slide.
const SLIDE = 100;
const scrolled = new WeakMap<Element, { left: number; top: number }>();
const slotOf = (element: Element) => element.getAttribute('data-slot');
const viewportOf = (element: Element) => element.closest('[data-slot="carousel-viewport"]');
const slidesOf = (element: Element) => [...(viewportOf(element)?.querySelectorAll('[data-slot="carousel-item"]') ?? [])];
const vertical = (element: Element) => viewportOf(element)?.getAttribute('data-orientation') === 'vertical';
const sized = (element: Element) => (slotOf(element) === 'carousel-viewport' || slotOf(element) === 'carousel-item' ? SLIDE : 0);
const offset = (element: Element, along: boolean) =>
  slotOf(element) === 'carousel-item' && along ? SLIDE * slidesOf(element).indexOf(element) : 0;
const extent = (element: Element, along: boolean) =>
  slotOf(element) === 'carousel-viewport' && along ? SLIDE * slidesOf(element).length : sized(element);
function stubLayout() {
  const html = HTMLElement.prototype;
  const base = Element.prototype;
  vi.spyOn(html, 'offsetWidth', 'get').mockImplementation(function (this: HTMLElement) {
    return sized(this);
  });
  vi.spyOn(html, 'offsetHeight', 'get').mockImplementation(function (this: HTMLElement) {
    return sized(this);
  });
  vi.spyOn(html, 'offsetLeft', 'get').mockImplementation(function (this: HTMLElement) {
    return offset(this, !vertical(this));
  });
  vi.spyOn(html, 'offsetTop', 'get').mockImplementation(function (this: HTMLElement) {
    return offset(this, vertical(this));
  });
  vi.spyOn(base, 'clientWidth', 'get').mockImplementation(function (this: Element) {
    return sized(this);
  });
  vi.spyOn(base, 'clientHeight', 'get').mockImplementation(function (this: Element) {
    return sized(this);
  });
  vi.spyOn(base, 'scrollWidth', 'get').mockImplementation(function (this: Element) {
    return extent(this, !vertical(this));
  });
  vi.spyOn(base, 'scrollHeight', 'get').mockImplementation(function (this: Element) {
    return extent(this, vertical(this));
  });
  for (const [name, key] of [['scrollLeft', 'left'], ['scrollTop', 'top']] as const) {
    vi.spyOn(base, name, 'get').mockImplementation(function (this: Element) {
      return scrolled.get(this)?.[key] ?? 0;
    });
    vi.spyOn(base, name, 'set').mockImplementation(function (this: Element, px: number) {
      scrolled.set(this, { left: 0, top: 0, ...scrolled.get(this), [key]: px });
      this.dispatchEvent(new Event('scroll'));
    });
  }
}

const carousel = (root = '', content = '') => `
  <div t0Carousel aria-label="Featured" ${root}>
    <div t0CarouselViewport ${content}>
      <div t0CarouselItem>One</div>
      <div t0CarouselItem>Two</div>
      <div t0CarouselItem>Three</div>
    </div>
    <button t0CarouselPrevious></button>
    <button t0CarouselNext></button>
  </div>`;

const previous = () => screen.getByRole('button', { name: 'Previous slide' });
const next = () => screen.getByRole('button', { name: 'Next slide' });
const viewport = () => document.querySelector<HTMLElement>('[data-slot="carousel-viewport"]')!;
/** The slides of the current page, by their text. */
const current = () =>
  [...document.querySelectorAll('[data-slot="carousel-item"][data-active]')].map((slide) => slide.textContent?.trim());
/** The primitive measures its slides a frame after the render. Until then it has one page. */
const measured = () => waitFor(() => expect(next()).not.toHaveAttribute('aria-disabled'));

describe('Carousel', () => {
  beforeEach(stubLayout);
  afterEach(() => vi.restoreAllMocks());

  it('renders a named region of slides, each named by its position, with a previous and a next button', async () => {
    await render(carousel(), { imports });
    const region = screen.getByRole('region', { name: 'Featured' });
    expect(region).toHaveAttribute('data-slot', 'carousel');
    expect(region).toHaveAttribute('aria-roledescription', 'carousel');
    expect(region).toHaveAttribute('data-orientation', 'horizontal');
    expect(viewport().firstElementChild).toHaveAttribute('data-slot', 'carousel-content');
    expect(screen.getByRole('group', { name: '1 of 3' })).toHaveTextContent('One');
    for (const button of [previous(), next()]) {
      expect(button).toHaveAttribute('type', 'button');
      expect(button).toHaveAttribute('data-variant', 'outline');
      expect(button).toHaveAttribute('data-size', 'icon-sm');
    }
  });

  it('pages with its buttons, which are disabled at the ends and stay focusable there', async () => {
    const user = userEvent.setup();
    const change = vi.fn();
    await render(carousel('(pageChange)="change($event)"'), { imports, componentProperties: { change } });
    await measured();
    expect(current()).toEqual(['One']);
    expect(previous()).toHaveAttribute('aria-disabled', 'true');
    expect(previous()).toHaveAttribute('data-disabled');

    await user.click(next());
    expect(current()).toEqual(['Two']);
    expect(previous()).not.toHaveAttribute('aria-disabled');
    await user.click(next());
    expect(current()).toEqual(['Three']);
    expect(next()).toHaveAttribute('aria-disabled', 'true');
    expect(next()).toHaveFocus();
    await user.keyboard('{Enter}');
    expect(current()).toEqual(['Three']);

    await user.click(previous());
    expect(current()).toEqual(['Two']);
    expect(change.mock.calls).toEqual([[2], [3], [2]]);
  });

  it('shows only the current slide to assistive technology once the scroll comes to rest', async () => {
    const user = userEvent.setup();
    await render(carousel(), { imports });
    await measured();
    await user.click(next());
    await waitFor(
      () => expect(screen.getAllByRole('group').map((slide) => slide.textContent?.trim())).toEqual(['Two']),
      { timeout: scaled(5_000) },
    );
    expect(screen.getByText('One')).toHaveAttribute('inert');
  });

  it('pages with the arrow keys, Home and End while its viewport has focus', async () => {
    const user = userEvent.setup();
    await render(carousel(), { imports });
    await measured();
    await user.tab();
    expect(viewport()).toHaveFocus();
    await user.keyboard('{ArrowRight}');
    expect(current()).toEqual(['Two']);
    await user.keyboard('{End}');
    expect(current()).toEqual(['Three']);
    await user.keyboard('{ArrowRight}');
    expect(current()).toEqual(['Three']);
    await user.keyboard('{ArrowLeft}');
    expect(current()).toEqual(['Two']);
    await user.keyboard('{Home}');
    expect(current()).toEqual(['One']);
    expect(viewport()).toHaveFocus();
  });

  it('pages a vertical carousel with the up and down keys, not left and right', async () => {
    const user = userEvent.setup();
    await render(carousel('orientation="vertical"'), { imports });
    await measured();
    expect(screen.getByRole('region', { name: 'Featured' })).toHaveAttribute('data-orientation', 'vertical');
    expect(viewport()).toHaveAttribute('data-orientation', 'vertical');
    await user.tab();
    await user.keyboard('{ArrowRight}');
    expect(current()).toEqual(['One']);
    await user.keyboard('{ArrowDown}');
    expect(current()).toEqual(['Two']);
    await user.keyboard('{ArrowUp}');
    expect(current()).toEqual(['One']);
  });

  it('starts on `defaultPage`, and goes round with `loop`', async () => {
    const user = userEvent.setup();
    await render(carousel('[defaultPage]="3" loop'), { imports });
    await measured();
    expect(current()).toEqual(['Three']);
    expect(previous()).not.toHaveAttribute('aria-disabled');
    await user.click(next());
    expect(current()).toEqual(['One']);
    await user.click(previous());
    expect(current()).toEqual(['Three']);
  });

  it('follows a bound page, and keeps a canceled change off the page', async () => {
    const user = userEvent.setup();
    const reasons: string[] = [];
    const before = (change: CarouselPageChange) => {
      reasons.push(`${change.value} ${change.reason}`);
      if (change.value === 3) change.cancel();
    };
    const { fixture } = await render(carousel('[page]="page" (beforePageChange)="before($event)"'), {
      imports,
      componentProperties: { page: 2, before },
    });
    await measured();
    expect(current()).toEqual(['Two']);
    await user.click(next());
    expect(current()).toEqual(['Two']);
    (fixture.componentInstance as { page: number }).page = 1;
    fixture.detectChanges();
    await fixture.whenStable();
    expect(current()).toEqual(['One']);
    expect(reasons).toEqual(['3 next-press']);
  });

  it('pages from buttons outside it through a controller', async () => {
    const user = userEvent.setup();
    const controller = createCarouselController();
    await render(
      `<button t0CarouselPrevious [controller]="controller"></button>
       <button t0CarouselNext [controller]="controller"></button>
       <div t0Carousel aria-label="Featured" [controller]="controller">
         <div t0CarouselViewport>
           <div t0CarouselItem>One</div>
           <div t0CarouselItem>Two</div>
         </div>
       </div>`,
      { imports, componentProperties: { controller } },
    );
    await measured();
    await user.click(next());
    expect(current()).toEqual(['Two']);
    expect(controller.getPage()).toBe(2);
    expect(controller.setPage(1)).toBe(true);
    await waitFor(() => expect(current()).toEqual(['One']));
  });

  it('exposes the state of the carousel and of a button to the template', async () => {
    const user = userEvent.setup();
    const { container } = await render(
      `<div t0Carousel #featured="t0Carousel" aria-label="Featured">
         <div t0CarouselViewport>
           <div t0CarouselItem>One</div>
           <div t0CarouselItem>Two</div>
         </div>
         <button t0CarouselPrevious #back="t0CarouselPrevious"></button>
         <button t0CarouselNext></button>
         <output>{{ featured.state().page }} of {{ featured.state().pageCount }}, back {{ back.state().disabled ? 'off' : 'on' }}</output>
       </div>`,
      { imports },
    );
    await measured();
    expect(within(container).getByRole('status')).toHaveTextContent('1 of 2, back off');
    await user.click(next());
    expect(within(container).getByRole('status')).toHaveTextContent('2 of 2, back on');
  });

  it('is no carousel while `disabled`: no region, no slide roles, and the buttons hide', async () => {
    await render(carousel('disabled'), { imports });
    expect(screen.queryByRole('region')).toBeNull();
    expect(screen.queryByRole('group')).toBeNull();
    expect(screen.queryByRole('button')).toBeNull();
    expect(screen.getByText('Two')).toBeInTheDocument();
  });

  it('puts `class` on the viewport and `contentClass` on the row of slides, and lets a user class win', async () => {
    await render(
      `<div t0Carousel aria-label="Featured" class="static max-w-xs">
         <div t0CarouselViewport class="overflow-visible rounded-md" contentClass="flex-wrap gap-2">
           <div t0CarouselItem class="basis-1/3">One</div>
         </div>
         <button t0CarouselPrevious class="static" variant="ghost" size="icon"></button>
         <button t0CarouselNext class="rounded-md"></button>
       </div>`,
      { imports },
    );
    const region = screen.getByRole('region', { name: 'Featured' });
    expect(region).toHaveClass('group/carousel', 'static', 'max-w-xs');
    expect(region).not.toHaveClass('relative');
    expect(viewport()).toHaveClass('overflow-visible', 'rounded-md', 'outline-none');
    expect(viewport()).not.toHaveClass('overflow-hidden', 'gap-2');
    const row = viewport().firstElementChild;
    expect(row).toHaveClass('flex', 'flex-wrap', 'gap-2');
    expect(row).not.toHaveClass('rounded-md');
    const slide = screen.getByText('One');
    expect(slide).toHaveClass('basis-1/3', 'shrink-0');
    expect(slide).not.toHaveClass('basis-full');
    expect(previous()).toHaveClass('static', 'size-8', 'rounded-full');
    expect(previous()).not.toHaveClass('absolute', 'size-7');
    expect(previous()).toHaveAttribute('data-variant', 'ghost');
    expect(previous()).toHaveAttribute('data-size', 'icon');
    expect(next()).toHaveClass('rounded-md', 'absolute');
    expect(next()).not.toHaveClass('rounded-full');
  });

  it('puts the gutter on the side away from the edge a slide snaps to, follows a new alignment, and lets a user gutter win', async () => {
    const { rerender } = await render(
      `<div t0Carousel aria-label="Featured" [align]="align" [orientation]="orientation">
         <div t0CarouselViewport [contentClass]="rowClass">
           <div t0CarouselItem [class]="slideClass">One</div>
         </div>
       </div>`,
      { imports, componentProperties: { align: 'start', orientation: 'horizontal', rowClass: '', slideClass: '' } },
    );
    const row = () => viewport().firstElementChild;
    const slide = () => screen.getByText('One');
    expect(row()).toHaveClass('-me-4');
    expect(slide()).toHaveClass('pe-4');
    expect(viewport()).not.toHaveClass('-ms-4', 'ps-4');

    await rerender({ componentProperties: { align: 'center' }, partialUpdate: true });
    expect(row()).toHaveClass('-mx-2');
    expect(row()).not.toHaveClass('-me-4');
    expect(slide()).toHaveClass('px-2');

    await rerender({ componentProperties: { align: 'end', orientation: 'vertical' }, partialUpdate: true });
    expect(row()).toHaveClass('-mt-4', 'flex-col');
    expect(slide()).toHaveClass('pt-4');
    expect(slide()).not.toHaveClass('px-2');

    await rerender({ componentProperties: { rowClass: '-mt-1', slideClass: 'pt-1' }, partialUpdate: true });
    expect(row()).toHaveClass('-mt-1');
    expect(row()).not.toHaveClass('-mt-4');
    expect(slide()).toHaveClass('pt-1');
    expect(slide()).not.toHaveClass('pt-4');
  });

  it('lets an agent find it by name and page it', async () => {
    const change = vi.fn();
    await render(carousel('(pageChange)="change($event)"'), { imports, componentProperties: { change } });
    await measured();
    const entries = agent.snapshot().filter((entry) => !entry.offPage && !summaries.includes(entry.component));
    for (const entry of entries) {
      expect(entry.label, `${entry.component} ${entry.ref} has no name`).toBeTruthy();
    }
    expect(entries.map((entry) => [entry.component, entry.label, entry.actions])).toEqual([
      ['carousel', 'Featured', ['setPage', 'next', 'previous', 'setPlaying', 'play', 'pause']],
    ]);

    const forward = await agent.act({ steps: [{ ref: 'Featured', action: 'next' }] });
    expect(forward.ok, forward.error?.message).toBe(true);
    expect(current()).toEqual(['Two']);
    expect(previous()).not.toHaveAttribute('aria-disabled');
    const last = await agent.act({ steps: [{ ref: 'Featured', action: 'setPage', args: [3] }] });
    expect(last.ok, last.error?.message).toBe(true);
    expect(current()).toEqual(['Three']);
    expect(next()).toHaveAttribute('aria-disabled', 'true');
    const back = await agent.act({ steps: [{ ref: 'Featured', action: 'previous' }] });
    expect(back.ok, back.error?.message).toBe(true);
    expect(current()).toEqual(['Two']);
    expect(change.mock.calls).toEqual([[2], [3], [2]]);

    // Past the last page there is nowhere to go. The step can still report `ok`, so read the page.
    await agent.act({ steps: [{ ref: 'Featured', action: 'setPage', args: [3] }] });
    await agent.act({ steps: [{ ref: 'Featured', action: 'next' }] });
    expect(current()).toEqual(['Three']);
    expect(change.mock.calls).toEqual([[2], [3], [2], [3]]);
  });
});
