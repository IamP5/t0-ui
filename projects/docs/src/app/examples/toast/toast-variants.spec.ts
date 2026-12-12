// The demos of the toast page, as a reader sees them: each type button raises a toast of that type
// with its icon, the promise toast turns from loading into success, and each demo is usable by an
// agent through ui-sdk's bridge (K5). The demos call the app's `toast`, so each test renders one
// beside a toaster, as the shell mounts one, and clears the queue after.
import '../../../testing/jsdom';
import { type Type } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { render, screen, within } from '@testing-library/angular';
import userEvent from '@testing-library/user-event';
import { checkAgentReady, probeBridge } from '../../../../../registry/testing/agent';
import { Toaster, toast as appToast } from '@/components/ui/toast/toast';
import { ToastDemo } from '../toast-demo';
import { ToastPromiseDemo } from './promise-demo';
import { ToastTypesDemo } from './types-demo';
import { scaled } from '../../../../../registry/testing/timeouts';

const DEMOS: readonly (readonly [key: string, demo: Type<unknown>, buttons: readonly string[]])[] = [
  ['toast', ToastDemo, ['Show Toast']],
  ['toast-types', ToastTypesDemo, ['Default', 'Success', 'Info', 'Warning', 'Error']],
  ['toast-promise', ToastPromiseDemo, ['Create Event']],
];

// Each type button, the type it raises, and the description of its toast.
const TYPES = [
  ['Default', 'default', 'Event has been created.'],
  ['Success', 'success', 'Event has been created.'],
  ['Info', 'info', 'Arrive 10 minutes before the event.'],
  ['Warning', 'warning', 'The event cannot start before 8:00 AM.'],
  ['Error', 'error', 'The event could not be created.'],
] as const;

const withToaster = (demo: Type<unknown>, selector: string) =>
  render(`<${selector} /><div t0Toaster></div>`, { imports: [demo, Toaster] });
const types = () => withToaster(ToastTypesDemo, 'docs-toast-types-demo');
// The toasts in the region that are not animating out. The app's queue outlives each test, so a
// toast dismissed after the test before may still be leaving. An empty region is hidden.
const showing = () => {
  const region = screen.queryByRole('region', { name: 'Notifications' });
  return region ? within(region).queryAllByRole('listitem').filter((toast) => !toast.hasAttribute('data-ending-style')) : [];
};
const oneShowing = () =>
  vi.waitFor(() => {
    const toasts = showing();
    expect(toasts).toHaveLength(1);
    return toasts[0];
  });

describe('toast variant demos', () => {
  afterEach(() => appToast.dismiss());

  it.each(DEMOS)('%s draws its buttons and no toaster of its own', async (_key, demo, buttons) => {
    const { container } = await render(demo);
    expect([...container.querySelectorAll('button')].map((button) => button.textContent!.trim())).toEqual(buttons);
    expect(container.querySelector('[data-slot="toast-region"]')).toBeNull();
  });

  it.each(TYPES)('%s raises a %s toast with its description and icon', async (label, type, description) => {
    await types();
    await userEvent.setup().click(screen.getByRole('button', { name: label }));

    const toast = await oneShowing();
    expect(toast.getAttribute('data-type')).toBe(type);
    expect(within(toast).getByText(description)).toBeTruthy();
    expect(toast.querySelector('[data-slot="toast-icon"]') !== null).toBe(type !== 'default');
  });

  it('stacks the toasts of several presses, newest first', async () => {
    await types();
    const user = userEvent.setup();
    await user.click(screen.getByRole('button', { name: 'Success' }));
    await user.click(screen.getByRole('button', { name: 'Error' }));

    await vi.waitFor(() => expect(showing().map((toast) => toast.getAttribute('data-type'))).toEqual(['error', 'success']));
  });

  it('closes a toast with its close button', async () => {
    await types();
    const user = userEvent.setup();
    await user.click(screen.getByRole('button', { name: 'Info' }));
    await user.click(within(await oneShowing()).getByRole('button', { name: 'Close toast' }));

    await vi.waitFor(() => expect(showing()).toHaveLength(0), { timeout: scaled(3000) });
  });

  it('shows one toast that turns from loading into success when the promise resolves', async () => {
    await withToaster(ToastPromiseDemo, 'docs-toast-promise-demo');
    await userEvent.setup().click(screen.getByRole('button', { name: 'Create Event' }));

    const toast = await oneShowing();
    expect(toast.getAttribute('data-type')).toBe('loading');
    expect(within(toast).getByText('Creating event…')).toBeTruthy();

    // ui-sdk sets the type on the toast a few milliseconds before Angular draws the new title.
    await vi.waitFor(
      () => {
        expect(toast.getAttribute('data-type')).toBe('success');
        expect(within(toast).getByText('Event created.')).toBeTruthy();
      },
      { timeout: scaled(5000) },
    );
    expect(showing()).toEqual([toast]);
  }, scaled(10_000));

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
