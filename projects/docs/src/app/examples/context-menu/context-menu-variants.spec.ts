// The variant demos of the context menu page, as a reader uses them: a right click on each area opens
// its menu and Escape closes it, submenus open, checkbox and radio items toggle, and each demo is
// clean through ui-sdk's bridge (K5).
import '../../../testing/jsdom';
import { type Type } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { render, screen, within } from '@testing-library/angular';
import userEvent from '@testing-library/user-event';
import { settle } from '@ui-sdk/core/testing';
import { checkAgentReady, probeBridge } from '../../../../../registry/testing/agent';
import { PreviewLanguage } from '../../docs/preview/language';
import { ContextMenuBasicDemo } from './basic-demo';
import { ContextMenuCheckboxesDemo } from './checkboxes-demo';
import { ContextMenuDestructiveDemo } from './destructive-demo';
import { ContextMenuGroupsDemo } from './groups-demo';
import { ContextMenuHighlightDemo } from './highlight-demo';
import { ContextMenuIconsDemo } from './icons-demo';
import { ContextMenuRadioDemo } from './radio-demo';
import { ContextMenuRtlDemo } from './rtl-demo';
import { ContextMenuShortcutsDemo } from './shortcuts-demo';
import { ContextMenuSidesDemo } from './sides-demo';
import { ContextMenuSubmenuDemo } from './submenu-demo';

// jsdom has no top layer, so an open popover counts as hidden unless a rule shows it, as
// projects/registry/test-setup.ts does for the registry's specs.
document.head.append(Object.assign(document.createElement('style'), { textContent: '[popover] { display: block !important }' }));

// Each demo, the name of its area, and the rows of its menu in order.
const DEMOS: readonly (readonly [key: string, demo: Type<unknown>, area: string, rows: readonly string[]])[] = [
  ['context-menu-basic', ContextMenuBasicDemo, 'Page', ['Back', 'Forward', 'Reload']],
  ['context-menu-submenu', ContextMenuSubmenuDemo, 'Page', ['Copy', 'Cut', 'More Tools']],
  ['context-menu-shortcuts', ContextMenuShortcutsDemo, 'Page', ['Back', 'Forward', 'Reload', 'Save', 'Save As...']],
  [
    'context-menu-groups',
    ContextMenuGroupsDemo,
    'Page',
    ['New File', 'Open File', 'Save', 'Undo', 'Redo', 'Cut', 'Copy', 'Paste', 'Delete'],
  ],
  ['context-menu-icons', ContextMenuIconsDemo, 'Page', ['Copy', 'Cut', 'Paste', 'Delete']],
  ['context-menu-checkboxes', ContextMenuCheckboxesDemo, 'Page', ['Show Bookmarks Bar', 'Show Full URLs', 'Show Developer Tools']],
  ['context-menu-radio', ContextMenuRadioDemo, 'Page', ['Pedro Duarte', 'Colm Tuite', 'Light', 'Dark', 'System']],
  ['context-menu-destructive', ContextMenuDestructiveDemo, 'Page', ['Edit', 'Share', 'Delete']],
  ['context-menu-sides', ContextMenuSidesDemo, 'Page (left)', ['Back', 'Forward', 'Reload']],
  [
    'context-menu-rtl',
    ContextMenuRtlDemo,
    'الصفحة',
    ['التنقل', 'المزيد من الأدوات', 'إظهار الإشارات المرجعية', 'إظهار عناوين URL الكاملة', 'Pedro Duarte', 'Colm Tuite'],
  ],
  [
    'context-menu-highlight',
    ContextMenuHighlightDemo,
    'Document',
    ['Rename', 'Duplicate', 'Move to', 'Archive', 'Outline', 'Comments', 'Delete'],
  ],
];

const menuRows = (menu: HTMLElement): HTMLElement[] =>
  (['menuitem', 'menuitemcheckbox', 'menuitemradio'] as const).flatMap((role) => within(menu).queryAllByRole(role));

const open = async (area: string) => {
  const user = userEvent.setup();
  await user.pointer({ keys: '[MouseRight]', target: screen.getByLabelText(area) });
  await settle();
  return { user, menu: screen.getByRole('menu') };
};

describe('context menu variant demos', () => {
  it.each(DEMOS)('%s opens its menu at a right click on its area, and Escape closes it', async (_key, demo, area, rows) => {
    await render(demo);
    const { user, menu } = await open(area);
    expect(menuRows(menu)).toHaveLength(rows.length);
    for (const row of rows) expect(within(menu).getAllByText(row, { exact: false }).length).toBeGreaterThan(0);
    await user.keyboard('{Escape}');
    expect(screen.queryByRole('menu')).toBeNull();
  });

  it.each(DEMOS)('%s closes on a press outside it', async (_key, demo, area) => {
    await render(demo);
    const { user } = await open(area);
    await user.click(document.body);
    await settle();
    expect(screen.queryByRole('menu')).toBeNull();
  });

  it.each(DEMOS)('%s opens at Shift+F10 on its focused area', async (_key, demo, area) => {
    await render(demo);
    const target = screen.getByLabelText(area);
    target.focus();
    // A browser answers Shift+F10 with a `contextmenu` event on the focused element; jsdom does not.
    target.dispatchEvent(new MouseEvent('contextmenu', { bubbles: true, cancelable: true, button: 0 }));
    await settle();
    expect(screen.getByRole('menu')).toBeTruthy();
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

  it('puts the highlight behind the row with the focus, in the menu and in its submenu', async () => {
    const { container } = await render(ContextMenuHighlightDemo);
    const { user } = await open('Document');
    const targets = () => [...container.querySelectorAll('[data-highlight-target]')].map((row) => row.textContent!.trim());
    await user.keyboard('{ArrowDown}{ArrowDown}{ArrowDown}');
    expect(targets()).toEqual(['Move to']);
    await user.keyboard('{ArrowRight}');
    await settle();
    expect(targets()).toEqual(['Move to', 'Drafts']);
    expect(container.querySelectorAll('[t0ContextMenuHighlight]')).toHaveLength(2);
  });

  it('greys out the disabled Forward item of the basic menu', async () => {
    await render(ContextMenuBasicDemo);
    const { menu } = await open('Page');
    expect(within(menu).getByRole('menuitem', { name: 'Forward' }).getAttribute('aria-disabled')).toBe('true');
  });

  it('opens the submenu and marks its Delete item destructive', async () => {
    await render(ContextMenuSubmenuDemo);
    const { user } = await open('Page');
    await user.hover(screen.getByRole('menuitem', { name: 'More Tools' }));
    const remove = await screen.findByRole('menuitem', { name: 'Delete' });
    expect(remove.getAttribute('data-variant')).toBe('destructive');
    expect(screen.getAllByRole('menu')).toHaveLength(2);
  });

  it('writes each shortcut for the platform and names it to assistive technology', async () => {
    await render(ContextMenuShortcutsDemo);
    const { menu } = await open('Page');
    const saveAs = within(menu).getByRole('menuitem', { name: /Save As/ });
    expect(saveAs.getAttribute('aria-keyshortcuts')).toBe('Control+Shift+S');
    expect(saveAs.querySelector('[data-slot="menu-shortcut"]')!.textContent).not.toBe('');
  });

  it('names the File and Edit groups and marks Delete destructive', async () => {
    await render(ContextMenuGroupsDemo);
    const { menu } = await open('Page');
    expect(within(menu).getByRole('group', { name: 'File' })).toBeTruthy();
    expect(within(menu).getByRole('group', { name: 'Edit' })).toBeTruthy();
    expect(within(menu).getByRole('menuitem', { name: /Delete/ }).getAttribute('aria-keyshortcuts')).toBe('Backspace');
  });

  it.each<readonly [Type<unknown>]>([[ContextMenuIconsDemo], [ContextMenuDestructiveDemo]])(
    'marks only the Delete item destructive (%#)',
    async (demo) => {
      await render(demo);
      const { menu } = await open('Page');
      const rows = within(menu).getAllByRole('menuitem');
      expect(rows.filter((row) => row.getAttribute('data-variant') === 'destructive').map((row) => row.textContent?.trim())).toEqual([
        'Delete',
      ]);
    },
  );

  it('toggles checkbox items and stays open', async () => {
    await render(ContextMenuCheckboxesDemo);
    const { user, menu } = await open('Page');
    const rows = within(menu).getAllByRole('menuitemcheckbox');
    expect(rows.map((row) => row.getAttribute('aria-checked'))).toEqual(['true', 'false', 'true']);
    await user.click(rows[1]);
    await user.click(rows[0]);
    expect(rows.map((row) => row.getAttribute('aria-checked'))).toEqual(['false', 'true', 'true']);
    expect(screen.getByRole('menu')).toBeTruthy();
  });

  it('chooses one radio item at a time in each group', async () => {
    await render(ContextMenuRadioDemo);
    const { user, menu } = await open('Page');
    const radio = (name: string) => within(menu).getByRole('menuitemradio', { name });
    expect(['Pedro Duarte', 'Light'].map((name) => radio(name).getAttribute('aria-checked'))).toEqual(['true', 'true']);
    await user.click(radio('Dark'));
    expect(radio('Dark').getAttribute('aria-checked')).toBe('true');
    expect(radio('Light').getAttribute('aria-checked')).toBe('false');
    expect(radio('Pedro Duarte').getAttribute('aria-checked')).toBe('true');
  });

  it('opens a menu from each of the four areas of the sides demo', async () => {
    await render(ContextMenuSidesDemo);
    for (const side of ['top', 'right', 'bottom', 'left']) {
      const { user, menu } = await open(`Page (${side})`);
      expect(within(menu).getByRole('menuitem', { name: 'Reload' })).toBeTruthy();
      await user.keyboard('{Escape}');
      expect(screen.queryByRole('menu')).toBeNull();
    }
  });

  it('draws the RTL demo right to left in Arabic', async () => {
    const { container } = await render(ContextMenuRtlDemo);
    expect(container.querySelector('[dir]')!.getAttribute('dir')).toBe('rtl');
    const { menu } = await open('الصفحة');
    expect(menu.getAttribute('dir')).toBe('rtl');
    expect(menu.getAttribute('data-lang')).toBe('ar');
  });

  it('draws the RTL demo in the language of the frame around it, and follows a new choice', async () => {
    const preview = new PreviewLanguage();
    preview.language.set('he');
    const { fixture } = await render(ContextMenuRtlDemo, { providers: [{ provide: PreviewLanguage, useValue: preview }] });
    const area = screen.getByLabelText('עמוד');
    expect(area.getAttribute('dir')).toBe('rtl');

    preview.language.set('en');
    fixture.detectChanges();
    expect(area.getAttribute('dir')).toBe('ltr');
    expect(area.getAttribute('aria-label')).toBe('Page');
  });
});
