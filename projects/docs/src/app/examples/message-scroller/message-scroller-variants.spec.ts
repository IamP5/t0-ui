// The variant demos of the message scroller page, as a reader sees them: each card with its title and
// transcript, the rows each control adds or reveals, which rows anchor a turn, and each demo usable by an
// agent through ui-sdk's bridge (K5). jsdom lays nothing out, so the scrolling itself is checked in
// Chromium by verification/layout/component-preview.test.ts and by hand.
import '../../../testing/jsdom';
import { type Type } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { render, screen, within } from '@testing-library/angular';
import userEvent from '@testing-library/user-event';
import { checkAgentReady, probeBridge } from '../../../../../registry/testing/agent';
import { MessageScrollerAnchoringDemo } from './anchoring-demo';
import { MessageScrollerAnimationDemo } from './animation-demo';
import { MessageScrollerCommandsDemo } from './commands-demo';
import { MessageScrollerGroupChatDemo } from './group-chat-demo';
import { MessageScrollerLoadHistoryDemo } from './load-history-demo';
import { MessageScrollerOpeningPositionDemo } from './opening-position-demo';
import { MessageScrollerPreviousContextDemo } from './previous-context-demo';
import { MessageScrollerScrollableDemo } from './scrollable-demo';
import { MessageScrollerStreamingDemo } from './streaming-demo';
import { MessageScrollerVisibilityDemo } from './visibility-demo';

// jsdom hides every `[popover]` element, as its UA sheet has no `:popover-open`. The registry's test setup
// adds this rule; the docs target does not load it, so this file adds it while it runs.
const shown = Object.assign(document.createElement('style'), { textContent: '[popover] { display: block !important }' });
beforeAll(() => document.head.append(shown));
afterAll(() => shown.remove());

// jsdom has no Element.scrollTo, which ui-sdk's scroll area calls to open a transcript at its end.
const scrollTo = Element.prototype.scrollTo;
beforeAll(() => {
  Element.prototype.scrollTo ??= function () {} as Element['scrollTo'];
});
afterAll(() => {
  Element.prototype.scrollTo = scrollTo;
});

// The title of each card, and the number of rows its transcript opens with (0 for an empty state).
const DEMOS: readonly (readonly [key: string, demo: Type<unknown>, title: string, rows: number])[] = [
  ['message-scroller-anchoring', MessageScrollerAnchoringDemo, 'Anchoring Turns', 0],
  ['message-scroller-group-chat', MessageScrollerGroupChatDemo, 'Group Chat', 3],
  ['message-scroller-previous-context', MessageScrollerPreviousContextDemo, 'Keeping Context Visible', 2],
  ['message-scroller-streaming', MessageScrollerStreamingDemo, 'Streaming Messages', 0],
  ['message-scroller-opening-position', MessageScrollerOpeningPositionDemo, 'Opening Position', 4],
  ['message-scroller-load-history', MessageScrollerLoadHistoryDemo, 'Load History', 6],
  ['message-scroller-animation', MessageScrollerAnimationDemo, 'Animation', 0],
  ['message-scroller-commands', MessageScrollerCommandsDemo, 'Commands', 8],
  ['message-scroller-visibility', MessageScrollerVisibilityDemo, 'Transcript Outline', 8],
  ['message-scroller-scrollable', MessageScrollerScrollableDemo, 'Scroll Status', 12],
];

const rows = (container: Element) => [...container.querySelectorAll<HTMLElement>('[data-message-id], [data-scroll-anchor]')];
const anchors = (container: Element) =>
  rows(container)
    .filter((row) => row.getAttribute('data-scroll-anchor') === 'true')
    .map((row) => row.getAttribute('data-message-id') ?? row.textContent!.trim());

describe('message scroller variant demos', () => {
  it.each(DEMOS)('%s draws its card and its transcript', async (_key, demo, title, count) => {
    const { container } = await render(demo);
    expect(container.querySelector('[data-slot=card-title]')!.textContent!.trim()).toBe(title);
    expect(rows(container)).toHaveLength(count);
    if (count > 0) {
      expect(screen.getByRole('region', { name: 'Messages' })).toBeTruthy();
      expect(screen.getByRole('log')).toBeTruthy();
    }
  });

  it('anchors the role chosen in the anchoring demo, and starts again when the role changes', async () => {
    const user = userEvent.setup();
    const { container } = await render(MessageScrollerAnchoringDemo);
    const send = screen.getByRole('button', { name: 'Send Message' });
    await user.click(send);
    await user.click(send);
    expect(anchors(container)).toEqual(['anchor-1-user']);
    expect(rows(container)[0].className).toContain('motion-enter');

    await user.click(screen.getByRole('button', { name: 'Anchor assistant messages' }));
    expect(rows(container)).toHaveLength(0);
    await user.click(send);
    await user.click(send);
    expect(anchors(container)).toEqual(['anchor-1-assistant']);
  });

  it('adds a marker that anchors the next turn in the group chat demo', async () => {
    const user = userEvent.setup();
    const { container } = await render(MessageScrollerGroupChatDemo);
    expect(anchors(container)).toEqual(['group-3']);
    await user.click(screen.getByRole('button', { name: 'Add Rocky' }));
    expect(anchors(container)).toEqual(['group-3', 'Rocky has joined the chat']);
    await user.click(screen.getByRole('button', { name: 'Send Message as Rocky' }));
    expect(rows(container).at(-1)!.getAttribute('data-message-id')).toBe('group-5');
    expect(screen.getByRole('button', { name: 'Send Message as Rocky' }).hasAttribute('disabled')).toBe(true);

    await user.click(screen.getByRole('button', { name: 'Reset conversation' }));
    expect(rows(container)).toHaveLength(3);
  });

  it('sends the next scripted message and streams the reply', async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    try {
      const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
      const fixture = await render(MessageScrollerStreamingDemo);
      await user.click(screen.getByRole('button', { name: 'Send' }));
      expect(rows(fixture.container).map((row) => row.getAttribute('data-message-id'))).toEqual(['m0']);
      expect(screen.getByRole('log').getAttribute('aria-busy')).toBe('true');
      await vi.advanceTimersByTimeAsync(60_000);
      fixture.detectChanges();
      expect(rows(fixture.container).map((row) => row.getAttribute('data-message-id'))).toEqual(['m0', 'm1']);
      expect(screen.getByRole('log').getAttribute('aria-busy')).toBe('false');
      expect(anchors(fixture.container)).toEqual(['m0']);
    } finally {
      vi.useRealTimers();
    }
  });

  it('shows the peek in the previous context demo and passes it to the provider', async () => {
    const { container } = await render(MessageScrollerPreviousContextDemo);
    const slider = screen.getByRole<HTMLInputElement>('slider', { name: 'Previous context peek' });
    expect([slider.getAttribute('aria-valuenow') ?? slider.value, slider.getAttribute('aria-valuemin') ?? slider.min]).toEqual(['64', '64']);
    expect(container.textContent).toContain('64px');
  });

  it('opens the saved transcript again at each position chosen in the opening position demo', async () => {
    const user = userEvent.setup();
    const { container } = await render(MessageScrollerOpeningPositionDemo);
    const tabs = screen.getAllByRole('tab');
    expect(tabs.map((tab) => tab.textContent!.trim())).toEqual(['start', 'end', 'last-anchor']);
    expect(screen.getByRole('tab', { name: 'last-anchor' }).getAttribute('aria-selected')).toBe('true');
    const before = container.querySelector('[data-slot=scroll-area]');
    await user.click(screen.getByRole('tab', { name: 'start' }));
    expect(screen.getByRole('tab', { name: 'start' }).getAttribute('aria-selected')).toBe('true');
    expect(container.querySelector('[data-slot=scroll-area]')).not.toBe(before);
    expect(container.querySelector('[data-slot=scroll-area]')!.hasAttribute('data-pending-scroll')).toBe(false);
  });

  it('prepends the earlier messages in the load history demo', async () => {
    const user = userEvent.setup();
    const { container } = await render(MessageScrollerLoadHistoryDemo);
    expect(rows(container)[0].getAttribute('data-message-id')).toBe('history-5');
    await user.click(screen.getByRole('button', { name: 'Load History' }));
    expect(rows(container)).toHaveLength(11);
    expect(rows(container)[0].getAttribute('data-message-id')).toBe('history-0');
    expect(rows(container).at(-1)!.textContent!.trim()).toBe('End of Conversation');
    expect(screen.getByRole('button', { name: 'History Loaded' }).hasAttribute('disabled')).toBe(true);
  });

  it('gives the sent user row the classes of the chosen preset in the animation demo', async () => {
    const user = userEvent.setup();
    const { container } = await render(MessageScrollerAnimationDemo);
    expect(screen.getByRole('combobox', { name: 'Animation preset' }).textContent).toContain('Fade');
    await user.click(screen.getByRole('button', { name: 'Send Message' }));
    expect(rows(container)[0].className).toContain('motion-enter motion-fade');
  });

  it('lists each user message in the jump menu of the commands demo', async () => {
    const user = userEvent.setup();
    await render(MessageScrollerCommandsDemo);
    await user.click(screen.getByRole('button', { name: 'Jump to...' }));
    const menu = await screen.findByRole('menu');
    expect(within(menu).getAllByRole('menuitem').map((item) => item.textContent!.trim())).toEqual([
      "We're seeing activation dip after works...",
      'What should I compare before we change ...',
      'Can you turn that into an experiment?',
      "What's the risk if we delay the invite ...",
    ]);
  });

  it('draws one outline bar for each anchored turn in the visibility demo', async () => {
    await render(MessageScrollerVisibilityDemo);
    const trigger = screen.getByRole('button', { name: 'Open transcript outline' });
    expect(trigger.querySelectorAll('span')).toHaveLength(4);
  });

  it('says where the reader can scroll in the scrollable demo', async () => {
    const { container } = await render(MessageScrollerScrollableDemo);
    expect(container.querySelector('[data-slot=card-footer]')!.textContent!.trim()).toMatch(/scroll|fit/);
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
