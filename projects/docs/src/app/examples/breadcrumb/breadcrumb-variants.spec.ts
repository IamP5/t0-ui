// The variant demos of the breadcrumb page, as a reader sees and uses them: each path with its links and
// current page, the custom separators, the collapsed step, the dropdown step that opens its menu, the
// RTL demo in the frame's language, and each demo clean through ui-sdk's bridge (K5).
import '../../../testing/jsdom';
import { type Type } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { render, screen, within } from '@testing-library/angular';
import userEvent from '@testing-library/user-event';
import { settle } from '@ui-sdk/core/testing';
import { checkAgentReady, probeBridge } from '../../../../../registry/testing/agent';
import { PreviewLanguage } from '../../docs/preview/language';
import { BreadcrumbBasicDemo } from './basic-demo';
import { BreadcrumbDropdownDemo } from './dropdown-demo';
import { BreadcrumbEllipsisDemo } from './ellipsis-demo';
import { BreadcrumbLinkDemo } from './link-demo';
import { BreadcrumbPathDemo } from './path-demo';
import { BreadcrumbRtlDemo } from './rtl-demo';
import { BreadcrumbSeparatorDemo } from './separator-demo';

// jsdom has no top layer, so an open popover counts as hidden unless a rule shows it.
document.head.append(Object.assign(document.createElement('style'), { textContent: '[popover] { display: block !important }' }));

// Each demo, the text of every step in order, and the href of each link step.
const DEMOS: readonly (readonly [key: string, demo: Type<unknown>, steps: readonly string[], links: readonly (readonly [string, string])[]])[] = [
  ['breadcrumb-basic', BreadcrumbBasicDemo, ['Home', 'Components', 'Breadcrumb'], [['Home', '#'], ['Components', '#']]],
  ['breadcrumb-separator', BreadcrumbSeparatorDemo, ['Home', 'Components', 'Breadcrumb'], [['Home', '/'], ['Components', '/components']]],
  ['breadcrumb-dropdown', BreadcrumbDropdownDemo, ['Home', 'Components', 'Breadcrumb'], [['Home', '/']]],
  ['breadcrumb-ellipsis', BreadcrumbEllipsisDemo, ['Home', 'More', 'Components', 'Breadcrumb'], [['Home', '/'], ['Components', '/docs/components']]],
  ['breadcrumb-link', BreadcrumbLinkDemo, ['Home', 'Components', 'Breadcrumb'], [['Home', '#link-component'], ['Components', '#link-component']]],
  ['breadcrumb-rtl', BreadcrumbRtlDemo, ['الرئيسية', 'المكونات', 'مسار التنقل'], [['الرئيسية', '/']]],
];

const steps = (container: Element): string[] =>
  [...container.querySelectorAll('[data-slot="breadcrumb-item"]')].map((item) => item.textContent!.replace(/\s+/g, ' ').trim());

const separators = (container: Element): Element[] => [...container.querySelectorAll('[data-slot="breadcrumb-separator"]')];

const openMenu = async (name: string) => {
  const user = userEvent.setup();
  const trigger = screen.getByRole('button', { name });
  await user.click(trigger);
  await settle();
  return { user, trigger, menu: screen.getByRole('menu') };
};

describe('breadcrumb variant demos', () => {
  // jsdom draws no frame of a slide. verification/motion/breadcrumb.test.ts holds the motion.
  it('opens a folder, goes back to one, and moves focus to the text that names it', async () => {
    const user = userEvent.setup();
    const { container } = await render(BreadcrumbPathDemo);
    const current = () => screen.getByRole('link', { current: 'page' }).textContent!.trim();
    expect(steps(container)).toEqual(['Home', 'Projects']);

    await user.click(screen.getByRole('button', { name: 'Website' }));
    expect(steps(container)).toEqual(['Home', 'Projects', 'Website']);
    expect(separators(container)).toHaveLength(2);
    expect(current()).toBe('Website');
    expect(document.activeElement!.textContent).toBe('2 folders in Website');

    await user.click(screen.getByRole('link', { name: 'Home' }));
    await vi.waitFor(() => expect(steps(container)).toEqual(['Home']));
    expect(separators(container)).toHaveLength(0);
    expect(current()).toBe('Home');
    expect(document.activeElement!.textContent).toBe('2 folders in Home');
  });

  it.each(DEMOS)('%s draws its steps, links and current page', async (_key, demo, texts, links) => {
    const { container } = await render(demo);
    const nav = screen.getByRole('navigation', { name: 'breadcrumb' });
    expect(steps(container)).toEqual(texts);
    expect(separators(container)).toHaveLength(texts.length - 1);
    expect(within(nav).getAllByRole('link').filter((link) => link.getAttribute('aria-disabled') !== 'true').map((link) => [link.textContent!.trim(), link.getAttribute('href')])).toEqual(links);
    const page = container.querySelector('[data-slot="breadcrumb-page"]')!;
    expect(page.textContent!.trim()).toBe(texts.at(-1));
    expect(page.getAttribute('aria-current')).toBe('page');
  });

  // One bridge for the file: it has no `destroy` and remembers what earlier tests removed.
  const bridge = probeBridge();

  it.each([...DEMOS.map(([key, demo]) => [key, demo] as const), ['breadcrumb-path', BreadcrumbPathDemo] as const])('%s is agent-ready', async (key, demo) => {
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

  it.each<readonly [Type<unknown>]>([[BreadcrumbSeparatorDemo], [BreadcrumbDropdownDemo]])('replaces each chevron with a dot (%#)', async (demo) => {
    const { container } = await render(demo);
    for (const separator of separators(container)) {
      expect(separator.querySelector('svg')!.getAttribute('class')).toContain('lucide-dot');
      expect(separator.getAttribute('aria-hidden')).toBe('true');
    }
  });

  it('draws a chevron in an empty separator', async () => {
    const { container } = await render(BreadcrumbBasicDemo);
    expect(separators(container)[0].querySelector('svg')!.getAttribute('class')).toContain('lucide-chevron-right');
  });

  it('collapses the middle steps into an ellipsis hidden from assistive technology', async () => {
    const { container } = await render(BreadcrumbEllipsisDemo);
    const ellipsis = container.querySelector('[data-slot="breadcrumb-ellipsis"]')!;
    expect(ellipsis.getAttribute('aria-hidden')).toBe('true');
    expect(ellipsis.querySelector('svg')).toBeTruthy();
  });

  it.each<readonly [Type<unknown>, string, readonly string[]]>([
    [BreadcrumbDropdownDemo, 'Components', ['Documentation', 'Themes', 'GitHub']],
    [BreadcrumbRtlDemo, 'المكونات', ['التوثيق', 'السمات', 'جيت هاب']],
  ])('opens the menu of the dropdown step, and Escape closes it (%#)', async (demo, name, rows) => {
    await render(demo);
    const { user, trigger, menu } = await openMenu(name);
    expect(trigger.getAttribute('aria-expanded')).toBe('true');
    expect(within(menu).getAllByRole('menuitem').map((row) => row.textContent!.trim())).toEqual(rows);
    await user.keyboard('{Escape}');
    expect(screen.queryByRole('menu')).toBeNull();
    expect(trigger.getAttribute('aria-expanded')).toBe('false');
  });

  it('draws the dropdown trigger as plain text, with no button classes', async () => {
    await render(BreadcrumbDropdownDemo);
    const trigger = screen.getByRole('button', { name: 'Components' });
    expect(trigger.className).toBe('flex items-center gap-1');
  });

  it('draws the RTL demo right to left in Arabic, its menu lined up with the start of the trigger', async () => {
    await render(BreadcrumbRtlDemo);
    expect(screen.getByRole('navigation').getAttribute('dir')).toBe('rtl');
    const { menu } = await openMenu('المكونات');
    expect(menu.getAttribute('data-align')).toBe('start');
  });

  it('draws the RTL demo in the language of the frame around it, and follows a new choice', async () => {
    const preview = new PreviewLanguage();
    preview.language.set('he');
    const { container, fixture } = await render(BreadcrumbRtlDemo, { providers: [{ provide: PreviewLanguage, useValue: preview }] });
    const nav = screen.getByRole('navigation');
    expect(nav.getAttribute('dir')).toBe('rtl');
    expect(steps(container)).toEqual(['בית', 'רכיבים', 'פירורי לחם']);

    preview.language.set('en');
    fixture.detectChanges();
    expect(nav.getAttribute('dir')).toBe('ltr');
    expect(steps(container)).toEqual(['Home', 'Components', 'Breadcrumb']);
  });
});
