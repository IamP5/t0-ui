import '../testing/jsdom';
import { TestBed } from '@angular/core/testing';
import { Router, provideRouter, withComponentInputBinding } from '@angular/router';
import { fireEvent, render, screen, within } from '@testing-library/angular';
import { createAgent } from '@ui-sdk/angular/agent';
import { vi } from 'vitest';
import { App } from './app';
import { routes } from './app.routes';
import { colorScheme } from './shell/color-scheme';
import { tab } from './shell/lazy';
import { toast } from '@/components/ui/toast/toast';
import { scaled } from '../../../registry/testing/timeouts';

// Each navigation pays for a lazy import, which is slow when other suites run beside this one.
const TIMEOUT_MS = scaled(30_000);

const NAV: readonly (readonly [label: string, href: string])[] = [
  ['Home', '/'],
  ['Docs', '/docs/installation'],
  ['Components', '/docs/components'],
  ['Blocks', '/blocks'],
  ['Charts', '/charts/area'],
  ['Directory', '/docs/directory'],
  ['Typeset', '/typeset'],
  ['Create', '/create'],
];

// The path a visitor asks for, the path the router settles on, and a heading the page shows.
const ROUTES: readonly (readonly [path: string, settled: string, heading: string | RegExp])[] = [
  ['/', '/', 'The Foundation for your Design System'],
  ['/docs', '/docs', 'Introduction'],
  ['/docs/installation', '/docs/installation', 'Installation'],
  // Upstream has this page outside its sidebar, and so does meta.json, under "unlisted".
  ['/docs/directory', '/docs/directory', 'Directory'],
  // Unlisted too: the beta announcement is the only link to it.
  ['/docs/known-issues', '/docs/known-issues', 'Known Issues'],
  ['/docs/registry/getting-started', '/docs/registry/getting-started', 'Getting Started'],
  ['/docs/components', '/docs/components', 'Components'],
  ['/docs/components/button', '/docs/components/button', /button/i],
  ['/components', '/docs/components', 'Components'],
  ['/components/button', '/docs/components/button', /button/i],
  ['/blocks', '/blocks', 'Building Blocks for the Web'],
  ['/charts', '/charts/area', 'Beautiful Charts & Graphs'],
  ['/charts/bar', '/charts/bar', 'Beautiful Charts & Graphs'],
  ['/colors', '/colors', 'Tailwind Colors in Every Format'],
  ['/create', '/create', /theme/i],
  ['/themes', '/create', /theme/i],
  ['/typeset', '/typeset', /typeset/i],
  ['/motion', '/motion', /motion/i],
  ['/examples/dashboard', '/examples/dashboard', 'The Foundation for your Design System'],
  ['/sink', '/sink', 'Kitchen Sink'],
  ['/preview/no-such-block', '/preview/no-such-block', 'no-such-block'],
  ['/view/no-such-block', '/view/no-such-block', 'no-such-block'],
  ['/no-such-page', '/', 'The Foundation for your Design System'],
];

const agent = createAgent();

async function open(path = '/') {
  const view = await render(App, { providers: [provideRouter(routes, withComponentInputBinding())] });
  await view.navigate(path);
  return view;
}

const themeColor = () => document.querySelector('meta[name="theme-color"]')?.getAttribute('content');
const isDark = () => document.documentElement.classList.contains('dark');

describe('App shell', () => {
  afterEach(() => {
    colorScheme.set('light');
    TestBed.flushEffects();
  });

  it('links the eight sections from the main nav and marks the current one', async () => {
    await open('/blocks');
    const nav = screen.getByRole('navigation', { name: 'Main' });
    const links = within(nav).getAllByRole('link');
    expect(links.map((link) => [link.textContent?.trim(), link.getAttribute('href')])).toEqual(NAV);
    expect(within(nav).getByRole('link', { current: 'page' }).textContent?.trim()).toBe('Blocks');
  });

  it('offers search, the repository, the mode switch and a link to create in the header', async () => {
    await open();
    const header = screen.getByRole('banner');
    expect(within(header).getByRole('button', { name: /Search/ })).toBeTruthy();
    expect(within(header).getByRole('button', { name: 'Toggle Menu Menu' })).toBeTruthy();
    expect(within(header).getByRole('link', { name: 'GitHub' }).getAttribute('href')).toContain('github.com');
    expect(within(header).getByRole('link', { name: 'New' }).getAttribute('href')).toBe('/create');
  });

  it('says that the page did not load, with a button that reloads the tab, once a lazy file is still missing after the reload', async () => {
    const reload = vi.fn<() => void>();
    const real = tab.reload;
    tab.reload = reload;
    try {
      const view = await open();
      expect(screen.queryByRole('alert', { name: 'Loading failed' })).toBeNull();
      expect(document.querySelector<HTMLElement>('[role="alert"][aria-label="Loading failed"]')?.hidden).toBe(true);
      tab.failed.set(true);
      view.detectChanges();
      const alert = screen.getByRole('alert', { name: 'Loading failed' });
      expect(alert.textContent?.replace(/\s+/g, ' ').trim()).toBe('This page did not load. Reload');
      fireEvent.click(within(alert).getByRole('button', { name: 'Reload' }));
      expect(reload).toHaveBeenCalledTimes(1);
    } finally {
      tab.reload = real;
      tab.failed.set(false);
    }
  });

  it('mounts one toaster once idle, shows a toast a page raises in it, and keeps one across pages', { timeout: TIMEOUT_MS }, async () => {
    const regions = () => document.querySelectorAll<HTMLElement>('[data-slot="toast-region"]');
    // jsdom has requestIdleCallback, but its callbacks never run.
    vi.stubGlobal('requestIdleCallback', (run: () => void) => setTimeout(run));
    try {
      const view = await open('/docs/components/toast');
      await vi.waitFor(() => expect(regions()).toHaveLength(1), { timeout: TIMEOUT_MS });
      // Mounting announces nothing.
      for (const live of document.querySelectorAll('[aria-live]')) expect(live.textContent?.trim()).toBe('');

      fireEvent.click(await screen.findByRole('button', { name: 'Show Toast' }, { timeout: TIMEOUT_MS }));
      const region = await screen.findByRole('region', { name: 'Notifications' });
      expect(within(region).getByText('Event created')).toBeTruthy();
      expect(regions()).toHaveLength(1);

      // Toasts move up off the Reload button of the "Loading failed" bar.
      tab.failed.set(true);
      view.detectChanges();
      expect(regions()[0].classList).toContain('bottom-20');
      tab.failed.set(false);
      view.detectChanges();
      expect(regions()[0].classList).toContain('bottom-4');

      await view.navigate('/colors');
      await screen.findByRole('heading', { level: 1, name: 'Tailwind Colors in Every Format' }, { timeout: TIMEOUT_MS });
      expect(regions()).toHaveLength(1);
      await view.navigate('/docs/components/toast');
      await screen.findByRole('button', { name: 'Show Toast' }, { timeout: TIMEOUT_MS });
      expect(regions()).toHaveLength(1);
    } finally {
      vi.unstubAllGlobals();
      tab.failed.set(false);
      toast.dismiss();
    }
  });

  it('switches the theme and the browser chrome color from the mode switch', async () => {
    const view = await open();
    expect(isDark()).toBe(false);
    expect(themeColor()).toBe('#ffffff');

    const toggle = screen.getByRole('button', { name: 'Toggle theme' });
    fireEvent.click(toggle);
    view.detectChanges();
    expect(isDark()).toBe(true);
    expect(themeColor()).toBe('#0a0a0a');

    fireEvent.click(toggle);
    view.detectChanges();
    expect(isDark()).toBe(false);
    expect(themeColor()).toBe('#ffffff');
  });

  it('writes the chrome color to the tag index.html ships, and adds no second one', async () => {
    document.querySelectorAll('meta[name="theme-color"]').forEach((tag) => tag.remove());
    const shipped = document.createElement('meta');
    shipped.setAttribute('name', 'theme-color');
    shipped.setAttribute('content', '#ffffff');
    document.head.append(shipped);

    const view = await open();
    fireEvent.click(screen.getByRole('button', { name: 'Toggle theme' }));
    view.detectChanges();
    expect([...document.querySelectorAll('meta[name="theme-color"]')]).toEqual([shipped]);
    expect(shipped.getAttribute('content')).toBe('#0a0a0a');
  });

  it('switches the theme on D, and leaves the key alone in a text field or with a modifier', async () => {
    const view = await open();
    fireEvent.keyDown(document.body, { key: 'd', code: 'KeyD' });
    view.detectChanges();
    expect(isDark()).toBe(true);
    expect(themeColor()).toBe('#0a0a0a');

    fireEvent.keyDown(document.body, { key: 'D', code: 'KeyD', shiftKey: true });
    view.detectChanges();
    expect(isDark()).toBe(false);

    fireEvent.keyDown(document.body, { key: 'd', code: 'KeyD', metaKey: true });
    fireEvent.keyDown(document.body, { key: 'd', code: 'KeyD', ctrlKey: true });
    const field = document.body.appendChild(document.createElement('input'));
    field.focus();
    fireEvent.keyDown(field, { key: 'd', code: 'KeyD' });
    field.remove();
    view.detectChanges();
    expect(isDark()).toBe(false);
  });

  it('credits its sources in the footer', async () => {
    await open();
    const footer = screen.getByRole('contentinfo');
    expect(footer.textContent?.replace(/\s+/g, ' ').trim()).toBe(
      'An Angular port of shadcn/ui, built on ui-sdk. The source code is available on GitHub.',
    );
    expect(
      within(footer)
        .getAllByRole('link')
        .map((link) => [link.textContent, link.getAttribute('href')]),
    ).toEqual([
      ['shadcn/ui', 'https://ui.shadcn.com'],
      ['ui-sdk', 'https://ui-sdk.dev'],
      ['GitHub', 'https://github.com/'],
    ]);
  });

  it.for(ROUTES)('shows a page at %s', { timeout: TIMEOUT_MS }, async ([path, settled, heading]) => {
    await open(path);
    expect(TestBed.inject(Router).url).toBe(settled);
    expect(await screen.findByRole('heading', { level: 1, name: heading }, { timeout: TIMEOUT_MS })).toBeTruthy();
  });

  it('draws a preview with no site chrome around it', async () => {
    await open('/preview/no-such-block');
    expect(screen.queryByRole('banner')).toBeNull();
    expect(screen.queryByRole('contentinfo')).toBeNull();
  });

  it('lets an agent find every control of the chrome by name and switch the theme', async () => {
    const view = await open();
    const entries = agent.snapshot().filter((entry) => !entry.offPage && entry.component !== 'more');
    for (const entry of entries) {
      expect(entry.label, `${entry.component} ${entry.ref} has no name`).toBeTruthy();
    }
    const labels = entries.map((entry) => entry.label);
    for (const label of [...NAV.map(([name]) => name), 'Toggle theme', 'GitHub', 'New', 'Get Started']) {
      expect(labels, `${label} is missing from the snapshot`).toContain(label);
    }

    const result = await agent.act({ steps: [{ ref: 'Toggle theme', action: 'press' }] });
    view.detectChanges();
    expect(result.ok, result.error?.message).toBe(true);
    expect(isDark()).toBe(true);
  });
});
