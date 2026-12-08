// The demos of the aspect-ratio page, as a reader sees them: each box carries the ratio and width upstream gives it,
// the image fills the box, none gives an agent anything to act on (K5), and the RTL demo follows the frame's language.
import '../../../testing/jsdom';
import { type Type } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { render, screen } from '@testing-library/angular';
import { checkAgentReady, probeBridge } from '../../../../../registry/testing/agent';
import { PreviewLanguage } from '../../docs/preview/language';
import { AspectRatioDemo } from '../aspect-ratio-demo';
import { AspectRatioPortraitDemo } from './portrait-demo';
import { AspectRatioRtlDemo } from './rtl-demo';
import { AspectRatioSquareDemo } from './square-demo';

// The ratio of each demo's box, and the width classes upstream passes it.
const DEMOS: readonly (readonly [key: string, demo: Type<unknown>, ratio: number, width: string])[] = [
  ['aspect-ratio', AspectRatioDemo, 16 / 9, 'w-full max-w-sm'],
  ['aspect-ratio-square', AspectRatioSquareDemo, 1, 'w-full max-w-[12rem]'],
  ['aspect-ratio-portrait', AspectRatioPortraitDemo, 9 / 16, 'w-full max-w-[10rem]'],
  ['aspect-ratio-rtl', AspectRatioRtlDemo, 16 / 9, ''],
];

const boxOf = (container: Element) => container.querySelector<HTMLElement>('[t0AspectRatio]')!;

describe('aspect-ratio page demos', () => {
  it.each(DEMOS)('%s draws one box with its ratio and width, and an image that fills it', async (_key, demo, ratio, width) => {
    const { container } = await render(demo);
    const box = boxOf(container);
    expect(box.getAttribute('data-slot')).toBe('aspect-ratio');
    expect(box.style.getPropertyValue('--ratio')).toBe(String(ratio));
    for (const token of ['relative', 'aspect-(--ratio)', 'rounded-lg', 'bg-muted', ...width.split(' ').filter(Boolean)]) {
      expect(box.classList).toContain(token);
    }
    const image = screen.getByRole('img', { name: 'Photo' });
    expect(image.parentElement).toBe(box);
    for (const token of ['absolute', 'inset-0', 'size-full', 'object-cover']) expect(image.classList).toContain(token);
  });

  // One bridge for the file: it has no `destroy` and remembers what earlier tests removed.
  const bridge = probeBridge();

  it.each(DEMOS)('%s is agent-ready and gives an agent nothing to act on', async (key, demo) => {
    TestBed.resetTestingModule();
    const fixture = TestBed.createComponent(demo);
    fixture.detectChanges();
    await fixture.whenStable();
    try {
      const result = await checkAgentReady(bridge, fixture, key);
      expect(result.failures.join('\n')).toBe('');
      expect(result.entries).toBe(0);
    } finally {
      fixture.destroy();
    }
  });

  it('draws the RTL demo right to left in Arabic by default, captioned under the box', async () => {
    const { container } = await render(AspectRatioRtlDemo);
    const figure = container.querySelector('figure')!;
    expect(figure.getAttribute('dir')).toBe('rtl');
    expect(figure.querySelector('figcaption')!.textContent!.trim()).toBe('منظر طبيعي جميل');
  });

  it('draws the RTL demo in the language of its frame, and follows a new choice', async () => {
    const preview = new PreviewLanguage();
    preview.language.set('he');
    const { container, fixture } = await render(AspectRatioRtlDemo, { providers: [{ provide: PreviewLanguage, useValue: preview }] });
    const figure = container.querySelector('figure')!;
    expect(figure.getAttribute('dir')).toBe('rtl');
    expect(figure.querySelector('figcaption')!.textContent!.trim()).toBe('נוף יפה');

    preview.language.set('en');
    fixture.detectChanges();
    expect(figure.getAttribute('dir')).toBe('ltr');
    expect(figure.querySelector('figcaption')!.textContent!.trim()).toBe('Beautiful landscape');
  });
});
