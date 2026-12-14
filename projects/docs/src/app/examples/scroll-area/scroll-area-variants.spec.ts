// The demos of the scroll area page, as a reader and an agent find them: each scrolling region is named
// after what it holds, holds every item, draws the scrollbar for its axis, and is usable through ui-sdk's
// bridge (K5). The lead preview is the component's own demo, so it is checked here as part of the page.
import '../../../testing/jsdom';
import { type Type } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { render, screen } from '@testing-library/angular';
import { checkAgentReady, probeBridge } from '../../../../../registry/testing/agent';
import { PreviewLanguage } from '../../docs/preview/language';
import { ScrollAreaDemo } from '../scroll-area-demo';
import { ScrollAreaFadeDemo } from './fade-demo';
import { ScrollAreaHorizontalDemo } from './horizontal-demo';
import { ScrollAreaRtlDemo } from './rtl-demo';

const DEMOS: readonly (readonly [key: string, demo: Type<unknown>])[] = [
  ['scroll-area', ScrollAreaDemo],
  ['scroll-area-horizontal', ScrollAreaHorizontalDemo],
  ['scroll-area-fade', ScrollAreaFadeDemo],
  ['scroll-area-rtl', ScrollAreaRtlDemo],
];

const orientations = (root: Element): (string | null)[] =>
  [...root.querySelectorAll('[data-slot="scroll-area-scrollbar"]')].map((bar) => bar.getAttribute('data-orientation'));

describe('scroll area page demos', () => {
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

  it('puts the fifty tags of the lead demo in a region named Tags, with one vertical scrollbar', async () => {
    const { container } = await render(ScrollAreaDemo);
    const region = screen.getByRole('region', { name: 'Tags' });
    expect(region.getAttribute('data-slot')).toBe('scroll-area-viewport');
    expect(region.textContent).toContain('v1.2.0-beta.50');
    expect(region.textContent).toContain('v1.2.0-beta.1');
    expect(orientations(container)).toEqual(['vertical']);
  });

  it('puts the three photos of the horizontal demo in a region named Artwork, with a horizontal scrollbar', async () => {
    const { container } = await render(ScrollAreaHorizontalDemo);
    const region = screen.getByRole('region', { name: 'Artwork' });
    const photos = [...region.querySelectorAll('img')].map((image) => image.getAttribute('alt'));
    expect(photos).toEqual(['Photo by Ornella Binni', 'Photo by Tom Byrom', 'Photo by Vladimir Malyavko']);
    expect(orientations(container)).toContain('horizontal');
  });

  it('fades both regions of the fade demo, with a horizontal scrollbar on the row of topics alone', async () => {
    await render(ScrollAreaFadeDemo);
    const topics = screen.getByRole('region', { name: 'Topics' });
    const releases = screen.getByRole('region', { name: 'Releases' });
    expect([topics, releases].map((region) => region.getAttribute('data-fade'))).toEqual(['', '']);
    expect([topics, releases].map((region) => orientations(region.parentElement!))).toEqual([['vertical', 'horizontal'], ['vertical']]);
  });

  it('draws the RTL demo in Arabic by default, and follows a new language with its direction and region name', async () => {
    const preview = new PreviewLanguage();
    const { container, fixture } = await render(ScrollAreaRtlDemo, { providers: [{ provide: PreviewLanguage, useValue: preview }] });
    const root = container.querySelector('[t0ScrollArea]')!;
    expect(root.getAttribute('dir')).toBe('rtl');
    expect(screen.getByRole('region', { name: 'العلامات' })).toBeTruthy();

    preview.language.set('he');
    fixture.detectChanges();
    expect(root.getAttribute('dir')).toBe('rtl');
    expect(screen.getByRole('region', { name: 'תגיות' })).toBeTruthy();

    preview.language.set('en');
    fixture.detectChanges();
    expect(root.getAttribute('dir')).toBe('ltr');
    expect(screen.getByRole('region', { name: 'Tags' })).toBeTruthy();
  });
});
