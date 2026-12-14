// The header-01 block: its navigation, the sheet that holds it on a phone, the theme switch, and every
// control usable by an agent.
//
// jsdom has no layout and no stylesheet, so this file stubs:
//   [popover] -> display: block, because jsdom's popover never opens and the UA sheet hides it
// Not covered: which of the two navigations a window shows, and the sheet that closes when the window
// grows, which verification/motion/site-blocks.test.ts sees in Chromium.
import { render, screen, waitFor, within } from '@testing-library/angular';
import userEvent from '@testing-library/user-event';
import { checkAgentReady, probeBridge } from '../../../testing/agent';
import { Header01 } from './index';

document.head.append(Object.assign(document.createElement('style'), { textContent: '[popover] { display: block !important }' }));
const root = document.documentElement;
const before = root.className;
afterEach(() => (root.className = before));

const bridge = probeBridge();

async function renderBlock() {
  const { fixture } = await render(Header01);
  await fixture.whenStable();
  return { user: userEvent.setup(), fixture };
}

describe('header-01', () => {
  it('is agent-ready, closed and with the sheet open', async () => {
    const { user, fixture } = await renderBlock();
    expect((await checkAgentReady(bridge, fixture, 'header-01')).failures).toEqual([]);
    await user.click(screen.getByRole('button', { name: 'Open menu' }));
    await screen.findByRole('dialog', { name: 'Menu' });
    expect((await checkAgentReady(bridge, fixture, 'header-01 sheet')).failures).toEqual([]);
  });

  it('has the same links in the navigation and in the sheet', async () => {
    const { user } = await renderBlock();
    const main = screen.getByRole('navigation', { name: 'Main' });
    for (const name of ['Pricing', 'Customers']) expect(within(main).getByRole('link', { name })).toBeTruthy();
    await user.click(within(main).getByRole('button', { name: 'Product' }));
    await waitFor(() => expect(screen.getByRole('link', { name: /^Shared inbox\s*Email/ })).toBeTruthy());
    await user.keyboard('{Escape}');

    await user.click(screen.getByRole('button', { name: 'Open menu' }));
    const sheet = within(await screen.findByRole('dialog', { name: 'Menu' }));
    expect(sheet.getAllByRole('link').map((link) => link.textContent!.trim())).toEqual([
      'Shared inbox',
      'Automations',
      'Reports',
      'Integrations',
      'Documentation',
      'Guides',
      'Changelog',
      'Pricing',
      'Customers',
      'Log in',
      'Start for free',
    ]);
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
