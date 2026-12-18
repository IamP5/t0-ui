// The demos of the swipe actions page, as a reader without a pointer uses them: each action is also
// behind a visible button of the row, and each demo is clean through ui-sdk's bridge (K5).
import '../../../testing/jsdom';
import { type Type } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { render, screen, waitFor } from '@testing-library/angular';
import userEvent from '@testing-library/user-event';
import { checkAgentReady, probeBridge } from '../../../../../registry/testing/agent';
import { SwipeActionsDemo } from '../swipe-actions-demo';
import { SwipeActionsControlledDemo } from './controlled-demo';
import { SwipeActionsExitDemo } from './exit-demo';
import { SwipeActionsRevealDemo } from './reveal-demo';
import { SwipeActionsTextDemo } from './text-demo';

const DEMOS: readonly (readonly [key: string, demo: Type<unknown>, rows: readonly string[]])[] = [
  ['swipe-actions', SwipeActionsDemo, ['Message from Olivia Martin', 'Message from Jackson Lee', 'Message from Sofia Davis']],
  ['swipe-actions-reveal', SwipeActionsRevealDemo, ['Release notes']],
  ['swipe-actions-text', SwipeActionsTextDemo, ['Design system call']],
  ['swipe-actions-exit', SwipeActionsExitDemo, ['Budget.xlsx', 'Contract.pdf', 'Logo.svg']],
  ['swipe-actions-controlled', SwipeActionsControlledDemo, ['Wi-Fi Office']],
];
const rows = (container: Element) => [...container.querySelectorAll('[data-slot="swipe-actions"]')].map((row) => row.getAttribute('aria-label'));

// jsdom has no top layer, so an open popover counts as hidden unless a rule shows it.
document.head.append(Object.assign(document.createElement('style'), { textContent: '[popover] { display: block !important }' }));
// jsdom has no layout, and a side with no width has no actions to show.
beforeEach(() => {
  vi.spyOn(Element.prototype, 'getBoundingClientRect').mockImplementation(function (this: Element) {
    return this.matches('[data-slot="swipe-actions-group"]') ? new DOMRect(0, 0, 100, 60) : new DOMRect();
  });
});
afterEach(() => vi.restoreAllMocks());

describe('swipe actions demos', () => {
  it.each(DEMOS)('%s names its rows and every action, and each row has a visible button', async (_key, demo, names) => {
    const { container } = await render(demo);
    expect(rows(container)).toEqual(names);
    for (const row of container.querySelectorAll('[data-slot="swipe-actions"]')) {
      expect(row.querySelectorAll('[data-slot="swipe-actions-content"] button')).toHaveLength(1);
      for (const button of row.querySelectorAll('button')) expect(button.getAttribute('aria-label') ?? button.textContent!.trim()).not.toBe('');
    }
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

  it('archives a message from its menu and from its actions, and restores both', async () => {
    const user = userEvent.setup();
    const { container } = await render(SwipeActionsDemo);
    await user.click(screen.getByRole('button', { name: 'Actions for Jackson Lee' }));
    await user.click(await screen.findByRole('menuitem', { name: 'Archive' }));
    await waitFor(() => expect(rows(container)).toEqual(['Message from Olivia Martin', 'Message from Sofia Davis']));
    screen.getByRole('group', { name: 'Message from Olivia Martin' }).focus();
    await user.keyboard('{ArrowLeft}{Enter}');
    await waitFor(() => expect(rows(container)).toEqual(['Message from Sofia Davis']));
    await user.click(screen.getByRole('button', { name: 'Restore 2' }));
    expect(rows(container)).toHaveLength(3);
  });

  it('shows the actions of the first row at first, and not again when the row comes back', async () => {
    const user = userEvent.setup();
    const { container } = await render(SwipeActionsDemo);
    const open = () => [...container.querySelectorAll('[data-slot="swipe-actions"][data-open]')].map((row) => row.getAttribute('aria-label'));
    expect(open()).toEqual(['Message from Olivia Martin']);
    await user.click(screen.getByRole('button', { name: 'Archive Olivia Martin' }));
    await waitFor(() => expect(rows(container)).toHaveLength(2));
    await user.click(screen.getByRole('button', { name: 'Restore 1' }));
    expect([rows(container).length, open()]).toEqual([3, []]);
  });

  it('opens and closes the controlled row with its button', async () => {
    const user = userEvent.setup();
    await render(SwipeActionsControlledDemo);
    const row = screen.getByRole('group', { name: 'Wi-Fi Office' });
    await user.click(screen.getByRole('button', { name: 'Options' }));
    expect(row.hasAttribute('data-open')).toBe(true);
    await user.click(screen.getByRole('button', { name: 'Options' }));
    expect(row.hasAttribute('data-open')).toBe(false);
  });
});
