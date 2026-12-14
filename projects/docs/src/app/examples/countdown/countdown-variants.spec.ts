// The demos of the countdown page, as a reader sees them: the segments of each, the end of the one
// that restarts, and each demo clean through ui-sdk's bridge (K5).
import '../../../testing/jsdom';
import { type Type } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { render, screen, within } from '@testing-library/angular';
import userEvent from '@testing-library/user-event';
import { checkAgentReady, probeBridge } from '../../../../../registry/testing/agent';
import { CountdownDemo } from '../countdown-demo';
import { CountdownCompleteDemo } from './complete-demo';
import { CountdownInlineDemo } from './inline-demo';
import { CountdownSeparatorDemo } from './separator-demo';

const DEMOS: readonly (readonly [key: string, demo: Type<unknown>, countdowns: readonly string[]])[] = [
  ['countdown', CountdownDemo, ['Time until the conference: 12 days 08 hours 09 minutes 36 seconds']],
  ['countdown-inline', CountdownInlineDemo, ['Time until the sale ends: 2 days 04 hours 24 minutes', 'Time until the next deploy: 12 minutes 36 seconds']],
  ['countdown-separator', CountdownSeparatorDemo, ['Time left in the auction: 04 hours 12 minutes 00 seconds']],
  ['countdown-complete', CountdownCompleteDemo, ['Time until the stream: 1 minute 30 seconds']],
];
const shown = (container: Element) =>
  within(container as HTMLElement).getAllByRole('timer').map((timer) => {
    const segments = [...timer.querySelectorAll('[data-slot="countdown-segment"]')].map((segment) => {
      const label = segment.querySelector('[data-slot="countdown-label"]')!;
      return `${segment.querySelector('[data-slot="animated-counter"] > .sr-only')!.textContent} ${(label.querySelector('.sr-only') ?? label).textContent!.trim()}`;
    });
    return `${timer.getAttribute('aria-label')}: ${segments.join(' ')}`;
  });

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout', 'Date'], now: Date.UTC(2026, 4, 4, 12) });
});
afterEach(() => {
  vi.useRealTimers();
});

describe('countdown demos', () => {
  it.each(DEMOS)('%s shows the time that is left', async (_key, demo, countdowns) => {
    const { container, fixture } = await render(demo);
    await fixture.whenStable();
    expect(shown(container)).toEqual(countdowns);
  });

  // One bridge for the file: it has no `destroy` and remembers what earlier tests removed.
  const bridge = probeBridge();

  it.each(DEMOS)('%s is agent-ready', async (key, demo) => {
    vi.useRealTimers();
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

  it('says that the stream is live when the time has come, and starts again', async () => {
    const user = userEvent.setup({ advanceTimers: (ms) => vi.advanceTimersByTimeAsync(ms) });
    const { container, fixture } = await render(CountdownCompleteDemo);
    await user.click(screen.getByRole('button', { name: 'Start at 10 seconds' }));
    await fixture.whenStable();
    expect(shown(container)).toEqual(['Time until the stream: 0 minutes 10 seconds']);
    await vi.advanceTimersByTimeAsync(10_000);
    await fixture.whenStable();
    expect(container.querySelector('p')!.textContent).toBe('The stream is live.');
    await user.click(screen.getByRole('button', { name: 'Start at 10 seconds' }));
    await fixture.whenStable();
    expect(container.querySelector('p')!.textContent).toBe('The stream starts soon.');
  });
});
