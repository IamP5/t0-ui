// The variant demos of the carousel page, as a reader sees them: each a named carousel of five numbered
// slides with its two buttons, the layout classes each demo passes landing where they act, the counter
// of the API demo following the page, and each demo usable by an agent through ui-sdk's bridge (K5).
import '../../../testing/jsdom';
import { type Type } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { render, screen, waitFor } from '@testing-library/angular';
import userEvent from '@testing-library/user-event';
import { checkAgentReady, probeBridge } from '../../../../../registry/testing/agent';
import { PreviewLanguage } from '../../docs/preview/language';
import { CarouselApiDemo } from './api-demo';
import { CarouselOrientationDemo } from './orientation-demo';
import { CarouselPluginDemo } from './plugin-demo';
import { CarouselRtlDemo } from './rtl-demo';
import { CarouselSizeDemo } from './size-demo';
import { CarouselSpacingDemo } from './spacing-demo';

const DEMOS: readonly (readonly [key: string, demo: Type<unknown>, name: string, slides: readonly string[]])[] = [
  ['carousel-size', CarouselSizeDemo, 'Slides by size', ['1', '2', '3', '4', '5']],
  ['carousel-spacing', CarouselSpacingDemo, 'Slides with narrow spacing', ['1', '2', '3', '4', '5']],
  ['carousel-orientation', CarouselOrientationDemo, 'Vertical slides', ['1', '2', '3', '4', '5']],
  ['carousel-api', CarouselApiDemo, 'Slides with a counter', ['1', '2', '3', '4', '5']],
  ['carousel-plugin', CarouselPluginDemo, 'Autoplaying slides', ['1', '2', '3', '4', '5']],
  ['carousel-rtl', CarouselRtlDemo, 'شرائح مرقمة', ['١', '٢', '٣', '٤', '٥']],
];

const slidesOf = (container: Element) => [...container.querySelectorAll<HTMLElement>('[data-slot="carousel-item"]')];
const viewportOf = (container: Element) => container.querySelector<HTMLElement>('[data-slot="carousel-viewport"]')!;
const rowOf = (container: Element) => container.querySelector<HTMLElement>('[data-slot="carousel-content"]')!;

// jsdom has no layout. Each slide fills a viewport of 100 px, and the viewport keeps the scroll position
// ui-sdk writes, so the carousel measures one page per slide, as projects/registry/src/ui/carousel/carousel.spec.ts does.
function stubLayout() {
  const SLIDE = 100;
  const scrolled = new WeakMap<Element, number>();
  const slot = (element: Element) => element.getAttribute('data-slot');
  const slides = (element: Element) => [...(element.closest('[data-slot="carousel-viewport"]')?.querySelectorAll('[data-slot="carousel-item"]') ?? [])];
  const sized = (element: Element) => (slot(element) === 'carousel-viewport' || slot(element) === 'carousel-item' ? SLIDE : 0);
  const html = HTMLElement.prototype;
  const base = Element.prototype;
  vi.spyOn(html, 'offsetWidth', 'get').mockImplementation(function (this: HTMLElement) {
    return sized(this);
  });
  vi.spyOn(html, 'offsetHeight', 'get').mockImplementation(function (this: HTMLElement) {
    return sized(this);
  });
  vi.spyOn(html, 'offsetLeft', 'get').mockImplementation(function (this: HTMLElement) {
    return slot(this) === 'carousel-item' ? SLIDE * slides(this).indexOf(this) : 0;
  });
  vi.spyOn(base, 'clientWidth', 'get').mockImplementation(function (this: Element) {
    return sized(this);
  });
  vi.spyOn(base, 'clientHeight', 'get').mockImplementation(function (this: Element) {
    return sized(this);
  });
  vi.spyOn(base, 'scrollWidth', 'get').mockImplementation(function (this: Element) {
    return slot(this) === 'carousel-viewport' ? SLIDE * slides(this).length : sized(this);
  });
  vi.spyOn(base, 'scrollLeft', 'get').mockImplementation(function (this: Element) {
    return scrolled.get(this) ?? 0;
  });
  vi.spyOn(base, 'scrollLeft', 'set').mockImplementation(function (this: Element, px: number) {
    scrolled.set(this, px);
    this.dispatchEvent(new Event('scroll'));
  });
}

describe('carousel variant demos', () => {
  it.each(DEMOS)('%s draws a named carousel of five numbered slides with its two buttons', async (_key, demo, name, slides) => {
    const { container } = await render(demo);
    const region = screen.getByRole('region', { name });
    expect(region.getAttribute('aria-roledescription')).toBe('carousel');
    expect(slidesOf(container).map((slide) => slide.textContent!.trim())).toEqual(slides);
    expect(screen.getByRole('button', { name: 'Previous slide' })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Next slide' })).toBeTruthy();
  });

  // One bridge for the file: it has no `destroy` and remembers what earlier tests removed.
  const bridge = probeBridge();

  it.each(DEMOS)('%s is agent-ready', async (key, demo) => {
    TestBed.resetTestingModule();
    const fixture = TestBed.createComponent(demo);
    fixture.detectChanges();
    await fixture.whenStable();
    try {
      const result = await checkAgentReady(bridge, fixture, key);
      expect(result.failures.join('\n')).toBe('');
      expect(result.entries > 0).toBe(true);
    } finally {
      fixture.destroy();
    }
  });

  it('sizes the slides of the size demo to a half, and a third on large screens, in place of a full view', async () => {
    const { container } = await render(CarouselSizeDemo);
    const slide = slidesOf(container)[0];
    expect(slide.classList).toContain('basis-1/2');
    expect(slide.classList).toContain('lg:basis-1/3');
    expect(slide.classList).not.toContain('basis-full');
  });

  it('narrows the gap of the spacing demo on the row, the viewport and each slide, in place of the default gap', async () => {
    const { container } = await render(CarouselSpacingDemo);
    const gap = 'group-data-[orientation=horizontal]/carousel:';
    expect(rowOf(container).classList).toContain(`${gap}-ml-1`);
    expect(rowOf(container).classList).not.toContain(`${gap}-ml-4`);
    expect(viewportOf(container).classList).toContain(`${gap}-ml-1`);
    expect(viewportOf(container).classList).toContain(`${gap}pl-1`);
    expect(viewportOf(container).classList).not.toContain(`${gap}pl-4`);
    expect(slidesOf(container)[0].classList).toContain(`${gap}pl-1`);
    expect(slidesOf(container)[0].classList).not.toContain(`${gap}pl-4`);
  });

  it('stacks the orientation demo vertically, two slides to a 270 px row, with the narrow gap', async () => {
    const { container } = await render(CarouselOrientationDemo);
    expect(screen.getByRole('region', { name: 'Vertical slides' }).getAttribute('data-orientation')).toBe('vertical');
    expect(rowOf(container).classList).toContain('h-[270px]');
    expect(rowOf(container).classList).toContain('group-data-[orientation=vertical]/carousel:-mt-1');
    expect(slidesOf(container)[0].classList).toContain('basis-1/2');
    expect(slidesOf(container)[0].classList).toContain('group-data-[orientation=vertical]/carousel:pt-1');
  });

  describe('with layout', () => {
    beforeEach(stubLayout);
    afterEach(() => vi.restoreAllMocks());

    it('counts the slides of the API demo and follows the page as Next and Previous move it', async () => {
      const user = userEvent.setup();
      await render(CarouselApiDemo);
      await waitFor(() => expect(screen.getByText('Slide 1 of 5')).toBeTruthy());
      await user.click(screen.getByRole('button', { name: 'Next slide' }));
      await user.click(screen.getByRole('button', { name: 'Next slide' }));
      expect(screen.getByText('Slide 3 of 5')).toBeTruthy();
      await user.click(screen.getByRole('button', { name: 'Previous slide' }));
      expect(screen.getByText('Slide 2 of 5')).toBeTruthy();
    });
  });

  it('starts the plugin demo rotating, every 2 seconds', async () => {
    await render(CarouselPluginDemo);
    const region = screen.getByRole('region', { name: 'Autoplaying slides' });
    await waitFor(() => expect(region.hasAttribute('data-playing')).toBe(true));
    expect(region.style.getPropertyValue('--carousel-interval')).toBe('2000ms');
  });

  it('draws the RTL demo right to left in Arabic', async () => {
    await render(CarouselRtlDemo);
    expect(screen.getByRole('region', { name: 'شرائح مرقمة' }).getAttribute('dir')).toBe('rtl');
  });

  it('draws the RTL demo in the language of the frame around it, and follows a new choice', async () => {
    const preview = new PreviewLanguage();
    preview.language.set('he');
    const { container, fixture } = await render(CarouselRtlDemo, { providers: [{ provide: PreviewLanguage, useValue: preview }] });
    const region = screen.getByRole('region', { name: 'שקופיות ממוספרות' });
    expect(region.getAttribute('dir')).toBe('rtl');
    expect(slidesOf(container)[0].textContent!.trim()).toBe('1');

    preview.language.set('en');
    fixture.detectChanges();
    expect(region.getAttribute('dir')).toBe('ltr');
    expect(region.getAttribute('aria-label')).toBe('Numbered slides');
  });
});
