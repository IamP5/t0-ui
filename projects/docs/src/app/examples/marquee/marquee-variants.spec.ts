// The demos of the marquee page, as a reader sees them: each named group with its content, the
// button or the control that pauses each, the same demos with no motion, and each demo clean through
// ui-sdk's bridge (K5).
import '../../../testing/jsdom';
import { type Type } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { render, screen } from '@testing-library/angular';
import userEvent from '@testing-library/user-event';
import { checkAgentReady, probeBridge } from '../../../../../registry/testing/agent';
import { MarqueeDemo } from '../marquee-demo';
import { MarqueeControlledDemo } from './controlled-demo';
import { MarqueeDirectionDemo } from './direction-demo';
import { MarqueeLinksDemo } from './links-demo';
import { MarqueeVerticalDemo } from './vertical-demo';

// Every demo with the name of each marquee, the number of its items, and the name of each control.
const DEMOS: readonly (readonly [key: string, demo: Type<unknown>, marquees: readonly (readonly [string, number])[], controls: readonly string[]])[] = [
  ['marquee', MarqueeDemo, [['Customers', 7]], ['Pause animation']],
  ['marquee-direction', MarqueeDirectionDemo, [['Languages', 8], ['Tools', 8]], ['Pause the first row', 'Pause the second row']],
  ['marquee-vertical', MarqueeVerticalDemo, [['Recent activity', 5]], ['Pause animation']],
  ['marquee-links', MarqueeLinksDemo, [['Topics', 9]], ['Pause animation']],
  ['marquee-controlled', MarqueeControlledDemo, [['Reviews', 4]], []],
];
const marquees = (container: Element) =>
  [...container.querySelectorAll('[data-slot="marquee-viewport"]')].map((group) => [
    group.getAttribute('aria-label'),
    group.querySelector('[data-slot="marquee-content"]')!.children.length,
  ]);
const paused = (container: Element) => [...container.querySelectorAll('[data-slot="marquee-track"]')].map((track) => track.hasAttribute('data-paused'));

describe('marquee demos', () => {
  afterEach(() => document.documentElement.style.removeProperty('--motion-speed'));

  it.each(DEMOS)('%s draws its content with a name, and a button that pauses each', async (_key, demo, expected, controls) => {
    const user = userEvent.setup();
    const { container, queryAllByRole } = await render(demo);
    expect(marquees(container)).toEqual(expected);
    expect(queryAllByRole('button').map((button) => button.getAttribute('aria-label'))).toEqual(controls);
    for (const name of controls) await user.click(screen.getByRole('button', { name }));
    expect(paused(container)).toEqual(expected.map(() => controls.length > 0));
  });

  it('pauses the reviews from the switch of the page', async () => {
    const user = userEvent.setup();
    const { container } = await render(MarqueeControlledDemo);
    const control = screen.getByRole('switch', { name: 'Hold still' });
    await user.click(control);
    expect(paused(container)).toEqual([true]);
    await user.click(control);
    expect(paused(container)).toEqual([false]);
  });

  it.each(DEMOS)('%s has no copy and no control when nothing may move', async (_key, demo, expected) => {
    document.documentElement.style.setProperty('--motion-speed', '0');
    const { container, queryAllByRole } = await render(demo);
    expect(marquees(container)).toEqual(expected);
    expect(container.querySelectorAll('[data-slot="marquee-copy"]')).toHaveLength(0);
    expect([...queryAllByRole('button'), ...queryAllByRole('switch')]).toHaveLength(0);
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
});
