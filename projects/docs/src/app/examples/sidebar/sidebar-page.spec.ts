// The two sidebars of the sidebar page, as a reader uses them: the trigger, the rail and Control+B
// collapse and expand each, the Platform groups open and close, every menu opens from its trigger,
// the right-to-left demo sits on the side its direction names, and each is clean through ui-sdk's
// bridge (K5).
import '../../../testing/jsdom';
import { type Type } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { render, screen, within } from '@testing-library/angular';
import userEvent from '@testing-library/user-event';
import { settle } from '@ui-sdk/core/testing';
import { checkAgentReady, probeBridge } from '../../../../../registry/testing/agent';
import { PreviewLanguage } from '../../docs/preview/language';
import { SidebarDemo } from '../sidebar-demo';
import { SidebarRtlDemo } from './rtl-demo';

interface Words {
  readonly sidebar: string;
  readonly groups: readonly string[];
  readonly openGroup: string;
  readonly closedGroup: string;
  readonly closedItem: string;
  readonly menus: readonly (readonly [trigger: string, row: string])[];
}

const DEMOS: readonly (readonly [key: string, demo: Type<unknown>, words: Words])[] = [
  [
    'sidebar',
    SidebarDemo,
    {
      sidebar: 'Main navigation',
      groups: ['Playground', 'Models', 'Documentation', 'Settings'],
      openGroup: 'Playground',
      closedGroup: 'Models',
      closedItem: 'Genesis',
      menus: [
        ['Acme Inc', 'Add team'],
        ['Design options', 'View Project'],
        ['shadcn', 'Log out'],
      ],
    },
  ],
  [
    'sidebar-rtl',
    SidebarRtlDemo,
    {
      sidebar: 'التنقل الرئيسي',
      groups: ['ملعب', 'النماذج', 'التوثيق', 'الإعدادات'],
      openGroup: 'ملعب',
      closedGroup: 'النماذج',
      closedItem: 'جينيسيس',
      menus: [
        ['خيارات التصميم', 'عرض المشروع'],
        ['shadcn', 'تسجيل الخروج'],
      ],
    },
  ],
];

const sidebar = () => document.querySelector<HTMLElement>('[t0Sidebar]')!;
const trigger = () => document.querySelector<HTMLElement>('[data-sidebar="trigger"]')!;
const state = () => sidebar().getAttribute('data-state');

describe('sidebar page demos', () => {
  it.each(DEMOS)('%s names its sidebar and lists its Platform groups', async (_key, demo, words) => {
    await render(demo);
    expect(sidebar().getAttribute('aria-label')).toBe(words.sidebar);
    for (const group of words.groups) expect(screen.getByRole('button', { name: group })).toBeTruthy();
  });

  it.each(DEMOS)('%s collapses and expands by its trigger, its rail and Control+B', async (_key, demo) => {
    const { fixture } = await render(demo);
    const user = userEvent.setup();
    expect(state()).toBe('expanded');

    await user.click(trigger());
    expect(state()).toBe('collapsed');
    expect(sidebar().getAttribute('data-collapsible')).toBe('icon');
    await user.click(trigger());
    expect(state()).toBe('expanded');

    await user.click(document.querySelector<HTMLElement>('[data-sidebar="rail"]')!);
    expect(state()).toBe('collapsed');
    await user.click(document.querySelector<HTMLElement>('[data-sidebar="rail"]')!);
    expect(state()).toBe('expanded');

    await user.keyboard('{Control>}b{/Control}');
    fixture.detectChanges();
    expect(state()).toBe('collapsed');
    await user.keyboard('{Control>}b{/Control}');
    fixture.detectChanges();
    expect(state()).toBe('expanded');
  });

  it.each(DEMOS)('%s opens and closes its Platform groups', async (_key, demo, words) => {
    await render(demo);
    const user = userEvent.setup();
    const open = screen.getByRole('button', { name: words.openGroup });
    const closed = screen.getByRole('button', { name: words.closedGroup });
    expect(open.getAttribute('aria-expanded')).toBe('true');
    expect(closed.getAttribute('aria-expanded')).toBe('false');
    expect(screen.queryByRole('link', { name: words.closedItem })).toBeNull();

    await user.click(closed);
    await settle();
    expect(closed.getAttribute('aria-expanded')).toBe('true');
    expect(screen.getByRole('link', { name: words.closedItem })).toBeTruthy();
    await user.click(open);
    expect(open.getAttribute('aria-expanded')).toBe('false');
  });

  it.each(DEMOS)('%s opens each menu from its trigger, and Escape closes it', async (_key, demo, words) => {
    await render(demo);
    const user = userEvent.setup();
    for (const [name, row] of words.menus) {
      const opener = screen.getByRole('button', { name: new RegExp(name) });
      await user.click(opener);
      await settle();
      expect(opener.getAttribute('aria-expanded')).toBe('true');
      // These menus open as manual popovers, and jsdom's stub of showPopover leaves them `display: none`.
      const menu = document.querySelector<HTMLElement>(`[role="menu"][aria-labelledby="${opener.id}"]`)!;
      expect(menu.hasAttribute('data-open')).toBe(true);
      expect(within(menu).getByRole('menuitem', { name: new RegExp(row), hidden: true })).toBeTruthy();
      await user.keyboard('{Escape}');
      await settle();
      expect(opener.getAttribute('aria-expanded')).toBe('false');
    }
  });

  it('sits on the right in Arabic and Hebrew, and on the left in English', async () => {
    const language = new PreviewLanguage();
    const { fixture } = await render(SidebarRtlDemo, { providers: [{ provide: PreviewLanguage, useValue: language }] });
    const root = fixture.nativeElement.firstElementChild as HTMLElement;
    expect(root.getAttribute('dir')).toBe('rtl');
    expect(sidebar().getAttribute('data-side')).toBe('right');
    expect(sidebar().getAttribute('data-variant')).toBe('floating');

    language.language.set('he');
    fixture.detectChanges();
    expect(sidebar().getAttribute('data-side')).toBe('right');
    expect(sidebar().getAttribute('aria-label')).toBe('ניווט ראשי');

    language.language.set('en');
    fixture.detectChanges();
    expect(root.getAttribute('dir')).toBe('ltr');
    expect(sidebar().getAttribute('data-side')).toBe('left');
    expect(screen.getByRole('button', { name: 'Playground' })).toBeTruthy();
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
});
