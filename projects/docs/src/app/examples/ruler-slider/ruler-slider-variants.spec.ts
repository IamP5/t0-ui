// The demos of the ruler slider page, as a reader sees them: one named slider at its value with its
// text, and each demo clean through ui-sdk's bridge (K5).
import '../../../testing/jsdom';
import { type Type } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { render, screen } from '@testing-library/angular';
import userEvent from '@testing-library/user-event';
import { checkAgentReady, probeBridge } from '../../../../../registry/testing/agent';
import { RulerSliderDemo } from '../ruler-slider-demo';
import { RulerSliderColorsDemo } from './colors-demo';
import { RulerSliderControlledDemo } from './controlled-demo';
import { RulerSliderDisabledDemo } from './disabled-demo';
import { RulerSliderLabelsDemo } from './labels-demo';
import { RulerSliderTicksDemo } from './ticks-demo';

// Every demo with the name of each slider and what a screen reader says for its value.
const DEMOS: readonly (readonly [key: string, demo: Type<unknown>, sliders: Readonly<Record<string, string>>])[] = [
  ['ruler-slider', RulerSliderDemo, { Weight: '72.5 kg' }],
  ['ruler-slider-ticks', RulerSliderTicksDemo, { Aperture: '1.8', Sensitivity: '400' }],
  ['ruler-slider-labels', RulerSliderLabelsDemo, { 'Start of the meeting': '09:30' }],
  ['ruler-slider-controlled', RulerSliderControlledDemo, { 'Focus time': '25' }],
  ['ruler-slider-colors', RulerSliderColorsDemo, { Exposure: '+0.3' }],
  ['ruler-slider-disabled', RulerSliderDisabledDemo, { Temperature: '21°C' }],
];
const numbers = () => [...document.querySelectorAll('[data-slot="ruler-slider-label"]')].map((label) => label.textContent);

describe('ruler slider demos', () => {
  it.each(DEMOS)('%s draws sliders with a name and the text of their value', async (_key, demo, sliders) => {
    await render(demo);
    expect(screen.getAllByRole('slider')).toHaveLength(Object.keys(sliders).length);
    for (const [name, text] of Object.entries(sliders)) expect(screen.getByRole('slider', { name }).getAttribute('aria-valuetext')).toBe(text);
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

  it('goes from one number to the next with Page Up', async () => {
    const user = userEvent.setup();
    await render(RulerSliderLabelsDemo);
    expect(numbers().slice(0, 3)).toEqual(['00:00', '01:00', '02:00']);
    screen.getByRole('slider').focus();
    await user.keyboard('{PageUp}');
    expect(screen.getByRole('status').textContent).toBe('10:30');
  });

  it('sets a preset of the controlled demo, and reads a key back', async () => {
    const user = userEvent.setup();
    await render(RulerSliderControlledDemo);
    expect(numbers().slice(0, 3)).toEqual(['5', '10', '15']);
    const slider = screen.getByRole<HTMLInputElement>('slider');
    await user.click(screen.getByRole('button', { name: '50 min' }));
    expect(slider.value).toBe('50');
    slider.focus();
    await user.keyboard('{ArrowRight}');
    expect(document.querySelector('[data-slot="animated-counter"] .sr-only')!.textContent).toBe('51');
  });
});
