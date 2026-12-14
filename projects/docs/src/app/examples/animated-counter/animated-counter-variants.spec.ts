// The demos of the animated counter page, as a reader sees them: the text a screen reader has after
// each press, and each demo clean through ui-sdk's bridge (K5).
import '../../../testing/jsdom';
import { type Type } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { render, screen } from '@testing-library/angular';
import userEvent from '@testing-library/user-event';
import { checkAgentReady, probeBridge } from '../../../../../registry/testing/agent';
import { AnimatedCounterDemo } from '../animated-counter-demo';
import { AnimatedCounterCurrencyDemo } from './currency-demo';
import { AnimatedCounterInViewDemo } from './in-view-demo';
import { AnimatedCounterPercentDemo } from './percent-demo';
import { AnimatedCounterSlotDemo } from './slot-demo';

const DEMOS: readonly (readonly [key: string, demo: Type<unknown>, entries: number])[] = [
  ['animated-counter', AnimatedCounterDemo, 2],
  ['animated-counter-currency', AnimatedCounterCurrencyDemo, 1],
  ['animated-counter-percent', AnimatedCounterPercentDemo, 1],
  ['animated-counter-in-view', AnimatedCounterInViewDemo, 0],
  ['animated-counter-slot', AnimatedCounterSlotDemo, 1],
];
const texts = (container: Element) => [...container.querySelectorAll('.sr-only')].map((text) => text.textContent!.trim());
const button = (name: string) => screen.getByRole('button', { name });

describe('animated counter demos', () => {
  // One bridge for the file: it has no `destroy` and remembers what earlier tests removed.
  const bridge = probeBridge();

  it.each(DEMOS)('%s is agent-ready', async (key, demo, entries) => {
    const fixture = TestBed.createComponent(demo);
    fixture.detectChanges();
    await fixture.whenStable();
    try {
      const result = await checkAgentReady(bridge, fixture, key);
      expect(result.failures.join('\n')).toBe('');
      expect(result.entries).toBeGreaterThanOrEqual(entries);
    } finally {
      fixture.destroy();
    }
  });

  it('adds and removes followers, from the keyboard too', async () => {
    const { container } = await render(AnimatedCounterDemo);
    await userEvent.click(button('Add 1'));
    expect(texts(container)).toEqual(['1,250']);
    button('Remove 250').focus();
    await userEvent.keyboard('{Enter}');
    expect(texts(container)).toEqual(['1,000']);
  });

  it('shows the price of the chosen billing, in a live region', async () => {
    const { container } = await render(AnimatedCounterCurrencyDemo);
    expect(texts(container)).toEqual(['$12.00']);
    await userEvent.click(screen.getByRole('radio', { name: 'Yearly' }));
    expect(texts(container)).toEqual(['$9.50']);
    expect(container.querySelectorAll('[aria-live="polite"] [t0AnimatedCounter]')).toHaveLength(1);
  });

  it('shows the sign of each week', async () => {
    const { container } = await render(AnimatedCounterPercentDemo);
    const seen = [];
    for (let week = 0; week < 5; week++) {
      seen.push(...texts(container));
      await userEvent.click(button('Next week'));
    }
    expect(seen).toEqual(['+12.4%', '+8.7%', '-3.2%', '0.0%', '+105.0%']);
  });

  it('shows the numbers before they scroll into view', async () => {
    const { container } = await render(AnimatedCounterInViewDemo);
    expect(texts(container)).toEqual(['48.25M', '99.98%', '37']);
  });

  it('stops each reel at its digit, and spins two turns for each draw', async () => {
    const { container } = await render(AnimatedCounterSlotDemo);
    const reels = () => [...container.querySelectorAll<HTMLElement>('.motion-roll')].map((reel) => Number(reel.style.getPropertyValue('--motion-roll-index')));
    expect([texts(container), reels()]).toEqual([['Winning ticket 4072'], [4, 0, 7, 2]]);
    await userEvent.click(button('Draw a ticket'));
    expect([texts(container), reels()]).toEqual([['Winning ticket 9315'], [29, 23, 21, 25]]);
    await userEvent.click(button('Draw a ticket'));
    expect([texts(container), reels()]).toEqual([['Winning ticket 0688'], [0, 6, 8, 8]]);
  });
});
