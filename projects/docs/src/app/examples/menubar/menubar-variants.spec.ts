// The variant demos of the menubar page, as a reader uses them: each trigger opens its menu, the arrow
// keys move to the next menu, Escape and an outside press close it, submenus open, checkbox and radio
// items toggle, and each demo is clean through ui-sdk's bridge (K5).
import '../../../testing/jsdom';
import { type Type } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { render, screen, within } from '@testing-library/angular';
import userEvent from '@testing-library/user-event';
import { settle } from '@ui-sdk/core/testing';
import { checkAgentReady, probeBridge } from '../../../../../registry/testing/agent';
import { PreviewLanguage } from '../../docs/preview/language';
import { MenubarCheckboxDemo } from './checkbox-demo';
import { MenubarHighlightDemo } from './highlight-demo';
import { MenubarIconsDemo } from './icons-demo';
import { MenubarRadioDemo } from './radio-demo';
import { MenubarRtlDemo } from './rtl-demo';
import { MenubarSubmenuDemo } from './submenu-demo';

// jsdom has no top layer, so an open popover counts as hidden unless a rule shows it, as
// projects/registry/test-setup.ts does for the registry's specs.
document.head.append(Object.assign(document.createElement('style'), { textContent: '[popover] { display: block !important }' }));

// Each demo, the name of its bar, and each menu's trigger with the rows of that menu in order.
const DEMOS: readonly (readonly [key: string, demo: Type<unknown>, bar: string, menus: readonly (readonly [string, readonly string[]])[]])[] = [
  [
    'menubar-checkbox',
    MenubarCheckboxDemo,
    'Browser',
    [
      ['View', ['Always Show Bookmarks Bar', 'Always Show Full URLs', 'Reload', 'Force Reload']],
      ['Format', ['Strikethrough', 'Code', 'Superscript']],
    ],
  ],
  [
    'menubar-radio',
    MenubarRadioDemo,
    'Settings',
    [
      ['Profiles', ['Andy', 'Benoit', 'Luis', 'Edit...', 'Add Profile...']],
      ['Theme', ['Light', 'Dark', 'System']],
    ],
  ],
  [
    'menubar-submenu',
    MenubarSubmenuDemo,
    'Editor',
    [
      ['File', ['Share', 'Print...']],
      ['Edit', ['Undo', 'Redo', 'Find', 'Cut', 'Copy', 'Paste']],
    ],
  ],
  [
    'menubar-icons',
    MenubarIconsDemo,
    'Project',
    [
      ['File', ['New File', 'Open Folder', 'Save']],
      ['More', ['Settings', 'Help', 'Delete']],
    ],
  ],
  [
    'menubar-rtl',
    MenubarRtlDemo,
    'المتصفح',
    [
      ['ملف', ['علامة تبويب جديدة', 'نافذة جديدة', 'نافذة التصفح المتخفي الجديدة', 'مشاركة', 'طباعة...']],
      ['تعديل', ['تراجع', 'إعادة', 'بحث', 'قص', 'نسخ', 'لصق']],
      [
        'عرض',
        ['شريط الإشارات المرجعية', 'عناوين URL الكاملة', 'إعادة تحميل', 'إعادة تحميل قسري', 'تبديل وضع ملء الشاشة', 'إخفاء الشريط الجانبي'],
      ],
      ['الملفات الشخصية', ['Andy', 'Benoit', 'Luis', 'تعديل...', 'إضافة ملف شخصي...']],
    ],
  ],
  [
    'menubar-highlight',
    MenubarHighlightDemo,
    'Notes',
    [
      ['Note', ['New note', 'Duplicate', 'Export', 'Delete']],
      ['Text', ['Bold', 'Italic', 'Underline']],
      ['Window', ['Sidebar', 'Toolbar', 'Minimize']],
    ],
  ],
];

const menuRows = (menu: HTMLElement): HTMLElement[] =>
  [...menu.querySelectorAll<HTMLElement>('[role=menuitem], [role=menuitemcheckbox], [role=menuitemradio]')].filter(
    (row) => row.closest('[t0MenubarContent], [t0MenubarSubContent]') === menu,
  );

const trigger = (name: string) => within(screen.getByRole('menubar')).getByRole('menuitem', { name });

const open = async (name: string) => {
  const user = userEvent.setup();
  await user.click(trigger(name));
  await settle();
  return { user, menu: screen.getByRole('menu') };
};

describe('menubar variant demos', () => {
  it.each(DEMOS)('%s opens each menu from its trigger, and Escape closes it', async (_key, demo, bar, menus) => {
    await render(demo);
    expect(screen.getByRole('menubar', { name: bar })).toBeTruthy();
    for (const [name, rows] of menus) {
      const { user, menu } = await open(name);
      expect(trigger(name).getAttribute('aria-expanded')).toBe('true');
      expect(menuRows(menu).map((row) => row.textContent!.trim())).toEqual(rows.map((row) => expect.stringContaining(row)));
      await user.keyboard('{Escape}');
      expect(screen.queryByRole('menu')).toBeNull();
      expect(trigger(name).getAttribute('aria-expanded')).toBe('false');
    }
  });

  it.each(DEMOS)('%s moves to another menu with the arrow key while one is open', async (_key, demo, _bar, menus) => {
    const { container } = await render(demo);
    const rtl = container.querySelector('[dir="rtl"]') !== null;
    // Back from the first menu, since forward from File > Share opens its submenu; the bar loops to the last menu.
    const [first] = menus[0];
    const [last] = menus.at(-1)!;
    const user = userEvent.setup();
    await user.tab();
    expect(document.activeElement).toBe(trigger(first));
    await user.keyboard('{ArrowDown}');
    await settle();
    expect(document.activeElement!.closest('[role=menu]')).toBe(screen.getByRole('menu'));
    await user.keyboard(rtl ? '{ArrowRight}' : '{ArrowLeft}');
    await settle();
    expect(trigger(first).getAttribute('aria-expanded')).toBe('false');
    expect(trigger(last).getAttribute('aria-expanded')).toBe('true');
    expect(screen.getAllByRole('menu')).toHaveLength(1);
    await user.keyboard('{Escape}');
    expect(screen.queryByRole('menu')).toBeNull();
  });

  it.each(DEMOS)('%s closes on a press outside it', async (_key, demo, _bar, [[name]]) => {
    await render(demo);
    const { user } = await open(name);
    await user.click(document.body);
    await settle();
    expect(screen.queryByRole('menu')).toBeNull();
    expect(trigger(name).getAttribute('aria-expanded')).toBe('false');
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

  it('toggles checkbox items, keeps the disabled reload, and stays open', async () => {
    await render(MenubarCheckboxDemo);
    const { user, menu } = await open('View');
    const bookmarks = within(menu).getByRole('menuitemcheckbox', { name: 'Always Show Bookmarks Bar' });
    const urls = within(menu).getByRole('menuitemcheckbox', { name: 'Always Show Full URLs' });
    expect([bookmarks, urls].map((row) => row.getAttribute('aria-checked'))).toEqual(['false', 'true']);
    await user.click(bookmarks);
    await user.click(urls);
    expect([bookmarks, urls].map((row) => row.getAttribute('aria-checked'))).toEqual(['true', 'false']);
    expect(within(menu).getByRole('menuitem', { name: /Force Reload/ }).getAttribute('aria-disabled')).toBe('true');
    expect(screen.getByRole('menu')).toBe(menu);
  });

  it('chooses one profile and one theme at a time', async () => {
    await render(MenubarRadioDemo);
    let { user, menu } = await open('Profiles');
    expect(within(menu).getByRole('menuitemradio', { name: 'Benoit' }).getAttribute('aria-checked')).toBe('true');
    await user.click(within(menu).getByRole('menuitemradio', { name: 'Luis' }));
    expect(within(menu).getByRole('menuitemradio', { name: 'Luis' }).getAttribute('aria-checked')).toBe('true');
    expect(within(menu).getByRole('menuitemradio', { name: 'Benoit' }).getAttribute('aria-checked')).toBe('false');
    await user.keyboard('{Escape}');

    ({ user, menu } = await open('Theme'));
    expect(within(menu).getByRole('menuitemradio', { name: 'System' }).getAttribute('aria-checked')).toBe('true');
    await user.click(within(menu).getByRole('menuitemradio', { name: 'Dark' }));
    expect(within(menu).getByRole('menuitemradio', { name: 'Dark' }).getAttribute('aria-checked')).toBe('true');
  });

  it('opens the Share and Find submenus', async () => {
    await render(MenubarSubmenuDemo);
    let { user } = await open('File');
    await user.hover(screen.getByRole('menuitem', { name: 'Share' }));
    expect(await screen.findByRole('menuitem', { name: 'Email link' })).toBeTruthy();
    expect(screen.getAllByRole('menu')).toHaveLength(2);
    await user.keyboard('{Escape}');
    await user.keyboard('{Escape}');

    ({ user } = await open('Edit'));
    await user.hover(screen.getByRole('menuitem', { name: 'Find' }));
    expect(await screen.findByRole('menuitem', { name: 'Find Previous' })).toBeTruthy();
  });

  it('writes each shortcut for the platform and names it to assistive technology', async () => {
    await render(MenubarSubmenuDemo);
    const { menu } = await open('Edit');
    const redo = within(menu).getByRole('menuitem', { name: /Redo/ });
    expect(redo.getAttribute('aria-keyshortcuts')).toBe('Control+Shift+Z');
    expect(redo.querySelector('[data-slot="menu-shortcut"]')!.textContent).not.toBe('');
  });

  it('puts one highlight behind the trigger of the open menu and one behind the row with the focus', async () => {
    const { container } = await render(MenubarHighlightDemo);
    const { user } = await open('Note');
    const targets = () => [...container.querySelectorAll('[data-highlight-target]')].map((element) => element.textContent!.trim());
    await user.keyboard('{ArrowDown}{ArrowDown}{ArrowDown}');
    expect(targets()).toEqual(['Note', 'Export']);
    await user.keyboard('{ArrowRight}');
    await settle();
    expect(targets()).toEqual(['Note', 'Export', 'PDF']);
    await user.keyboard('{ArrowRight}');
    await settle();
    expect(trigger('Text').getAttribute('aria-expanded')).toBe('true');
    expect(targets().slice(0, 1)).toEqual(['Text']);
    expect(container.querySelectorAll('[t0MenubarContentHighlight]')).toHaveLength(4);
  });

  it('draws an icon in each row and marks Delete destructive', async () => {
    await render(MenubarIconsDemo);
    const { menu } = await open('More');
    for (const row of menuRows(menu)) expect(row.querySelector('svg')).toBeTruthy();
    expect(within(menu).getByRole('menuitem', { name: 'Delete' }).getAttribute('data-variant')).toBe('destructive');
    expect(within(menu).getByRole('menuitem', { name: 'Settings' }).getAttribute('data-variant')).toBe('default');
  });

  it('draws the RTL demo right to left in Arabic', async () => {
    await render(MenubarRtlDemo);
    expect(screen.getByRole('menubar').getAttribute('dir')).toBe('rtl');
    const { menu } = await open('ملف');
    expect(menu.closest('[dir]')!.getAttribute('dir')).toBe('rtl');
    expect(menu.getAttribute('data-lang')).toBe('ar');
  });

  it('draws the RTL demo in the language of the frame around it, and follows a new choice', async () => {
    const preview = new PreviewLanguage();
    preview.language.set('he');
    const { fixture } = await render(MenubarRtlDemo, { providers: [{ provide: PreviewLanguage, useValue: preview }] });
    expect(screen.getByRole('menubar', { name: 'דפדפן' }).getAttribute('dir')).toBe('rtl');

    preview.language.set('en');
    fixture.detectChanges();
    expect(screen.getByRole('menubar', { name: 'Browser' }).getAttribute('dir')).toBe('ltr');
    expect(trigger('File')).toBeTruthy();
  });
});
