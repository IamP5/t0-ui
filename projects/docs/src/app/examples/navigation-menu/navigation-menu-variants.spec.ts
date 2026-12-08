// The demos of the navigation menu page, as a reader uses them: Enter on a trigger opens its panel,
// the arrow keys move between the triggers, Escape closes the panel and leaves focus on its trigger,
// the pointer opens a panel, and each demo is clean through ui-sdk's bridge (K5).
import '../../../testing/jsdom';
import { type Type } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { render, waitFor, within } from '@testing-library/angular';
import userEvent from '@testing-library/user-event';
import { settle } from '@ui-sdk/core/testing';
import { checkAgentReady, probeBridge } from '../../../../../registry/testing/agent';
import { PreviewLanguage } from '../../docs/preview/language';
import { NavigationMenuDemo } from '../navigation-menu-demo';
import { NavigationMenuRtlDemo } from './rtl-demo';

// jsdom hides every `[popover]` element, as its UA sheet has no `:popover-open`. The registry's test setup
// adds this rule; the docs target does not load it, so this file adds it while it runs.
const shown = Object.assign(document.createElement('style'), { textContent: '[popover] { display: block !important }' });
beforeAll(() => document.head.append(shown));
afterAll(() => shown.remove());

// Each demo the page draws, its triggers in order, the first link of the first panel, and its top-level link.
const DEMOS: readonly (readonly [key: string, demo: Type<unknown>, triggers: readonly string[], first: string, link: string])[] = [
  ['navigation-menu', NavigationMenuDemo, ['Getting started', 'Components', 'With Icon'], 'Introduction', 'Docs'],
  ['navigation-menu-rtl', NavigationMenuRtlDemo, ['البدء', 'المكونات', 'مع أيقونة'], 'مقدمة', 'الوثائق'],
];

// The open panel: the content part whose trigger is expanded.
const openContent = (container: Element): HTMLElement | null =>
  container.ownerDocument.querySelector<HTMLElement>('[data-slot="navigation-menu-content"][data-open]');

describe('navigation menu demos', () => {
  it.each(DEMOS)('%s opens from the keyboard, moves between triggers and closes on Escape', async (_key, demo, triggers, first, link) => {
    const user = userEvent.setup();
    const { container } = await render(demo);
    const buttons = triggers.map((name) => within(container).getByRole('button', { name }));
    expect(within(container).getByRole('link', { name: link }).getAttribute('href')).toBeTruthy();

    await user.tab();
    expect(document.activeElement).toBe(buttons[0]);
    expect(buttons[0]!.getAttribute('aria-expanded')).toBe('false');
    await user.keyboard('{Enter}');
    await waitFor(() => expect(buttons[0]!.getAttribute('aria-expanded')).toBe('true'));
    const panel = openContent(container)!;
    expect(within(panel).getAllByRole('link')[0]!.textContent).toContain(first);
    expect(document.activeElement).toBe(buttons[0]);

    // In right-to-left text the next item is to the left, so the key that moves on follows the direction.
    const next = (container.querySelector('nav')!.getAttribute('dir') ?? 'ltr') === 'rtl' ? '{ArrowLeft}' : '{ArrowRight}';
    await user.keyboard(next);
    expect(document.activeElement).toBe(buttons[1]);
    await user.keyboard(next);
    expect(document.activeElement).toBe(buttons[2]);

    buttons[2]!.focus();
    await user.keyboard('{Enter}');
    await waitFor(() => expect(buttons[2]!.getAttribute('aria-expanded')).toBe('true'));
    await user.keyboard('{Escape}');
    await waitFor(() => expect(buttons[2]!.getAttribute('aria-expanded')).toBe('false'));
    expect(document.activeElement).toBe(buttons[2]);
    await settle();
  });

  it('opens a panel under the pointer and moves into its links with ArrowDown', async () => {
    const user = userEvent.setup();
    const { container } = await render(NavigationMenuDemo);
    const trigger = within(container).getByRole('button', { name: 'With Icon' });
    await user.hover(trigger);
    await waitFor(() => expect(trigger.getAttribute('aria-expanded')).toBe('true'));
    const panel = openContent(container)!;
    expect(within(panel).getAllByRole('link').map((a) => a.textContent!.trim())).toEqual(['Backlog', 'To Do', 'Done']);
    await user.unhover(trigger);
    await user.pointer({ target: document.body, coords: { clientX: 900, clientY: 900 } });
    await waitFor(() => expect(trigger.getAttribute('aria-expanded')).toBe('false'));

    trigger.focus();
    await user.keyboard('{ArrowDown}');
    await waitFor(() => expect(trigger.getAttribute('aria-expanded')).toBe('true'));
    await waitFor(() => expect(document.activeElement!.textContent!.trim()).toBe('Backlog'));
    await user.keyboard('{Escape}');
    await settle();
  });

  it('draws the RTL demo right to left in Arabic, its panels included, lined up with the start of the trigger', async () => {
    const user = userEvent.setup();
    const { container } = await render(NavigationMenuRtlDemo);
    const nav = container.querySelector('nav')!;
    expect(nav.getAttribute('dir')).toBe('rtl');
    expect(nav.getAttribute('aria-label')).toBe('الرئيسية');
    const trigger = within(container).getByRole('button', { name: 'المكونات' });
    trigger.focus();
    await user.keyboard('{Enter}');
    await waitFor(() => expect(trigger.getAttribute('aria-expanded')).toBe('true'));
    const panel = openContent(container)!;
    expect(panel.getAttribute('dir')).toBe('rtl');
    expect(panel.getAttribute('data-lang')).toBe('ar');
    expect(within(panel).getAllByRole('link')).toHaveLength(6);
    expect(container.ownerDocument.querySelector('[data-slot="navigation-menu-viewport"]')!.getAttribute('data-align')).toBe('start');
    await user.keyboard('{Escape}');
    await settle();
  });

  it('draws the RTL demo in the language of the frame around it, and follows a new choice', async () => {
    const preview = new PreviewLanguage();
    preview.language.set('he');
    const { container, fixture } = await render(NavigationMenuRtlDemo, { providers: [{ provide: PreviewLanguage, useValue: preview }] });
    const nav = container.querySelector('nav')!;
    expect(nav.getAttribute('dir')).toBe('rtl');
    expect(within(container).getByRole('link', { name: 'תיעוד' })).toBeTruthy();

    preview.language.set('en');
    fixture.detectChanges();
    expect(nav.getAttribute('dir')).toBe('ltr');
    expect(within(container).getByRole('button', { name: 'Getting started' })).toBeTruthy();
    expect(within(container).getByRole('link', { name: 'Docs' }).getAttribute('data-lang')).toBeNull();
  });

  // One bridge for the file: it has no `destroy` and remembers what earlier tests removed.
  const bridge = probeBridge();

  it.each(DEMOS.map(([key, demo]) => [key, demo] as const))('%s is agent-ready', async (key, demo) => {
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
