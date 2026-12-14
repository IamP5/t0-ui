// The variant demos of the slider page, as a reader sees them: each thumb with its name and value, the
// keys that move it, the controlled demo's text following its value, and each demo clean through ui-sdk's bridge (K5).
import '../../../testing/jsdom';
import { type Type } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { render, screen } from '@testing-library/angular';
import userEvent from '@testing-library/user-event';
import { checkAgentReady, probeBridge } from '../../../../../registry/testing/agent';
import { PreviewLanguage } from '../../docs/preview/language';
import { SliderControlledDemo } from './controlled-demo';
import { SliderDisabledDemo } from './disabled-demo';
import { SliderHistogramDemo } from './histogram-demo';
import { SliderMultipleDemo } from './multiple-demo';
import { SliderRangeDemo } from './range-demo';
import { SliderRtlDemo } from './rtl-demo';
import { SliderTooltipDemo } from './tooltip-demo';
import { SliderVerticalDemo } from './vertical-demo';

type Thumb = readonly [name: string, value: string];

// Every thumb of each demo, in the order the demo draws them, as its name and value.
const DEMOS: readonly (readonly [key: string, demo: Type<unknown>, thumbs: readonly Thumb[]])[] = [
  [
    'slider-range',
    SliderRangeDemo,
    [
      ['Minimum price', '25'],
      ['Maximum price', '50'],
    ],
  ],
  [
    'slider-multiple',
    SliderMultipleDemo,
    [
      ['First level', '10'],
      ['Second level', '20'],
      ['Third level', '70'],
    ],
  ],
  [
    'slider-vertical',
    SliderVerticalDemo,
    [
      ['Bass', '50'],
      ['Treble', '25'],
    ],
  ],
  [
    'slider-controlled',
    SliderControlledDemo,
    [
      ['Lowest temperature', '0.3'],
      ['Highest temperature', '0.7'],
    ],
  ],
  ['slider-disabled', SliderDisabledDemo, [['Volume', '50']]],
  ['slider-rtl', SliderRtlDemo, [['مستوى الصوت', '75']]],
  ['slider-tooltip', SliderTooltipDemo, [['Opacity', '60']]],
  [
    'slider-histogram',
    SliderHistogramDemo,
    [
      ['Lowest price', '60'],
      ['Highest price', '185'],
    ],
  ],
];

const thumbs = (): HTMLInputElement[] => screen.getAllByRole<HTMLInputElement>('slider');

describe('slider variant demos', () => {
  it.each(DEMOS)('%s draws its thumbs with their names and values', async (_key, demo, drawn) => {
    await render(demo);
    expect(thumbs().map((thumb) => [thumb.getAttribute('aria-label'), thumb.value])).toEqual(drawn);
    for (const [name, value] of drawn) expect(screen.getByRole<HTMLInputElement>('slider', { name }).value).toBe(value);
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

  it('moves a range thumb by its step of 5, and stops it at its neighbour', async () => {
    const user = userEvent.setup();
    await render(SliderRangeDemo);
    const [low, high] = thumbs();
    expect(screen.getByRole('group', { name: 'Price range' })).toBeTruthy();
    low.focus();
    await user.keyboard('{ArrowRight}');
    expect(low.value).toBe('30');
    await user.keyboard('{End}');
    expect(low.value).toBe('50');
    expect(high.value).toBe('50');
  });

  it('names the group of the multiple demo, and moves its thumbs by steps of 10', async () => {
    const user = userEvent.setup();
    await render(SliderMultipleDemo);
    expect(screen.getByRole('group', { name: 'Levels' })).toBeTruthy();
    const third = screen.getByRole<HTMLInputElement>('slider', { name: 'Third level' });
    third.focus();
    await user.keyboard('{ArrowLeft}');
    expect(third.value).toBe('60');
  });

  it('draws the vertical sliders upright, and ArrowUp raises them', async () => {
    const user = userEvent.setup();
    const { container } = await render(SliderVerticalDemo);
    const sliders = [...container.querySelectorAll('[t0Slider]')];
    expect(sliders.map((slider) => slider.getAttribute('data-orientation'))).toEqual(['vertical', 'vertical']);
    const bass = screen.getByRole<HTMLInputElement>('slider', { name: 'Bass' });
    bass.focus();
    await user.keyboard('{ArrowUp}');
    expect(bass.value).toBe('51');
  });

  it('shows the controlled value beside its label, and follows each step of 0.1', async () => {
    const user = userEvent.setup();
    const { container } = await render(SliderControlledDemo);
    const text = container.querySelector('span')!;
    expect(text.textContent).toBe('0.3, 0.7');
    expect(container.querySelector('label')!.getAttribute('for')).toBe('slider-demo-temperature');
    screen.getByRole<HTMLInputElement>('slider', { name: 'Lowest temperature' }).focus();
    await user.keyboard('{ArrowRight}');
    expect(text.textContent).toBe('0.4, 0.7');
    screen.getByRole<HTMLInputElement>('slider', { name: 'Highest temperature' }).focus();
    await user.keyboard('{ArrowLeft}{ArrowLeft}');
    expect(text.textContent).toBe('0.4, 0.5');
  });

  it('shows the value of the tooltip demo over its thumb, as a screen reader hears it', async () => {
    const user = userEvent.setup();
    const { container } = await render(SliderTooltipDemo);
    const thumb = screen.getByRole('slider', { name: 'Opacity' });
    thumb.focus();
    await user.keyboard('{ArrowRight}');
    expect(container.querySelector('[data-slot="slider-tooltip"]')!.textContent!.trim()).toBe('65%');
    expect(thumb.getAttribute('aria-valuetext')).toBe('65%');
  });

  it('counts the stays of the histogram demo between its thumbs', async () => {
    const user = userEvent.setup();
    const { container } = await render(SliderHistogramDemo);
    const stays = () => Number(container.querySelector('p')!.textContent!.replace(' stays', ''));
    expect(container.querySelector('[data-slot="slider-histogram"]')).not.toBeNull();
    const before = stays();
    screen.getByRole('slider', { name: 'Highest price' }).focus();
    await user.keyboard('{End}');
    expect(stays()).toBeGreaterThan(before);
    screen.getByRole('slider', { name: 'Lowest price' }).focus();
    await user.keyboard('{Home}');
    expect(stays()).toBe(250);
  });

  it('keeps the disabled slider out of reach', async () => {
    const { container } = await render(SliderDisabledDemo);
    expect(screen.getByRole<HTMLInputElement>('slider', { name: 'Volume' }).disabled).toBe(true);
    expect(container.querySelector('[t0Slider]')!.hasAttribute('data-disabled')).toBe(true);
  });

  it('draws the RTL demo right to left in Arabic, where ArrowLeft raises the value', async () => {
    const user = userEvent.setup();
    const { container } = await render(SliderRtlDemo);
    expect(container.querySelector('[t0Slider]')!.getAttribute('dir')).toBe('rtl');
    const thumb = screen.getByRole<HTMLInputElement>('slider', { name: 'مستوى الصوت' });
    thumb.focus();
    await user.keyboard('{ArrowLeft}');
    expect(thumb.value).toBe('76');
  });

  it('draws the RTL demo in the language of the frame around it, and follows a new choice', async () => {
    const preview = new PreviewLanguage();
    preview.language.set('he');
    const { container, fixture } = await render(SliderRtlDemo, { providers: [{ provide: PreviewLanguage, useValue: preview }] });
    const slider = container.querySelector('[t0Slider]')!;
    expect(slider.getAttribute('dir')).toBe('rtl');
    expect(screen.getByRole('slider', { name: 'עוצמת קול' })).toBeTruthy();

    preview.language.set('en');
    fixture.detectChanges();
    expect(slider.getAttribute('dir')).toBe('ltr');
    expect(screen.getByRole('slider', { name: 'Volume' })).toBeTruthy();
  });
});
