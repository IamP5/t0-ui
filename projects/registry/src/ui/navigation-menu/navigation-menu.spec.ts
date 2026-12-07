import { signal } from '@angular/core';
import { By } from '@angular/platform-browser';
import { render, screen, waitFor } from '@testing-library/angular';
import userEvent from '@testing-library/user-event';
import { createAgent } from '@ui-sdk/angular/agent';
import { NavigationMenuViewport as NavigationMenuViewportPrimitive } from '@ui-sdk/angular/navigation-menu';
import type { NavigationMenuValueChange } from '@ui-sdk/angular/navigation-menu';
import { settle } from '@ui-sdk/core/testing';
import { PopupLazy } from '@/lib/popup';
import {
  NavigationMenu,
  NavigationMenuContent,
  NavigationMenuIndicator,
  NavigationMenuItem,
  NavigationMenuLink,
  NavigationMenuList,
  NavigationMenuTrigger,
  navigationMenuTriggerStyle,
} from './navigation-menu';

const imports = [
  NavigationMenu,
  NavigationMenuContent,
  NavigationMenuIndicator,
  NavigationMenuItem,
  NavigationMenuLink,
  NavigationMenuList,
  NavigationMenuTrigger,
  PopupLazy,
];

const site = ({ root = '', trigger = '', link = '', docs = '', lazy = false } = {}) => `
  <nav t0NavigationMenu aria-label="Main" ${root}>
    <ul t0NavigationMenuList>
      <li t0NavigationMenuItem value="guides">
        <button t0NavigationMenuTrigger ${trigger}>Guides</button>
        <div t0NavigationMenuContent>
          <ng-container ${lazy ? '*t0PopupLazy' : ''}>
            <a t0NavigationMenuLink href="#intro" ${link}>Introduction</a>
            <a t0NavigationMenuLink href="#install">Installation</a>
          </ng-container>
        </div>
      </li>
      <li t0NavigationMenuItem value="parts">
        <button t0NavigationMenuTrigger>Parts</button>
        <div t0NavigationMenuContent>
          <a t0NavigationMenuLink href="#tabs">Tabs</a>
        </div>
      </li>
      <li t0NavigationMenuItem><a t0NavigationMenuLink href="#docs" ${docs}>Docs</a></li>
    </ul>
  </nav>`;

const trigger = (name: string) => screen.getByRole('button', { name });
const viewport = () => document.querySelector<HTMLElement>('[data-slot="navigation-menu-viewport"]')!;
const panels = () => [...document.querySelectorAll<HTMLElement>('[data-slot="navigation-menu-content"]')];
// jsdom puts every box at the origin, so the pointer is on a part there and away from all at a far point.
const on = (target: Element) => ({ target, coords: { clientX: 0, clientY: 0 } });
const away = { target: document.body, coords: { clientX: 500, clientY: 500 } };

// `more` and `closed` summarize components the snapshot left out; they are not controls.
const summaries = ['more', 'closed'];
const agent = createAgent();

describe('NavigationMenu', () => {
  it('renders a named navigation with closed triggers, hidden panels that hold their links, and one hidden viewport', async () => {
    await render(site(), { imports });
    expect(screen.getByRole('navigation', { name: 'Main' })).toHaveAttribute('data-slot', 'navigation-menu');
    expect(trigger('Guides')).toHaveAttribute('aria-expanded', 'false');
    expect(trigger('Parts')).toHaveAttribute('aria-expanded', 'false');
    expect(screen.getByRole('link', { name: 'Docs' })).toHaveAttribute('href', '#docs');
    expect(document.querySelectorAll('[data-slot="navigation-menu-viewport"]')).toHaveLength(1);
    expect(viewport()).not.toBeVisible();
    for (const panel of panels()) expect(panel).not.toBeVisible();
    expect(panels()[0]).toHaveTextContent('Introduction');
  });

  it('opens a panel in the viewport on a press, renders its lazy content, and closes it on a second press', async () => {
    const user = userEvent.setup();
    await render(site({ lazy: true }), { imports });
    expect(panels()[0]).toBeEmptyDOMElement();
    await user.click(trigger('Guides'));
    await waitFor(() => expect(viewport()).toBeVisible());
    expect(trigger('Guides')).toHaveAttribute('aria-expanded', 'true');
    const panel = document.getElementById(trigger('Guides').getAttribute('aria-controls')!)!;
    expect(viewport()).toContainElement(panel);
    expect(screen.getByRole('link', { name: 'Introduction' })).toBeVisible();
    expect(trigger('Guides')).toHaveFocus();

    await user.click(trigger('Guides'));
    await waitFor(() => expect(viewport()).not.toBeVisible());
    expect(trigger('Guides')).toHaveAttribute('aria-expanded', 'false');
    expect(panel).toHaveTextContent('Introduction');
  });

  it('opens under a resting pointer without moving focus, and closes when the pointer leaves', async () => {
    const user = userEvent.setup();
    await render(site(), { imports });
    await user.pointer(on(trigger('Guides')));
    await waitFor(() => expect(trigger('Guides')).toHaveAttribute('aria-expanded', 'true'));
    expect(document.body).toHaveFocus();

    await user.pointer(away);
    await waitFor(() => expect(trigger('Guides')).toHaveAttribute('aria-expanded', 'false'));
  });

  // ui-sdk's docs: "Clicking a trigger the pointer just opened keeps it open." In 0.1.0-beta.24 the
  // press closes it, in jsdom and in Chromium.
  it.fails('keeps a panel open when the pointer opens it and then presses its trigger', async () => {
    const user = userEvent.setup();
    await render(site(), { imports });
    await user.pointer(on(trigger('Guides')));
    await waitFor(() => expect(trigger('Guides')).toHaveAttribute('aria-expanded', 'true'));
    await user.pointer({ keys: '[MouseLeft]', ...on(trigger('Guides')) });
    await settle();
    expect(trigger('Guides')).toHaveAttribute('aria-expanded', 'true');
  });

  it('does not open under the pointer when `openOnHover` is false, and still opens on a press', async () => {
    const user = userEvent.setup();
    await render(site({ root: '[openOnHover]="false"' }), { imports });
    await user.pointer(on(trigger('Guides')));
    await new Promise((resolve) => setTimeout(resolve, 150));
    expect(trigger('Guides')).toHaveAttribute('aria-expanded', 'false');
    await user.pointer({ keys: '[MouseLeft]', ...on(trigger('Guides')) });
    await waitFor(() => expect(trigger('Guides')).toHaveAttribute('aria-expanded', 'true'));
  });

  it('opens from the keyboard into the first link, and Escape closes it with focus back on the trigger', async () => {
    const user = userEvent.setup();
    await render(site(), { imports });
    await user.tab();
    expect(trigger('Guides')).toHaveFocus();
    await user.keyboard('{ArrowDown}');
    await waitFor(() => expect(screen.getByRole('link', { name: 'Introduction' })).toHaveFocus());
    expect(trigger('Guides')).toHaveAttribute('aria-expanded', 'true');

    await user.keyboard('{Escape}');
    await waitFor(() => expect(trigger('Guides')).toHaveAttribute('aria-expanded', 'false'));
    expect(trigger('Guides')).toHaveFocus();
  });

  it('never opens a disabled trigger', async () => {
    const user = userEvent.setup();
    await render(site({ trigger: 'disabled' }), { imports });
    expect(trigger('Guides')).toBeDisabled();
    await user.pointer([on(trigger('Guides')), { keys: '[MouseLeft]', ...on(trigger('Guides')) }]);
    await settle();
    expect(trigger('Guides')).toHaveAttribute('aria-expanded', 'false');
    expect(viewport()).not.toBeVisible();
  });

  it('closes when a link is pressed, and stays open for a link with `closeOnSelect` false', async () => {
    const user = userEvent.setup();
    await render(site({ link: '[closeOnSelect]="false"' }), { imports });
    await user.click(trigger('Guides'));
    await user.click(await screen.findByRole('link', { name: 'Introduction' }));
    await settle();
    expect(trigger('Guides')).toHaveAttribute('aria-expanded', 'true');

    await user.click(screen.getByRole('link', { name: 'Installation' }));
    await waitFor(() => expect(trigger('Guides')).toHaveAttribute('aria-expanded', 'false'));
  });

  it('reports each change with its reason, and a canceled change leaves the menu closed', async () => {
    const user = userEvent.setup();
    const changes: string[] = [];
    let refuse = true;
    const before = (change: NavigationMenuValueChange) => {
      changes.push(`${change.value} ${change.reason}`);
      if (refuse) change.cancel();
    };
    const changed = vi.fn();
    const completed = vi.fn();
    await render(
      site({ root: '[openOnHover]="false" (beforeValueChange)="before($event)" (valueChange)="changed($event)" (openChangeComplete)="completed($event)"' }),
      { imports, componentProperties: { before, changed, completed } },
    );
    await user.click(trigger('Guides'));
    await settle();
    expect(changes).toEqual(['guides trigger-press']);
    expect(changed).not.toHaveBeenCalled();
    expect(trigger('Guides')).toHaveAttribute('aria-expanded', 'false');

    refuse = false;
    await user.click(trigger('Guides'));
    await waitFor(() => expect(trigger('Guides')).toHaveAttribute('aria-expanded', 'true'));
    expect(changed).toHaveBeenLastCalledWith('guides');
    await waitFor(() => expect(completed).toHaveBeenLastCalledWith(true));
    await user.keyboard('{Escape}');
    await waitFor(() => expect(trigger('Guides')).toHaveAttribute('aria-expanded', 'false'));
    expect(changes.at(-1)).toBe('null escape-key');
    expect(changed).toHaveBeenLastCalledWith(null);
  });

  it('follows a bound `value`', async () => {
    const view = await render(site({ root: '[value]="value"' }), { imports, componentProperties: { value: 'parts' as string | null } });
    await waitFor(() => expect(trigger('Parts')).toHaveAttribute('aria-expanded', 'true'));
    expect(screen.getByRole('link', { name: 'Tabs' })).toBeVisible();
    await view.rerender({ componentProperties: { value: null } });
    await waitFor(() => expect(trigger('Parts')).toHaveAttribute('aria-expanded', 'false'));
  });

  it('starts open with `defaultValue`', async () => {
    await render(site({ root: 'defaultValue="guides"' }), { imports });
    await waitFor(() => expect(trigger('Guides')).toHaveAttribute('aria-expanded', 'true'));
  });

  it('passes `align` to the viewport it renders', async () => {
    await render(site({ root: 'defaultValue="guides" align="end"' }), { imports });
    await settle();
    expect(viewport()).toHaveAttribute('data-align', 'end');
    expect(viewport()).toHaveAttribute('data-side', 'bottom');
    expect(viewport()).toHaveClass('bg-popover', 'text-popover-foreground', 'w-(--viewport-width)');
  });

  // jsdom has no layout, so the gap draws nothing there. The test reads the input of the ui-sdk
  // viewport the root renders.
  it('passes `sideOffset` to the viewport it renders, and leaves the ui-sdk gap when it is unset', async () => {
    const gap = signal<number | undefined>(undefined);
    const { fixture } = await render(site({ root: 'defaultValue="guides" [sideOffset]="gap()"' }), {
      imports,
      componentProperties: { gap },
    });
    const part = fixture.debugElement.query(By.directive(NavigationMenuViewportPrimitive)).injector.get(NavigationMenuViewportPrimitive);
    expect(part.sideOffset()).toBeUndefined();
    gap.set(8);
    await fixture.whenStable();
    expect(part.sideOffset()).toBe(8);
  });

  it('keeps the ui-sdk placement when `align` is unset', async () => {
    await render(site({ root: 'defaultValue="guides"' }), { imports });
    await settle();
    expect(viewport()).toHaveAttribute('data-align', 'start');
  });

  it('draws a chevron that assistive tech skips, marks the current page, and lends a link the trigger look', async () => {
    await render(site({ docs: `current class="${navigationMenuTriggerStyle()}"` }), { imports });
    const chevron = trigger('Guides').querySelector('svg')!;
    expect(chevron).toHaveAttribute('aria-hidden', 'true');
    expect(chevron).toHaveClass('group-data-open/navigation-menu-trigger:rotate-180');
    const docs = screen.getByRole('link', { name: 'Docs' });
    expect(docs).toHaveAttribute('aria-current', 'page');
    expect(docs).toHaveClass('inline-flex', 'h-9', 'font-medium');
    expect(docs).not.toHaveClass('flex');
  });

  it('shows the indicator under the current page and under an open trigger', async () => {
    const user = userEvent.setup();
    await render(
      `<nav t0NavigationMenu aria-label="Main">
        <ul t0NavigationMenuList>
          <li t0NavigationMenuItem>
            <button t0NavigationMenuTrigger>Guides</button>
            <div t0NavigationMenuContent><a t0NavigationMenuLink href="#intro">Introduction</a></div>
          </li>
        </ul>
        <div t0NavigationMenuIndicator></div>
      </nav>`,
      { imports },
    );
    const indicator = document.querySelector('[data-slot="navigation-menu-indicator"]')!;
    expect(indicator).toHaveAttribute('aria-hidden', 'true');
    expect(indicator).not.toHaveAttribute('data-visible');
    await user.click(trigger('Guides'));
    await waitFor(() => expect(indicator).toHaveAttribute('data-visible'));
    expect(indicator).toHaveAttribute('data-open');
  });

  it('lets an agent find the menu by its name, open a panel, switch to another and close it', async () => {
    const sources: string[] = [];
    await render(site({ root: '(beforeValueChange)="sources.push($event.source)"' }), {
      imports,
      componentProperties: { sources },
    });
    await settle();
    const entries = agent.snapshot().filter((entry) => !entry.offPage && !summaries.includes(entry.component));
    for (const entry of entries) {
      expect(entry.label, `${entry.component} ${entry.ref} has no name`).toBeTruthy();
    }
    expect(entries.map((entry) => `${entry.component} ${entry.label}`)).toEqual(['navigation-menu Main']);
    expect(entries[0]!.actions).toEqual(['setValue', 'close']);
    expect(entries[0]!.items).toEqual([
      { value: 'guides', label: 'Guides' },
      { value: 'parts', label: 'Parts' },
    ]);

    const opened = await agent.act({ steps: [{ ref: 'Main', action: 'setValue', args: [entries[0]!.items![1]!.value] }] });
    expect(opened.ok, opened.error?.message).toBe(true);
    await waitFor(() => expect(trigger('Parts')).toHaveAttribute('aria-expanded', 'true'));
    expect(screen.getByRole('link', { name: 'Tabs' })).toBeVisible();
    expect(sources).toEqual(['agent']);

    const switched = await agent.act({ steps: [{ ref: 'Main', action: 'setValue', args: [entries[0]!.items![0]!.value] }] });
    expect(switched.ok, switched.error?.message).toBe(true);
    await waitFor(() => expect(trigger('Guides')).toHaveAttribute('aria-expanded', 'true'));
    expect(sources).toEqual(['agent', 'agent']);

    const closed = await agent.act({ steps: [{ ref: 'Main', action: 'close' }] });
    expect(closed.ok, closed.error?.message).toBe(true);
    await waitFor(() => expect(viewport()).not.toBeVisible());
  });
});
