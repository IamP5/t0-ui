// The demos of the action swap page, as a reader sees them: the item on show after each press, the
// name of the button around it, what is announced, where focus is, and each demo clean through
// ui-sdk's bridge (K5).
import '../../../testing/jsdom';
import { type Type } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { render, screen, waitFor } from '@testing-library/angular';
import userEvent from '@testing-library/user-event';
import { checkAgentReady, probeBridge } from '../../../../../registry/testing/agent';
import { scaled } from '../../../../../registry/testing/timeouts';
import { ActionSwapDemo } from '../action-swap-demo';
import { ActionSwapControlsDemo } from './controls-demo';
import { ActionSwapIconDemo } from './icon-demo';
import { ActionSwapStableDemo } from './stable-demo';
import { ActionSwapStatusDemo } from './status-demo';

const DEMOS: readonly (readonly [key: string, demo: Type<unknown>])[] = [
  ['action-swap', ActionSwapDemo],
  ['action-swap-icon', ActionSwapIconDemo],
  ['action-swap-stable', ActionSwapStableDemo],
  ['action-swap-status', ActionSwapStatusDemo],
  ['action-swap-controls', ActionSwapControlsDemo],
];
/** The values of the items on show. */
const shown = (container: Element) => [...container.querySelectorAll('[data-slot="action-swap-item"]:not([inert])')].map((item) => item.getAttribute('data-value'));
const button = (name: string) => screen.getByRole('button', { name });

describe('action swap demos', () => {
  // One bridge for the file: it has no `destroy` and remembers what earlier tests removed.
  const bridge = probeBridge();

  it.each(DEMOS)('%s shows one item and is agent-ready', async (key, demo) => {
    const fixture = TestBed.createComponent(demo);
    fixture.detectChanges();
    await fixture.whenStable();
    try {
      expect(fixture.nativeElement.querySelectorAll('[data-slot="action-swap-item"]:not([inert])')).toHaveLength(1);
      const result = await checkAgentReady(bridge, fixture, key);
      expect(result.failures.join('\n')).toBe('');
      expect(result.entries).toBeGreaterThan(0);
    } finally {
      fixture.destroy();
    }
  });

  it('saves: the button is pending and named Saving, then Saved, and keeps focus', { timeout: scaled(8000) }, async () => {
    const { container } = await render(ActionSwapDemo);
    await userEvent.tab();
    await userEvent.keyboard('{Enter}');
    expect(button('Saving').hasAttribute('data-pending')).toBe(true);
    await waitFor(() => expect(button('Saved').hasAttribute('data-pending')).toBe(false), { timeout: scaled(4000) });
    expect(document.activeElement).toBe(button('Saved'));
    await waitFor(() => expect(shown(container)).toEqual(['idle']), { timeout: scaled(4000) });
  });

  it('copies: the check takes the place of the copy icon, and the name stays', async () => {
    const user = userEvent.setup();
    const { container } = await render(ActionSwapIconDemo);
    await user.click(button('Copy link'));
    await waitFor(() => expect(shown(container)).toEqual(['copied']));
    expect(await navigator.clipboard.readText()).toBe('https://example.com/invite');
    expect(button('Copy link').textContent.trim()).toBe('');
  });

  it('follows and unfollows', async () => {
    await render(ActionSwapStableDemo);
    await userEvent.click(button('Follow'));
    expect(button('Unfollow').getAttribute('data-variant')).toBe('outline');
  });

  it('reports each status inside a live region', async () => {
    const { container } = await render(ActionSwapStatusDemo);
    const seen = [];
    for (let step = 0; step < 4; step++) {
      seen.push(...shown(container));
      await userEvent.click(button('Next status'));
    }
    expect(seen).toEqual(['saved', 'saving', 'offline', 'saved']);
    expect(container.querySelectorAll('[aria-live="polite"] [t0ActionSwap]')).toHaveLength(1);
  });

  it('asks before it archives, with focus on Cancel and then on Undo', async () => {
    const { container } = await render(ActionSwapControlsDemo);
    await userEvent.tab();
    await userEvent.keyboard('{Enter}');
    expect(document.activeElement).toBe(button('Cancel'));
    await userEvent.tab();
    await userEvent.keyboard('{Enter}');
    expect(document.activeElement).toBe(button('Undo'));
    expect(shown(container)).toEqual(['done']);
  });
});
