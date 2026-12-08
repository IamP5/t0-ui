// The demos of the scroll-fade page, as a reader and an agent find them: each scroller is a region named
// after what it holds, carries the utility its section is about, and holds every item. The fade is CSS, so
// jsdom checks the classes and Chromium (verification/layout/component-preview.test.ts) checks the frame.
import '../../../testing/jsdom';
import { type Type } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { render, within } from '@testing-library/angular';
import { checkAgentReady, probeBridge } from '../../../../../registry/testing/agent';
import { PreviewLanguage } from '../../docs/preview/language';
import { ScrollFadeEdgeDemo } from './edge-demo';
import { ScrollFadeHorizontalDemo } from './horizontal-demo';
import { ScrollFadeNoneDemo } from './none-demo';
import { ScrollFadeOverflowDemo } from './overflow-demo';
import { ScrollFadeRtlDemo } from './rtl-demo';
import { ScrollFadeSizeDemo } from './size-demo';
import { ScrollFadeVerticalDemo } from './vertical-demo';

const DEMOS: readonly (readonly [key: string, demo: Type<unknown>])[] = [
  ['scroll-fade-vertical', ScrollFadeVerticalDemo],
  ['scroll-fade-overflow', ScrollFadeOverflowDemo],
  ['scroll-fade-horizontal', ScrollFadeHorizontalDemo],
  ['scroll-fade-edge', ScrollFadeEdgeDemo],
  ['scroll-fade-size', ScrollFadeSizeDemo],
  ['scroll-fade-none', ScrollFadeNoneDemo],
  ['scroll-fade-rtl', ScrollFadeRtlDemo],
];

const region = (container: Element, name: string) => within(container as HTMLElement).getByRole('region', { name });
const classesOf = (container: Element, name: string) => region(container, name).className.split(/\s+/);
const itemsOf = (container: Element, name: string) => [...region(container, name).querySelectorAll('.bg-muted')].map((item) => item.textContent?.trim());

describe('scroll-fade page demos', () => {
  // One bridge for the file: it has no `destroy` and remembers what earlier tests removed.
  const bridge = probeBridge();

  it.each(DEMOS)('%s is agent-ready', async (key, demo) => {
    TestBed.resetTestingModule();
    const fixture = TestBed.createComponent(demo);
    fixture.detectChanges();
    await fixture.whenStable();
    try {
      expect((await checkAgentReady(bridge, fixture, key)).failures.join('\n')).toBe('');
    } finally {
      fixture.destroy();
    }
  });

  it('fades a vertical list of twelve items', async () => {
    const { container } = await render(ScrollFadeVerticalDemo);
    expect(classesOf(container, 'Twelve items')).toEqual(expect.arrayContaining(['scroll-fade', 'overflow-y-auto', 'h-72']));
    expect(itemsOf(container, 'Twelve items')).toHaveLength(12);
  });

  it('fades a list of three items that does not overflow', async () => {
    const { container } = await render(ScrollFadeOverflowDemo);
    expect(classesOf(container, 'Three items')).toEqual(expect.arrayContaining(['scroll-fade', 'overflow-y-auto']));
    expect(itemsOf(container, 'Three items')).toEqual(['Item 1', 'Item 2', 'Item 3']);
  });

  it('fades twelve teams that scroll sideways', async () => {
    const { container } = await render(ScrollFadeHorizontalDemo);
    expect(classesOf(container, 'Teams')).toEqual(expect.arrayContaining(['scroll-fade-x', 'overflow-x-auto']));
    expect(itemsOf(container, 'Teams')).toHaveLength(12);
  });

  it('puts one edge utility on each of four scrollers, under a caption that names it', async () => {
    const { container } = await render(ScrollFadeEdgeDemo);
    const edges = [
      ['Tasks, faded at the top', 'scroll-fade-t'],
      ['Tasks, faded at the bottom', 'scroll-fade-b'],
      ['Teams, faded at the start', 'scroll-fade-s'],
      ['Teams, faded at the end', 'scroll-fade-e'],
    ] as const;
    for (const [name, utility] of edges) expect(classesOf(container, name)).toContain(utility);
    expect([...container.querySelectorAll('p.font-mono')].map((caption) => caption.textContent?.trim())).toEqual(edges.map(([, utility]) => utility));
  });

  it('sets a small and a large fade size', async () => {
    const { container } = await render(ScrollFadeSizeDemo);
    expect(classesOf(container, 'Items with a small fade')).toContain('scroll-fade-4');
    expect(classesOf(container, 'Items with a large fade')).toContain('scroll-fade-24');
  });

  it('turns the fade off on the second scroller of the none demo only', async () => {
    const { container } = await render(ScrollFadeNoneDemo);
    expect(classesOf(container, 'Items with the fade')).not.toContain('scroll-fade-none');
    expect(classesOf(container, 'Items without a fade')).toEqual(expect.arrayContaining(['scroll-fade', 'scroll-fade-none']));
  });

  it('draws the RTL demo in Arabic by default, and follows a new language with its direction and names', async () => {
    const preview = new PreviewLanguage();
    const { container, fixture } = await render(ScrollFadeRtlDemo, { providers: [{ provide: PreviewLanguage, useValue: preview }] });
    const root = container.querySelector('[dir]')!;
    expect(root.getAttribute('dir')).toBe('rtl');
    expect(itemsOf(container, 'الفرق')).toHaveLength(10);

    preview.language.set('en');
    fixture.detectChanges();
    expect(root.getAttribute('dir')).toBe('ltr');
    expect(itemsOf(container, 'Teams')[0]).toBe('Design');
  });
});
