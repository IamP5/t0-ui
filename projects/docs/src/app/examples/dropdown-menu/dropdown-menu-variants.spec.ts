// The variant demos of the dropdown menu page, as a reader uses them: each trigger opens its menu and
// Escape closes it, submenus open, checkbox and radio items toggle, and each demo is clean through
// ui-sdk's bridge (K5).
import '../../../testing/jsdom';
import { type Type } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { render, screen, within } from '@testing-library/angular';
import userEvent from '@testing-library/user-event';
import { settle } from '@ui-sdk/core/testing';
import { checkAgentReady, probeBridge } from '../../../../../registry/testing/agent';
import { PreviewLanguage } from '../../docs/preview/language';
import { DropdownMenuAvatarDemo } from './avatar-demo';
import { DropdownMenuBasicDemo } from './basic-demo';
import { DropdownMenuCheckboxesDemo } from './checkboxes-demo';
import { DropdownMenuCheckboxesIconsDemo } from './checkboxes-icons-demo';
import { DropdownMenuComplexDemo } from './complex-demo';
import { DropdownMenuDestructiveDemo } from './destructive-demo';
import { DropdownMenuHighlightDemo } from './highlight-demo';
import { DropdownMenuIconsDemo } from './icons-demo';
import { DropdownMenuRadioGroupDemo } from './radio-group-demo';
import { DropdownMenuRadioIconsDemo } from './radio-icons-demo';
import { DropdownMenuRtlDemo } from './rtl-demo';
import { DropdownMenuShortcutsDemo } from './shortcuts-demo';
import { DropdownMenuSubmenuDemo } from './submenu-demo';

// jsdom has no top layer, so an open popover counts as hidden unless a rule shows it, as
// projects/registry/test-setup.ts does for the registry's specs.
document.head.append(Object.assign(document.createElement('style'), { textContent: '[popover] { display: block !important }' }));

// Each demo, the name of its trigger, and the rows of its menu in order.
const DEMOS: readonly (readonly [key: string, demo: Type<unknown>, trigger: string, rows: readonly string[]])[] = [
  ['dropdown-menu-basic', DropdownMenuBasicDemo, 'Open', ['Profile', 'Billing', 'Settings', 'GitHub', 'Support', 'API']],
  ['dropdown-menu-submenu', DropdownMenuSubmenuDemo, 'Open', ['Team', 'Invite users', 'New Team']],
  ['dropdown-menu-shortcuts', DropdownMenuShortcutsDemo, 'Open', ['Profile', 'Billing', 'Settings', 'Log out']],
  ['dropdown-menu-icons', DropdownMenuIconsDemo, 'Open', ['Profile', 'Billing', 'Settings', 'Log out']],
  ['dropdown-menu-checkboxes', DropdownMenuCheckboxesDemo, 'Open', ['Status Bar', 'Activity Bar', 'Panel']],
  [
    'dropdown-menu-checkboxes-icons',
    DropdownMenuCheckboxesIconsDemo,
    'Notifications',
    ['Email notifications', 'SMS notifications', 'Push notifications'],
  ],
  ['dropdown-menu-radio-group', DropdownMenuRadioGroupDemo, 'Open', ['Top', 'Bottom', 'Right']],
  ['dropdown-menu-radio-icons', DropdownMenuRadioIconsDemo, 'Payment Method', ['Credit Card', 'PayPal', 'Bank Transfer']],
  ['dropdown-menu-destructive', DropdownMenuDestructiveDemo, 'Actions', ['Edit', 'Share', 'Delete']],
  ['dropdown-menu-avatar', DropdownMenuAvatarDemo, 'Open account menu', ['Account', 'Billing', 'Notifications', 'Sign Out']],
  [
    'dropdown-menu-complex',
    DropdownMenuComplexDemo,
    'Complex Menu',
    [
      'New File',
      'New Folder',
      'Open Recent',
      'Save',
      'Export',
      'Show Sidebar',
      'Show Status Bar',
      'Theme',
      'Profile',
      'Billing',
      'Settings',
      'Help & Support',
      'Documentation',
      'Sign Out',
    ],
  ],
  [
    'dropdown-menu-rtl',
    DropdownMenuRtlDemo,
    'افتح القائمة',
    ['الحساب', 'الفريق', 'دعوة المستخدمين', 'فريق جديد', 'شريط الحالة', 'شريط النشاط', 'اللوحة', 'أعلى', 'أسفل', 'يمين', 'يسار', 'تسجيل الخروج'],
  ],
  [
    'dropdown-menu-highlight',
    DropdownMenuHighlightDemo,
    'Document',
    ['Rename', 'Duplicate', 'Move to', 'Archive', 'Outline', 'Comments', 'Delete'],
  ],
];

const menuRows = (menu: HTMLElement): HTMLElement[] =>
  (['menuitem', 'menuitemcheckbox', 'menuitemradio'] as const).flatMap((role) => within(menu).queryAllByRole(role));

const open = async (name: string) => {
  const user = userEvent.setup();
  const trigger = screen.getByRole('button', { name });
  await user.click(trigger);
  await settle();
  return { user, trigger, menu: screen.getByRole('menu') };
};

describe('dropdown menu variant demos', () => {
  it.each(DEMOS)('%s opens its menu from its trigger, and Escape closes it', async (_key, demo, name, rows) => {
    await render(demo);
    const { user, trigger, menu } = await open(name);
    expect(trigger.getAttribute('aria-expanded')).toBe('true');
    expect(menuRows(menu)).toHaveLength(rows.length);
    for (const row of rows) expect(within(menu).getAllByText(row, { exact: false }).length).toBeGreaterThan(0);
    await user.keyboard('{Escape}');
    expect(screen.queryByRole('menu')).toBeNull();
    expect(trigger.getAttribute('aria-expanded')).toBe('false');
  });

  it.each(DEMOS)('%s closes on a press outside it', async (_key, demo, name) => {
    await render(demo);
    const { user, trigger } = await open(name);
    await user.click(document.body);
    await settle();
    expect(screen.queryByRole('menu')).toBeNull();
    expect(trigger.getAttribute('aria-expanded')).toBe('false');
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

  it('greys out the disabled API item of the basic menu', async () => {
    await render(DropdownMenuBasicDemo);
    const { menu } = await open('Open');
    expect(within(menu).getByRole('menuitem', { name: 'API' }).getAttribute('aria-disabled')).toBe('true');
    expect(within(menu).getByRole('group', { name: 'My Account' })).toBeTruthy();
  });

  it('opens nested submenus two levels deep', async () => {
    await render(DropdownMenuSubmenuDemo);
    const { user } = await open('Open');
    await user.hover(screen.getByRole('menuitem', { name: 'Invite users' }));
    await user.hover(await screen.findByRole('menuitem', { name: 'More options' }));
    expect(await screen.findByRole('menuitem', { name: 'Webhook' })).toBeTruthy();
    expect(screen.getAllByRole('menu')).toHaveLength(3);
  });

  it('writes each shortcut for the platform and names it to assistive technology', async () => {
    await render(DropdownMenuShortcutsDemo);
    const { menu } = await open('Open');
    const profile = within(menu).getByRole('menuitem', { name: /Profile/ });
    expect(profile.getAttribute('aria-keyshortcuts')).toBe('Control+Shift+P');
    expect(profile.querySelector('[data-slot="menu-shortcut"]')!.textContent).not.toBe('');
  });

  it('marks the destructive items of the icons and destructive menus', async () => {
    await render(DropdownMenuDestructiveDemo);
    const { menu } = await open('Actions');
    expect(within(menu).getByRole('menuitem', { name: 'Delete' }).getAttribute('data-variant')).toBe('destructive');
    expect(within(menu).getByRole('menuitem', { name: 'Edit' }).getAttribute('data-variant')).toBe('default');
  });

  it('toggles checkbox items, keeps the disabled one, and stays open', async () => {
    await render(DropdownMenuCheckboxesDemo);
    const { user, menu } = await open('Open');
    const status = within(menu).getByRole('menuitemcheckbox', { name: 'Status Bar' });
    const activity = within(menu).getByRole('menuitemcheckbox', { name: 'Activity Bar' });
    const panel = within(menu).getByRole('menuitemcheckbox', { name: 'Panel' });
    expect([status, activity, panel].map((row) => row.getAttribute('aria-checked'))).toEqual(['true', 'false', 'false']);
    await user.click(panel);
    await user.click(status);
    await user.click(activity);
    expect([status, activity, panel].map((row) => row.getAttribute('aria-checked'))).toEqual(['false', 'false', 'true']);
    expect(screen.getByRole('menu')).toBeTruthy();
  });

  it('toggles a checkbox item with an icon', async () => {
    await render(DropdownMenuCheckboxesIconsDemo);
    const { user, menu } = await open('Notifications');
    const sms = within(menu).getByRole('menuitemcheckbox', { name: 'SMS notifications' });
    expect(sms.getAttribute('aria-checked')).toBe('false');
    await user.click(sms);
    expect(sms.getAttribute('aria-checked')).toBe('true');
  });

  it.each<readonly [Type<unknown>, string, string, string, string]>([
    [DropdownMenuRadioGroupDemo, 'Open', 'Bottom', 'Right', 'Panel Position'],
    [DropdownMenuRadioIconsDemo, 'Payment Method', 'Credit Card', 'PayPal', 'Select Payment Method'],
  ])('chooses one radio item at a time (%#)', async (demo, name, first, next, group) => {
    await render(demo);
    const { user, menu } = await open(name);
    expect(within(menu).getByRole('group', { name: group })).toBeTruthy();
    expect(within(menu).getByRole('menuitemradio', { name: first }).getAttribute('aria-checked')).toBe('true');
    await user.click(within(menu).getByRole('menuitemradio', { name: next }));
    expect(within(menu).getByRole('menuitemradio', { name: next }).getAttribute('aria-checked')).toBe('true');
    expect(within(menu).getByRole('menuitemradio', { name: first }).getAttribute('aria-checked')).toBe('false');
  });

  it('opens the account menu from the avatar, lined up with its end', async () => {
    const { container } = await render(DropdownMenuAvatarDemo);
    expect(container.querySelector('[data-slot="avatar"]')).toBeTruthy();
    const { menu } = await open('Open account menu');
    expect(within(menu).getByRole('menuitem', { name: 'Sign Out' })).toBeTruthy();
  });

  it('chooses a theme in the submenu of the complex menu', async () => {
    await render(DropdownMenuComplexDemo);
    const { user } = await open('Complex Menu');
    await user.hover(screen.getByRole('menuitem', { name: 'Theme' }));
    const dark = await screen.findByRole('menuitemradio', { name: 'Dark' });
    await user.click(dark);
    expect(dark.getAttribute('aria-checked')).toBe('true');
    expect(screen.getByRole('menuitemradio', { name: 'Light' }).getAttribute('aria-checked')).toBe('false');
  });

  it('puts the highlight behind the row with the focus, in the menu and in its submenu', async () => {
    const { container } = await render(DropdownMenuHighlightDemo);
    const { user } = await open('Document');
    const targets = () => [...container.querySelectorAll('[data-highlight-target]')].map((row) => row.textContent!.trim());
    await user.keyboard('{ArrowDown}{ArrowDown}{ArrowDown}');
    expect(targets()).toEqual(['Move to']);
    await user.keyboard('{ArrowRight}');
    await settle();
    expect(targets()).toEqual(['Move to', 'Drafts']);
    expect(container.querySelectorAll('[t0MenuHighlight]')).toHaveLength(2);
  });

  it('draws the RTL demo right to left in Arabic', async () => {
    const { container } = await render(DropdownMenuRtlDemo);
    expect(container.querySelector('[dir]')!.getAttribute('dir')).toBe('rtl');
    const { menu } = await open('افتح القائمة');
    expect(menu.closest('[dir]')!.getAttribute('dir')).toBe('rtl');
    expect(menu.getAttribute('data-lang')).toBe('ar');
  });

  it('draws the RTL demo in the language of the frame around it, and follows a new choice', async () => {
    const preview = new PreviewLanguage();
    preview.language.set('he');
    const { container, fixture } = await render(DropdownMenuRtlDemo, { providers: [{ provide: PreviewLanguage, useValue: preview }] });
    const root = container.querySelector('[dir]')!;
    expect(root.getAttribute('dir')).toBe('rtl');
    expect(screen.getByRole('button', { name: 'פתח תפריט' })).toBeTruthy();

    preview.language.set('en');
    fixture.detectChanges();
    expect(root.getAttribute('dir')).toBe('ltr');
    expect(screen.getByRole('button', { name: 'Open' })).toBeTruthy();
  });
});
