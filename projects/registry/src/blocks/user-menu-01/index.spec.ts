// The user-menu-01 block: the account menu, the status, the theme switch, and every control usable by an agent.
//
// jsdom has no layout and no stylesheet, so this file stubs:
//   [popover] -> display: block, because jsdom's popover never opens and the UA sheet hides it
// Not covered: where the menus open, the highlight of the menu, and the view transition of the theme.
import { Component, DOCUMENT, effect, inject } from '@angular/core';
import { render, screen, waitFor } from '@testing-library/angular';
import userEvent from '@testing-library/user-event';
import { checkAgentReady, probeBridge } from '../../../testing/agent';
import { UserMenu01 } from './index';

document.head.append(Object.assign(document.createElement('style'), { textContent: '[popover] { display: block !important }' }));
const root = document.documentElement;
const before = root.className;
afterEach(() => (root.className = before));

const bridge = probeBridge();

async function renderBlock() {
  const { fixture } = await render(UserMenu01);
  await fixture.whenStable();
  return { user: userEvent.setup(), fixture };
}

/** An app that sets its theme in an effect, which runs after the block is made. */
@Component({ selector: 't0-dark-app', imports: [UserMenu01], template: '<t0-user-menu-01 />' })
class DarkApp {
  constructor() {
    const { documentElement } = inject(DOCUMENT);
    effect(() => documentElement.classList.add('dark'));
  }
}

describe('user-menu-01', () => {
  it('is agent-ready, closed and open', async () => {
    const { user, fixture } = await renderBlock();
    expect((await checkAgentReady(bridge, fixture, 'user-menu-01')).failures).toEqual([]);
    await user.click(screen.getByRole('button', { name: 'Account of Olivia Martin, Available' }));
    await screen.findByRole('menuitem', { name: 'Log out' });
    expect((await checkAgentReady(bridge, fixture, 'user-menu-01 open')).failures).toEqual([]);
  });

  it('sets the status in the submenu, and the name of the trigger says it', async () => {
    const { user } = await renderBlock();
    await user.click(screen.getByRole('button', { name: 'Account of Olivia Martin, Available' }));
    await user.click(await screen.findByRole('menuitem', { name: 'Status: Available' }));
    const busy = await screen.findByRole('menuitemradio', { name: 'Busy' });
    await user.click(busy);
    await waitFor(() => expect(busy.getAttribute('aria-checked')).toBe('true'));
    expect(document.querySelector('[data-slot="avatar-badge"]')!.className).toContain('bg-red-600');
    expect(document.querySelector('[aria-haspopup="menu"]')!.getAttribute('aria-label')).toBe('Account of Olivia Martin, Busy');
  });

  it('starts on the theme that the app sets in an effect', async () => {
    await render(DarkApp);
    await waitFor(() => expect(screen.getByRole('button', { name: 'Dark mode' }).getAttribute('aria-pressed')).toBe('true'));
  });

  it('turns the page dark and back, and follows a change made elsewhere', async () => {
    const { user } = await renderBlock();
    const button = screen.getByRole('button', { name: 'Dark mode' });
    const pressed = () => button.getAttribute('aria-pressed');
    expect(pressed()).toBe('false');
    await user.click(button);
    await waitFor(() => expect([root.classList.contains('dark'), pressed()]).toEqual([true, 'true']));
    root.classList.remove('dark');
    await waitFor(() => expect(pressed()).toBe('false'));
  });
});
