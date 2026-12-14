// The demos of the image compare page, as a reader sees them: two images with their text, one named
// slider at its place, and each demo clean through ui-sdk's bridge (K5).
import '../../../testing/jsdom';
import { type Type } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { render, screen } from '@testing-library/angular';
import userEvent from '@testing-library/user-event';
import { checkAgentReady, probeBridge } from '../../../../../registry/testing/agent';
import { ImageCompareDemo } from '../image-compare-demo';
import { ImageCompareControlledDemo } from './controlled-demo';
import { ImageCompareDisabledDemo } from './disabled-demo';
import { ImageCompareHandleDemo } from './handle-demo';
import { ImageCompareLabelsDemo } from './labels-demo';
import { ImageCompareVerticalDemo } from './vertical-demo';

// Every demo with the name of its slider and its value.
const DEMOS: readonly (readonly [key: string, demo: Type<unknown>, name: string, value: string])[] = [
  ['image-compare', ImageCompareDemo, 'Compare black and white with color', '50'],
  ['image-compare-labels', ImageCompareLabelsDemo, 'Compare the lounge before and after', '50'],
  ['image-compare-vertical', ImageCompareVerticalDemo, 'Compare the meeting room from top to bottom', '50'],
  ['image-compare-handle', ImageCompareHandleDemo, 'Compare with a grip of your own', '50'],
  ['image-compare-controlled', ImageCompareControlledDemo, 'Compare the meeting room', '50'],
  ['image-compare-disabled', ImageCompareDisabledDemo, 'Compare the lounge, disabled', '80'],
];
const slider = (name: string) => screen.getByRole<HTMLInputElement>('slider', { name });

describe('image compare demos', () => {
  it.each(DEMOS)('%s draws two images with their text and one named slider', async (_key, demo, name, value) => {
    const { getAllByRole } = await render(demo);
    const texts = getAllByRole('img').map((image) => image.getAttribute('alt'));
    expect(texts).toHaveLength(2);
    expect(new Set(texts).size).toBe(2);
    expect(texts.every(Boolean)).toBe(true);
    expect(slider(name).value).toBe(value);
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
      expect(result.entries).toBeGreaterThan(0);
    } finally {
      fixture.destroy();
    }
  });

  it('shows one image alone from the buttons of the controlled demo, and reads a key back', async () => {
    const user = userEvent.setup();
    await render(ImageCompareControlledDemo);
    const compare = slider('Compare the meeting room');
    await user.click(screen.getByRole('button', { name: 'Show before' }));
    expect([compare.value, screen.getByText(/% before$/).textContent]).toEqual(['100', '100% before']);
    await user.click(screen.getByRole('button', { name: 'Show after' }));
    expect(compare.value).toBe('0');
    compare.focus();
    await user.keyboard('{ArrowRight}');
    expect(screen.getByText(/% before$/).textContent).toBe('1% before');
  });

  it('draws the icon of the handle demo in place of the default one', async () => {
    const { container } = await render(ImageCompareHandleDemo);
    const icons = [...container.querySelectorAll('[data-slot="slider-thumb"] svg')];
    expect(icons.map((icon) => icon.hasAttribute('lucideGripVertical'))).toEqual([true]);
  });
});
