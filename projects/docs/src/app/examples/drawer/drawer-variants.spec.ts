// The variant demos of the drawer page, as a reader uses them: each trigger opens its drawer, named by
// its title, Escape closes it and gives focus back to the trigger, and each demo is clean through ui-sdk's
// bridge (K5).
import '../../../testing/jsdom';
import { type Type } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { render, screen } from '@testing-library/angular';
import userEvent from '@testing-library/user-event';
import { settle } from '@ui-sdk/core/testing';
import { checkAgentReady, probeBridge } from '../../../../../registry/testing/agent';
import { DrawerDialogDemo } from './dialog-demo';
import { DrawerNestedDemo } from './nested-demo';
import { DrawerNonModalDemo } from './non-modal-demo';
import { DrawerSidesDemo } from './sides-demo';
import { DrawerSnapPointsDemo } from './snap-points-demo';
import { DrawerSwipeHandleDemo } from './swipe-handle-demo';

const shown = Object.assign(document.createElement('style'), { textContent: '[popover] { display: block !important }' });
beforeAll(() => document.head.append(shown));
afterAll(() => shown.remove());

// Each demo, the name of its trigger, the name of the drawer it opens, and the edge it comes from.
const DEMOS: readonly (readonly [key: string, demo: Type<unknown>, trigger: string, title: string, edge: string])[] = [
  ['drawer-sides', DrawerSidesDemo, 'Open Left Drawer', 'Move Goal', 'left'],
  ['drawer-swipe-handle', DrawerSwipeHandleDemo, 'Open Drawer', 'Drawer', 'down'],
  ['drawer-nested', DrawerNestedDemo, 'Open Drawer', 'Drawer', 'right'],
  ['drawer-non-modal', DrawerNonModalDemo, 'Non Modal', 'Non Modal Drawer', 'right'],
  ['drawer-snap-points', DrawerSnapPointsDemo, 'Open Snap Drawer', 'Snap points', 'down'],
];

/** Makes `injectIsMobile` see a narrow screen for the rest of the test. */
function narrowScreen(): void {
  const wide = window.matchMedia;
  window.matchMedia = ((query: string) => ({ ...wide(query), matches: query === '(max-width: 767px)' })) as typeof window.matchMedia;
  onTestFinished(() => void (window.matchMedia = wide));
}

describe('drawer variant demos', () => {
  it.each(DEMOS)('%s opens from its trigger on its edge and closes on Escape', async (_key, demo, name, title, edge) => {
    const user = userEvent.setup();
    await render(demo);
    const trigger = screen.getByRole('button', { name });
    await user.click(trigger);
    await settle();
    const drawer = screen.getByRole('dialog', { name: title });
    expect(drawer.getAttribute('data-swipe-direction')).toBe(edge);
    await user.keyboard('{Escape}');
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(document.activeElement).toBe(trigger);
  });

  it.each(DEMOS)('%s closes from its Close button', async (_key, demo, name, title) => {
    const user = userEvent.setup();
    await render(demo);
    await user.click(screen.getByRole('button', { name }));
    await settle();
    const drawer = screen.getByRole('dialog', { name: title });
    await user.click(drawer.querySelector<HTMLElement>('[data-slot="drawer-close"]')!);
    expect(screen.queryByRole('dialog')).toBeNull();
  });

  it('keeps the page usable beside the non-modal drawer, and an outside press leaves it open', async () => {
    const user = userEvent.setup();
    await render(DrawerNonModalDemo);
    await user.click(screen.getByRole('button', { name: 'Non Modal' }));
    await settle();
    const drawer = screen.getByRole('dialog', { name: 'Non Modal Drawer' });
    expect(drawer.getAttribute('aria-modal')).not.toBe('true');
    expect(document.querySelector('[data-slot="drawer-backdrop"]')).toBeNull();
    await user.click(document.body);
    expect(screen.getByRole('dialog', { name: 'Non Modal Drawer' })).toBeTruthy();
  });

  it('stacks four drawers, and Escape closes only the frontmost', async () => {
    const user = userEvent.setup();
    await render(DrawerNestedDemo);
    await user.click(screen.getByRole('button', { name: 'Open Drawer' }));
    for (const name of ['Open Nested Drawer', 'Open Third Drawer', 'Open Fourth Drawer']) {
      await settle();
      await user.click(screen.getByRole('button', { name }));
    }
    await settle();
    expect(screen.getByRole('dialog', { name: 'Fourth Drawer' })).toBeTruthy();
    expect(document.querySelectorAll('[role=dialog][data-open]')).toHaveLength(4);
    await user.keyboard('{Escape}');
    expect(screen.queryByRole('dialog', { name: 'Fourth Drawer' })).toBeNull();
    expect(document.querySelectorAll('[role=dialog][data-open]')).toHaveLength(3);
    expect(document.activeElement).toBe(screen.getByRole('button', { name: 'Open Fourth Drawer' }));
  });

  it('opens the nested drawers from the bottom with a handle on a narrow screen', async () => {
    narrowScreen();
    const user = userEvent.setup();
    await render(DrawerNestedDemo);
    await user.click(screen.getByRole('button', { name: 'Open Drawer' }));
    await settle();
    const drawer = screen.getByRole('dialog', { name: 'Drawer' });
    expect(drawer.getAttribute('data-swipe-direction')).toBe('down');
    expect(drawer.querySelector('[data-slot="drawer-handle"]')).not.toBeNull();
  });

  it.each([
    [DrawerSwipeHandleDemo, 'Open Drawer', true],
    [DrawerSnapPointsDemo, 'Open Snap Drawer', true],
    [DrawerSidesDemo, 'Open Left Drawer', false],
  ] as const)('draws a Resize handle only where the demo asks for one (%#)', async (demo, name, handle) => {
    const user = userEvent.setup();
    await render(demo);
    await user.click(screen.getByRole('button', { name }));
    await settle();
    expect(screen.queryByRole('button', { name: 'Resize' }) !== null).toBe(handle);
  });

  it('marks the snap point drawer', async () => {
    const user = userEvent.setup();
    await render(DrawerSnapPointsDemo);
    await user.click(screen.getByRole('button', { name: 'Open Snap Drawer' }));
    await settle();
    const drawer = screen.getByRole('dialog', { name: 'Snap points' });
    expect(drawer.hasAttribute('data-snap-points')).toBe(true);
  });

  it('shows the profile form in a dialog on a wide screen', async () => {
    const user = userEvent.setup();
    await render(DrawerDialogDemo);
    await user.click(screen.getByRole('button', { name: 'Edit Profile' }));
    await settle();
    const dialog = screen.getByRole('dialog', { name: 'Edit profile' });
    expect(dialog.getAttribute('data-swipe-direction')).toBeNull();
    expect((screen.getByRole('textbox', { name: 'Email' }) as HTMLInputElement).value).toBe('shadcn@example.com');
    await user.keyboard('{Escape}');
    expect(screen.queryByRole('dialog')).toBeNull();
  });

  it('shows the profile form in a drawer from the bottom on a narrow screen', async () => {
    narrowScreen();
    const user = userEvent.setup();
    await render(DrawerDialogDemo);
    await user.click(screen.getByRole('button', { name: 'Edit Profile' }));
    await settle();
    const drawer = screen.getByRole('dialog', { name: 'Edit profile' });
    expect(drawer.getAttribute('data-swipe-direction')).toBe('down');
    expect((screen.getByRole('textbox', { name: 'Username' }) as HTMLInputElement).value).toBe('@shadcn');
  });

  // One bridge for the file: it has no `destroy` and remembers what earlier tests removed.
  const bridge = probeBridge();

  it.each([...DEMOS.map(([key, demo]) => [key, demo] as const), ['drawer-dialog', DrawerDialogDemo] as const])(
    '%s is agent-ready',
    async (key, demo) => {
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
    },
  );
});
