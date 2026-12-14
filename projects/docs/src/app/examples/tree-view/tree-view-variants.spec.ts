// The demos of the tree view page, as a reader sees them: the rows with their state, what a press
// and a key do in each, and each demo clean through ui-sdk's bridge (K5).
import '../../../testing/jsdom';
import { type Type } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { render, screen } from '@testing-library/angular';
import userEvent from '@testing-library/user-event';
import { checkAgentReady, probeBridge } from '../../../../../registry/testing/agent';
import { TreeViewDemo } from '../tree-view-demo';
import { TreeViewCheckboxesDemo } from './checkboxes-demo';
import { TreeViewControllerDemo } from './controller-demo';
import { TreeViewDisabledDemo } from './disabled-demo';
import { TreeViewLinesDemo } from './lines-demo';
import { TreeViewLinksDemo } from './links-demo';
import { TreeViewLoadingDemo } from './loading-demo';
import { TreeViewMultipleDemo } from './multiple-demo';

// Every demo with its rows at first: `-` before a row for each level under the first, `+` after a
// closed branch, `*` after a selected, checked or current row, and `~` after one checked in part.
const DEMOS: readonly (readonly [key: string, demo: Type<unknown>, rows: readonly string[]])[] = [
  [
    'tree-view',
    TreeViewDemo,
    ['src', '-app', '--pages+', '--app.config.ts', '--app.routes.ts', '--app.ts*', '-index.html', '-main.ts', '-styles.css', 'public+', 'angular.json', 'package.json'],
  ],
  ['tree-view-checkboxes', TreeViewCheckboxesDemo, ['Content~', '-Read*', '-Comment*', '-Publish', 'People', '-Invite', '-Remove', 'Billing']],
  ['tree-view-multiple', TreeViewMultipleDemo, ['Inbox', '-Updates*', '-Forums', 'Projects', '-Website*', '-Mobile app', 'Archive']],
  ['tree-view-links', TreeViewLinksDemo, ['Getting started', '-Installation', '-Theming*', '-Icons', 'Guides+', 'Changelog']],
  ['tree-view-lines', TreeViewLinesDemo, ['Handbook', '-Working here', '--Hours', '--Time off*', '--Travel', '-Security', '-Glossary', 'Archive+']],
  ['tree-view-disabled', TreeViewDisabledDemo, ['Europe', '-Frankfurt*', '-Dublin', '-Milan (full)', 'Asia (coming soon)+', 'America+']],
  ['tree-view-loading', TreeViewLoadingDemo, ['users+', 'orders+', 'archive+']],
  ['tree-view-controller', TreeViewControllerDemo, ['Account+', 'Team+']],
];

const item = (name: string) => screen.getByRole('treeitem', { name });
const label = (name: string) => item(name).querySelector<HTMLElement>('[data-slot="tree-label"]')!;
const rows = () =>
  screen.getAllByRole('treeitem').map((element) => {
    const on = ['aria-selected', 'aria-checked', 'aria-current'].map((name) => element.getAttribute(name));
    const mark = on.includes('mixed') ? '~' : on.includes('true') || on.includes('page') ? '*' : '';
    const closed = element.getAttribute('aria-expanded') === 'false' ? '+' : '';
    return `${'-'.repeat(Number(element.getAttribute('aria-level')) - 1)}${element.querySelector('[data-slot="tree-label"]')!.textContent!.trim()}${mark}${closed}`;
  });

describe('tree view demos', () => {
  it.each(DEMOS)('%s draws one named tree with its rows', async (_key, demo, expected) => {
    await render(demo);
    expect(screen.getByRole('tree').getAttribute('aria-label')).toBeTruthy();
    expect(rows()).toEqual(expected);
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

  it('draws an open folder, a closed folder and a file with their own icons', async () => {
    const user = userEvent.setup();
    await render(TreeViewDemo);
    const icon = (name: string) => [...label(name).querySelectorAll(':scope > svg')].map((svg) => /lucide-([\w-]+)/.exec(svg.getAttribute('class')!)![1]).join();
    expect(icon('src')).toBe('folder-open');
    expect(icon('public')).toBe('folder');
    expect(icon('package.json')).toBe('file');
    await user.click(label('public'));
    expect(icon('public')).toBe('folder-open');
  });

  it('checks a branch with all that is in it', async () => {
    const user = userEvent.setup();
    await render(TreeViewCheckboxesDemo);
    item('Content').focus();
    await user.keyboard(' ');
    expect(rows().slice(0, 4)).toEqual(['Content*', '-Read*', '-Comment*', '-Publish*']);
  });

  it('checks a leaf with a press on its row, and opens a branch with one', async () => {
    const user = userEvent.setup();
    await render(TreeViewCheckboxesDemo);
    await user.click(label('Publish'));
    expect(rows().slice(0, 4)).toEqual(['Content*', '-Read*', '-Comment*', '-Publish*']);
    await user.click(label('Read'));
    await user.click(item('Read').querySelector('[data-slot="tree-checkbox"]')!);
    expect(rows().slice(0, 2)).toEqual(['Content*', '-Read*']);
    await user.click(label('Content'));
    expect(rows()[0]).toBe('Content*+');
  });

  it('counts the selected rows, and a press on a branch does not close it', async () => {
    const user = userEvent.setup();
    await render(TreeViewMultipleDemo);
    await user.click(label('Inbox'));
    await user.click(label('Updates'));
    expect(rows().slice(0, 3)).toEqual(['Inbox*', '-Updates', '-Forums']);
    await user.click(label('Archive'));
    expect(screen.getByText('3 selected')).toBeTruthy();
  });

  it('moves the current page to the link that was followed, and opens a branch without following', async () => {
    const user = userEvent.setup();
    await render(TreeViewLinksDemo);
    await user.click(label('Guides'));
    expect(rows()).toContain('-Theming*');
    await user.click(label('Forms'));
    expect(rows()).toEqual(['Getting started', '-Installation', '-Theming', '-Icons', 'Guides', '-Forms*', 'Changelog']);
  });

  it.each(['metaKey', 'ctrlKey', 'shiftKey', 'altKey'])('leaves a press with %s on a link to the browser', async (key) => {
    await render(TreeViewLinksDemo);
    // A listener around the page sees what the demo left of the event, and keeps jsdom from a navigation.
    let left: boolean | undefined;
    const last = (event: Event) => {
      left = !event.defaultPrevented;
      event.preventDefault();
    };
    document.addEventListener('click', last, { once: true });
    label('Icons').dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true, [key]: true }));
    expect(left).toBe(true);
    document.addEventListener('click', last, { once: true });
    label('Icons').dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true }));
    expect(left).toBe(false);
  });

  it('loads the children of a table, and the one that fails opens on the second press', async () => {
    const user = userEvent.setup();
    await render(TreeViewLoadingDemo);
    const branch = label('archive');
    await user.click(branch);
    expect(branch.hasAttribute('data-loading')).toBe(true);
    await vi.waitFor(() => expect(branch.hasAttribute('data-failed')).toBe(true), { timeout: 3000 });
    await vi.waitFor(() => expect(branch.textContent).toContain('Could not load. Try again'));
    await user.click(branch);
    await vi.waitFor(() => expect(rows()).toContain('-created_at'), { timeout: 3000 });
  });

  it('opens, closes and finds items from the buttons', async () => {
    const user = userEvent.setup();
    await render(TreeViewControllerDemo);
    await user.click(screen.getByRole('button', { name: 'Expand all' }));
    expect(rows()).toEqual(['Account', '-Profile', '-Security', '--Password', '--Passkeys', 'Team', '-Members']);
    await user.click(screen.getByRole('button', { name: 'Collapse all' }));
    expect(rows()).toEqual(['Account+', 'Team+']);
    await user.click(screen.getByRole('button', { name: 'Find passkeys' }));
    await vi.waitFor(() => expect(document.activeElement).toBe(item('Passkeys')));
    expect(rows()).toContain('--Passkeys*');
  });
});
