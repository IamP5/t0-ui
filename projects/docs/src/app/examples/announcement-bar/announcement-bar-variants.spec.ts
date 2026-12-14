// The demos of the announcement bar page, as a reader sees them: the message on show and the buttons
// of each, what its buttons do, the same demos with no motion, and each demo clean through ui-sdk's
// bridge (K5).
import '../../../testing/jsdom';
import { type Type } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { render, screen, within } from '@testing-library/angular';
import userEvent from '@testing-library/user-event';
import { checkAgentReady, probeBridge } from '../../../../../registry/testing/agent';
import { AnnouncementBarDemo } from '../announcement-bar-demo';
import { AnnouncementBarManualDemo } from './manual-demo';
import { AnnouncementBarPrimaryDemo } from './primary-demo';
import { AnnouncementBarRememberDemo } from './remember-demo';
import { AnnouncementBarStartDemo } from './start-demo';

const [PAUSE, CLOSE] = ['Pause announcements', 'Close announcements'];
// Every demo with the number of its messages, the first of them, and the name of each button.
const DEMOS: readonly (readonly [key: string, demo: Type<unknown>, messages: number, first: string, buttons: readonly string[]])[] = [
  ['announcement-bar', AnnouncementBarDemo, 3, 'Version 4 is out. Read what changed', [PAUSE, CLOSE]],
  ['announcement-bar-primary', AnnouncementBarPrimaryDemo, 2, 'Free delivery until Friday. See the terms', [PAUSE, CLOSE]],
  ['announcement-bar-start', AnnouncementBarStartDemo, 1, 'Your trial ends in three days. Add a card to keep your projects.', [CLOSE]],
  ['announcement-bar-manual', AnnouncementBarManualDemo, 3, 'The office is closed on Monday.', ['Previous message', 'Next message']],
  ['announcement-bar-remember', AnnouncementBarRememberDemo, 1, 'Close this bar and reload the page. It stays closed.', [CLOSE]],
];
const messages = (container: Element) =>
  [...container.querySelectorAll('[data-slot="announcement-bar-item"]')].filter((item) => !item.hasAttribute('inert')).map((item) => item.textContent!.trim());
const buttons = (container: Element) => within(container as HTMLElement).queryAllByRole('button').filter((button) => button.tagName === 'BUTTON').map((button) => button.getAttribute('aria-label') ?? button.textContent!.trim());
const isOpen = (container: Element) => container.querySelector('[data-slot="announcement-bar"]')!.hasAttribute('data-open');

describe('announcement-bar demos', () => {
  beforeEach(() => localStorage.clear());
  afterEach(() => {
    localStorage.clear();
    document.documentElement.style.removeProperty('--motion-speed');
  });

  it.each(DEMOS)('%s shows one message and its buttons', async (_key, demo, _messages, first, expected) => {
    const { container } = await render(demo);
    expect([messages(container), buttons(container)]).toEqual([[first], expected]);
  });

  it('comes back after it was closed', async () => {
    const user = userEvent.setup();
    const { container } = await render(AnnouncementBarDemo);
    await user.click(screen.getByRole('button', { name: CLOSE }));
    expect(isOpen(container)).toBe(false);
    await user.click(screen.getByRole('button', { name: 'Show the bar' }));
    expect(isOpen(container)).toBe(true);
  });

  it('turns the messages by hand, also past the ends', async () => {
    const user = userEvent.setup();
    const { container } = await render(AnnouncementBarManualDemo);
    await user.click(screen.getByRole('button', { name: 'Previous message' }));
    expect(messages(container)).toEqual(['The bike shed has a new code.']);
    await user.click(screen.getByRole('button', { name: 'Next message' }));
    expect(messages(container)).toEqual(['The office is closed on Monday.']);
  });

  it('stays closed on the next visit until it is forgotten', async () => {
    const user = userEvent.setup();
    const { container, fixture } = await render(AnnouncementBarRememberDemo);
    await user.click(screen.getByRole('button', { name: CLOSE }));
    expect(isOpen(container)).toBe(false);
    fixture.destroy();

    TestBed.resetTestingModule();
    const { container: next } = await render(AnnouncementBarRememberDemo);
    expect(isOpen(next)).toBe(false);
    await user.click(screen.getByRole('button', { name: 'Forget that it was closed' }));
    expect([isOpen(next), localStorage.length]).toEqual([true, 0]);
  });

  it.each(DEMOS)('%s shows every message it would rotate when nothing may move', async (key, demo, count, _first, expected) => {
    document.documentElement.style.setProperty('--motion-speed', '0');
    const { container } = await render(demo);
    expect(messages(container)).toHaveLength(key === 'announcement-bar-manual' ? 1 : count);
    expect(buttons(container)).toEqual(expected.filter((name) => name !== PAUSE));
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
