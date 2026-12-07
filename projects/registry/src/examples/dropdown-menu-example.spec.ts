// The dropdown-menu example, as a person and an agent meet it. projects/registry/test-setup.ts
// stubs the popover API and layout for jsdom, so this does not cover where a menu is placed (the
// `side` of the Sides frame), the top layer, the dialog's scroll lock, or painted styles.
import { render, screen, within } from '@testing-library/angular';
import userEvent from '@testing-library/user-event';
import { settle } from '@ui-sdk/core/testing';
import { agentEntries, checkAgentReady, probeBridge } from '../../testing/agent';
import { DropdownMenuExample } from './dropdown-menu-example';

// One bridge for the file: it has no `destroy`. Outside a probe its `allow` lets every step run.
const bridge = probeBridge();

const TRIGGERS = [
  'Open Basic',
  'Complex Menu',
  'start',
  'left',
  'top',
  'bottom',
  'right',
  'end',
  'Open With Icons',
  'Open With Shortcuts',
  'Open With Submenu',
  'Checkboxes',
  'Notifications',
  'Radio Group',
  'Payment Method',
  'Actions',
  'Open Dialog',
  'Open With Inset',
];

const setup = async () => {
  const user = userEvent.setup();
  const view = await render(DropdownMenuExample);
  return { user, fixture: view.fixture, container: view.container };
};

const act = async (ref: string, action: string, ...args: unknown[]) => {
  const result = await bridge.agent.act({ steps: [{ ref, action, args }] });
  expect(result.ok, result.error?.message).toBe(true);
  await settle();
};
const open = (menu: string) => act(menu, 'setOpen', true);
const press = (menu: string, item: string) => act(menu, 'press', item);

const trigger = (name: string) => screen.getByRole('button', { name });
const item = (name: string | RegExp) => screen.getByRole('menuitem', { name });
const checkbox = (name: string) => screen.getByRole('menuitemcheckbox', { name });
const radio = (name: string) => screen.getByRole('menuitemradio', { name });
const ITEM_ROLES = ['menuitem', 'menuitemcheckbox', 'menuitemradio'];
/** The items a person can reach in a menu, in page order. A closed submenu's items are hidden. */
const itemNames = (menu: HTMLElement) =>
  ITEM_ROLES.flatMap((role) => within(menu).queryAllByRole(role))
    .filter((element) => element.closest('[role="menu"]') === menu)
    .sort((a, b) => (a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING ? -1 : 1))
    .map((element) => element.textContent?.replace(/\s+/g, ' ').trim());

// ui-sdk wraps a shortcut hint in bidi isolates, U+2066 and U+2069, which a person does not see.
const hint = (element: Element) => element.querySelector('[data-slot="menu-shortcut"]')?.textContent?.replace(/[\u2066\u2069]/g, '');

/** Opens a menu from its trigger with the keyboard, which puts focus on its first item. */
const openWithKeys = async (user: ReturnType<typeof userEvent.setup>, name: string) => {
  trigger(name).focus();
  await user.keyboard('{Enter}');
  await settle();
};

describe('DropdownMenuExample', () => {
  it('renders thirteen titled frames, and every control has a name', async () => {
    const { container } = await setup();
    expect([...container.querySelectorAll('[data-slot="example"] > div:first-child')].map((title) => title.textContent)).toEqual([
      'Basic',
      'Complex',
      'Sides',
      'With Icons',
      'With Shortcuts',
      'With Submenu',
      'With Checkboxes',
      'Checkboxes with Icons',
      'With Radio Group',
      'Radio with Icons',
      'With Destructive Items',
      'In Dialog',
      'With Inset',
    ]);
    expect(screen.getAllByRole('button').map((button) => button.getAttribute('aria-label') ?? button.textContent?.trim())).toEqual(TRIGGERS);
    // The five triggers shadcn names "Open" keep that text and take a name of their own.
    expect(screen.getAllByRole('button').filter((button) => button.textContent?.trim() === 'Open')).toHaveLength(5);
    expect(screen.queryByRole('menu')).not.toBeInTheDocument();
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('is agent-ready, closed and with its dialog open', async () => {
    const { fixture } = await setup();
    const entries = agentEntries(bridge.agent);
    expect(entries.map((entry) => entry.label).sort()).toEqual([...TRIGGERS].sort());

    const closed = await checkAgentReady(bridge, fixture, 'example');
    expect(closed.failures).toEqual([]);
    expect([closed.entries, closed.probes]).toEqual([18, 36]);

    await open('Open Dialog');
    const opened = await checkAgentReady(bridge, fixture, 'example, dialog open');
    expect(opened.failures).toEqual([]);
    expect(agentEntries(bridge.agent).map((entry) => entry.label)).toContain('Open Menu');
  });

  it('Basic: Enter on the trigger opens the menu, and Escape gives focus back', async () => {
    const { user } = await setup();
    await openWithKeys(user, 'Open Basic');
    const menu = screen.getByRole('menu');
    expect(within(menu).getByRole('group', { name: 'My Account' })).toBeInTheDocument();
    expect(itemNames(menu)).toEqual(['Profile', 'Billing', 'Settings', 'GitHub', 'Support', 'API']);
    expect(item('Profile')).toHaveFocus();
    expect(item('API')).toHaveAttribute('aria-disabled', 'true');
    expect(item('Support')).not.toHaveAttribute('aria-disabled');

    await user.keyboard('{Escape}');
    expect(screen.queryByRole('menu')).not.toBeInTheDocument();
    expect(trigger('Open Basic')).toHaveFocus();
  });

  it('Basic: running an item closes the menu', async () => {
    await setup();
    await press('Open Basic', 'Billing');
    expect(trigger('Open Basic')).toHaveAttribute('aria-expanded', 'false');
  });

  it('Complex: shows shortcuts, toggles a view, opens the submenu and marks Sign Out', async () => {
    const { user } = await setup();
    await open('Complex Menu');
    const menu = screen.getByRole('menu');
    expect(within(menu).getByRole('group', { name: 'View' })).toBeInTheDocument();
    expect(item(/Profile/)).toHaveAttribute('aria-keyshortcuts', 'Control+Shift+P');
    expect(item(/Billing/)).toHaveTextContent('Ctrl+B');
    expect(item(/Settings/)).toHaveTextContent('Ctrl+S');
    expect(checkbox('Sidebar')).toHaveAttribute('aria-checked', 'true');
    expect(checkbox('Status Bar')).toHaveAttribute('aria-checked', 'false');
    const signOut = item(/Sign Out/);
    expect(signOut).toHaveAttribute('data-variant', 'destructive');
    expect(signOut).toHaveAttribute('data-agent-confirm', 'Signs you out of your account');
    expect(signOut).toHaveTextContent('Ctrl+Shift+Q');

    await press('Complex Menu', 'Sidebar');
    await press('Complex Menu', 'Status Bar');
    expect(checkbox('Sidebar')).toHaveAttribute('aria-checked', 'false');
    expect(checkbox('Status Bar')).toHaveAttribute('aria-checked', 'true');

    item('Invite Users').focus();
    await user.keyboard('{ArrowRight}');
    await settle();
    expect(item('Email')).toHaveFocus();
    expect(itemNames(screen.getAllByRole('menu')[1]!)).toEqual(['Email', 'Message', 'More...']);
  });

  it.for(['start', 'left', 'top', 'bottom', 'right', 'end'])('Sides: the %s trigger opens its own menu', async (side) => {
    await setup();
    expect(trigger(side)).toHaveClass('capitalize');
    await open(side);
    expect(trigger(side)).toHaveAttribute('aria-expanded', 'true');
    expect(itemNames(screen.getByRole('menu'))).toEqual(['Profile', 'Billing', 'Settings']);
  });

  it('With Icons: every item draws an icon, and Log out is marked for a person', async () => {
    await setup();
    await open('Open With Icons');
    const items = within(screen.getByRole('menu')).getAllByRole('menuitem');
    expect(items.map((element) => element.textContent?.trim())).toEqual(['Profile', 'Billing', 'Settings', 'Log out']);
    for (const element of items) expect(element.querySelector('svg[aria-hidden="true"]')).not.toBeNull();
    expect(item('Log out')).toHaveAttribute('data-variant', 'destructive');
    expect(item('Log out')).toHaveAttribute('data-agent-confirm', 'Logs you out of your account');
    expect(item('Profile')).toHaveAttribute('data-variant', 'default');
  });

  it('With Shortcuts: each item shows its shortcut and announces it', async () => {
    await setup();
    await open('Open With Shortcuts');
    const shown = within(screen.getByRole('menu'))
      .getAllByRole('menuitem')
      .map((element) => [hint(element), element.getAttribute('aria-keyshortcuts')]);
    expect(shown).toEqual([
      ['Ctrl+Shift+P', 'Control+Shift+P'],
      ['Ctrl+B', 'Control+B'],
      ['Ctrl+S', 'Control+S'],
      ['Ctrl+K', 'Control+K'],
      ['Ctrl+Shift+Q', 'Control+Shift+Q'],
    ]);
    expect(item(/Keyboard shortcuts/)).toBeInTheDocument();
  });

  it('With Submenu: ArrowRight opens the submenu and ArrowLeft closes it', async () => {
    const { user } = await setup();
    await openWithKeys(user, 'Open With Submenu');
    expect(item('Team')).toHaveFocus();
    expect(item(/New Team/)).toHaveTextContent('Ctrl+T');
    await user.keyboard('{ArrowDown}');
    expect(item('Invite users')).toHaveFocus();
    expect(item('Invite users')).toHaveAttribute('aria-haspopup', 'menu');

    await user.keyboard('{ArrowRight}');
    await settle();
    expect(item('Email')).toHaveFocus();
    const submenu = screen.getAllByRole('menu')[1]!;
    expect(itemNames(submenu)).toEqual(['Email', 'Message', 'More...']);
    expect(within(submenu).getAllByRole('separator')).toHaveLength(1);

    await user.keyboard('{ArrowLeft}');
    await settle();
    expect(item('Invite users')).toHaveFocus();
    expect(screen.getAllByRole('menu')).toHaveLength(1);
  });

  it('With Checkboxes: Panel toggles, and the disabled Activity Bar does not', async () => {
    const { user } = await setup();
    await open('Checkboxes');
    expect(within(screen.getByRole('menu')).getByRole('group', { name: 'Appearance' })).toBeInTheDocument();
    expect(checkbox('Status Bar')).toHaveAttribute('aria-checked', 'true');
    expect(checkbox('Activity Bar')).toHaveAttribute('aria-checked', 'false');
    expect(checkbox('Activity Bar')).toHaveAttribute('aria-disabled', 'true');
    expect(checkbox('Panel')).toHaveAttribute('aria-checked', 'false');

    await press('Checkboxes', 'Panel');
    expect(checkbox('Panel')).toHaveAttribute('aria-checked', 'true');
    await press('Checkboxes', 'Status Bar');
    expect(checkbox('Status Bar')).toHaveAttribute('aria-checked', 'false');

    checkbox('Activity Bar').focus();
    await user.keyboard(' ');
    expect(checkbox('Activity Bar')).toHaveAttribute('aria-checked', 'false');
    expect(trigger('Checkboxes')).toHaveAttribute('aria-expanded', 'true');
  });

  it('Checkboxes with Icons: one notification changes and the others keep their state', async () => {
    const { user } = await setup();
    await open('Notifications');
    const state = () => ['Email notifications', 'SMS notifications', 'Push notifications'].map((name) => checkbox(name).getAttribute('aria-checked'));
    expect(within(screen.getByRole('menu')).getByRole('group', { name: 'Notification Preferences' })).toBeInTheDocument();
    expect(state()).toEqual(['true', 'false', 'true']);

    await press('Notifications', 'SMS notifications');
    expect(state()).toEqual(['true', 'true', 'true']);

    checkbox('Email notifications').focus();
    await user.keyboard(' ');
    expect(state()).toEqual(['false', 'true', 'true']);
  });

  it('With Radio Group: Top replaces Bottom, and the disabled Right cannot be picked', async () => {
    const { user } = await setup();
    await open('Radio Group');
    const state = () => ['Top', 'Bottom', 'Right'].map((name) => radio(name).getAttribute('aria-checked'));
    expect(within(screen.getByRole('menu')).getByRole('group', { name: 'Panel Position' })).toBeInTheDocument();
    expect(state()).toEqual(['false', 'true', 'false']);
    expect(radio('Right')).toHaveAttribute('aria-disabled', 'true');

    await press('Radio Group', 'Top');
    expect(state()).toEqual(['true', 'false', 'false']);

    radio('Right').focus();
    await user.keyboard(' ');
    expect(state()).toEqual(['true', 'false', 'false']);
  });

  it('Radio with Icons: picking PayPal replaces Credit Card', async () => {
    await setup();
    await open('Payment Method');
    const state = () => ['Credit Card', 'PayPal', 'Bank Transfer'].map((name) => radio(name).getAttribute('aria-checked'));
    expect(within(screen.getByRole('menu')).getByRole('group', { name: 'Select Payment Method' })).toBeInTheDocument();
    expect(state()).toEqual(['true', 'false', 'false']);

    await press('Payment Method', 'PayPal');
    expect(state()).toEqual(['false', 'true', 'false']);
    await press('Payment Method', 'Bank Transfer');
    expect(state()).toEqual(['false', 'false', 'true']);
  });

  it('With Destructive Items: Delete alone is destructive and marked for a person', async () => {
    await setup();
    await open('Actions');
    const menu = screen.getByRole('menu');
    expect(itemNames(menu)).toEqual(['Edit', 'Share', 'Archive', 'Delete']);
    expect(within(menu).getAllByRole('separator')).toHaveLength(1);
    expect(item('Delete')).toHaveAttribute('data-variant', 'destructive');
    expect(item('Delete')).toHaveAttribute('data-agent-confirm', 'Deletes the item');
    for (const name of ['Edit', 'Share', 'Archive']) {
      expect(item(name)).toHaveAttribute('data-variant', 'default');
      expect(item(name)).not.toHaveAttribute('data-agent-confirm');
    }

    await press('Actions', 'Archive');
    expect(trigger('Actions')).toHaveAttribute('aria-expanded', 'false');
  });

  it('In Dialog: the dialog opens with its title, its menu and submenu work, and Escape closes each in turn', async () => {
    const { user } = await setup();
    await user.click(trigger('Open Dialog'));
    await settle();
    const dialog = screen.getByRole('dialog', { name: 'Dropdown Menu Example' });
    expect(dialog).toHaveAccessibleDescription('Click the button below to see the dropdown menu.');
    expect(within(dialog).getByRole('button', { name: 'Close' })).toBeInTheDocument();

    await openWithKeys(user, 'Open Menu');
    expect(itemNames(screen.getByRole('menu'))).toEqual(['Copy', 'Cut', 'Paste', 'More Options', 'Delete']);
    expect(item('Copy')).toHaveFocus();
    expect(item('Delete')).toHaveAttribute('data-variant', 'destructive');
    expect(item('Delete')).toHaveAttribute('data-agent-confirm', 'Deletes the selection');

    await user.keyboard('{ArrowDown}{ArrowDown}{ArrowDown}{ArrowRight}');
    await settle();
    expect(item('Save Page...')).toHaveFocus();
    expect(itemNames(screen.getAllByRole('menu')[1]!)).toEqual(['Save Page...', 'Create Shortcut...', 'Name Window...', 'Developer Tools']);

    await user.keyboard('{Escape}');
    await settle();
    await user.keyboard('{Escape}');
    await settle();
    expect(screen.queryByRole('menu')).not.toBeInTheDocument();
    expect(screen.getByRole('dialog')).toBeInTheDocument();
    expect(trigger('Open Menu')).toHaveFocus();

    await user.keyboard('{Escape}');
    await settle();
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(trigger('Open Dialog')).toHaveFocus();
  });

  it('With Inset: insets line up, a checkbox and the theme change, and the submenu opens', async () => {
    const { user } = await setup();
    await open('Open With Inset');
    const menu = screen.getByRole('menu');
    for (const name of ['Actions', 'Appearance', 'Theme']) expect(within(menu).getByRole('group', { name })).toBeInTheDocument();
    expect(item('Paste')).toHaveAttribute('data-inset');
    expect(item('Copy')).not.toHaveAttribute('data-inset');
    expect(within(menu).getByText('Appearance')).toHaveAttribute('data-inset');
    expect(within(menu).getByText('Actions')).not.toHaveAttribute('data-inset');
    expect(checkbox('Bookmarks')).toHaveAttribute('data-inset');
    expect(checkbox('Bookmarks')).toHaveAttribute('aria-checked', 'true');
    expect(checkbox('Full URLs')).toHaveAttribute('aria-checked', 'false');
    const theme = () => ['Light', 'Dark', 'System'].map((name) => radio(name).getAttribute('aria-checked'));
    expect(theme()).toEqual(['false', 'false', 'true']);

    await press('Open With Inset', 'Full URLs');
    await press('Open With Inset', 'Bookmarks');
    await press('Open With Inset', 'Dark');
    expect(checkbox('Full URLs')).toHaveAttribute('aria-checked', 'true');
    expect(checkbox('Bookmarks')).toHaveAttribute('aria-checked', 'false');
    expect(theme()).toEqual(['false', 'true', 'false']);

    const more = item('More Options');
    expect(more).toHaveAttribute('data-inset');
    more.focus();
    await user.keyboard('{ArrowRight}');
    await settle();
    expect(item('Save Page...')).toHaveFocus();
    expect(itemNames(screen.getAllByRole('menu')[1]!)).toEqual(['Save Page...', 'Create Shortcut...']);
  });
});
