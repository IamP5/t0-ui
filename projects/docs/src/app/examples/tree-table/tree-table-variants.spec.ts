// The demos of the tree table page, as a reader sees them: the rows with their state, what a press
// and a key do in each, and each demo clean through ui-sdk's bridge (K5).
import '../../../testing/jsdom';
import { type Type } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { render, screen, within } from '@testing-library/angular';
import userEvent from '@testing-library/user-event';
import { checkAgentReady, probeBridge } from '../../../../../registry/testing/agent';
import { TreeTableDemo } from '../tree-table-demo';
import { TreeTableActionsDemo } from './actions-demo';
import { TreeTableCheckboxesDemo } from './checkboxes-demo';
import { TreeTableExpandAllDemo } from './expand-all-demo';
import { TreeTableLoadingDemo } from './loading-demo';
import { TreeTableSelectionDemo } from './selection-demo';

// Every demo with its rows at first: `-` before a row for each level under the first, `+` after a
// closed branch, and `*` after a selected row.
const DEMOS: readonly (readonly [key: string, demo: Type<unknown>, rows: readonly string[]])[] = [
  ['tree-table', TreeTableDemo, ['Engineering', '-Product', '--Web', '--Mobile', '-Platform', 'Design+', 'Finance']],
  ['tree-table-expand-all', TreeTableExpandAllDemo, ['Frame+', 'Table top+', 'Cable tray']],
  ['tree-table-selection', TreeTableSelectionDemo, ['Handbook', '-Holidays', '-Travel*', '-Equipment', 'Releases+', 'Glossary']],
  ['tree-table-checkboxes', TreeTableCheckboxesDemo, ['Projects', '-Read', '-Edit', '-Delete', 'Members+', 'Billing']],
  ['tree-table-actions', TreeTableActionsDemo, ['photos', '-cover.png', '-team.png', 'drafts+', 'report.pdf']],
  ['tree-table-loading', TreeTableLoadingDemo, ['assets+', 'backups+', 'logs+']],
];

// The rows of the header and the footer have no level. A row on its way out is inert.
const treeRows = () => screen.getAllByRole('row').filter((row) => row.hasAttribute('aria-level') && !row.inert);
const nameOf = (element: Element) => element.querySelector('td')!.textContent!.trim();
const row = (name: string) => treeRows().find((element) => nameOf(element) === name)!;
const cell = (name: string) => row(name).querySelector('td')!;
const toggle = (name: string) => row(name).querySelector('[data-slot="tree-table-toggle"]')!;
const rows = () =>
  treeRows().map((element) => {
    const selected = element.getAttribute('aria-selected') === 'true' ? '*' : '';
    const closed = element.getAttribute('aria-expanded') === 'false' ? '+' : '';
    return `${'-'.repeat(Number(element.getAttribute('aria-level')) - 1)}${nameOf(element)}${selected}${closed}`;
  });

describe('tree table demos', () => {
  it.each(DEMOS)('%s draws one named tree grid with its rows', async (_key, demo, expected) => {
    await render(demo);
    expect(screen.getByRole('treegrid').getAttribute('aria-label')).toBeTruthy();
    expect(rows()).toEqual(expected);
    // Every cell of the first column starts with a toggle, which keeps the texts in line.
    expect(treeRows().every((element) => element.querySelector('td [data-slot="tree-table-toggle"]'))).toBe(true);
  });

  it.each(DEMOS)('%s gives its columns a width, so they stay where they are when a row opens', async (_key, demo) => {
    await render(demo);
    expect(screen.getByRole('treegrid').className).toContain('table-fixed');
    expect(screen.getAllByRole('columnheader').slice(1).filter((head) => !/(^| )w-/.test(head.className))).toEqual([]);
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

  it('opens and closes a row with a press on it', async () => {
    const user = userEvent.setup();
    await render(TreeTableDemo);
    await user.click(cell('Design'));
    expect(rows()).toContain('-Brand');
    await user.click(cell('Engineering'));
    expect(rows()).toEqual(['Engineering+', 'Design', '-Brand', '-Research', 'Finance']);
  });

  it('opens and closes every row from the buttons', async () => {
    const user = userEvent.setup();
    await render(TreeTableExpandAllDemo);
    const collapse = screen.getByRole<HTMLButtonElement>('button', { name: 'Collapse all' });
    expect(collapse.disabled).toBe(true);
    await user.click(screen.getByRole('button', { name: 'Expand all' }));
    expect(rows()).toEqual(['Frame', '-Leg', '--Motor', '--Foot', '-Cross beam', 'Table top', '-Board', '-Screw', 'Cable tray']);
    await user.click(collapse);
    expect(rows()).toEqual(['Frame+', 'Table top+', 'Cable tray']);
  });

  it('counts the selected rows, and a press on a row does not close it', async () => {
    const user = userEvent.setup();
    await render(TreeTableSelectionDemo);
    await user.click(cell('Handbook'));
    expect(rows().slice(0, 3)).toEqual(['Handbook*', '-Holidays', '-Travel*']);
    expect(screen.getByText('2 selected')).toBeTruthy();
    await user.click(toggle('Handbook'));
    expect(rows()).toEqual(['Handbook*+', 'Releases+', 'Glossary']);
    expect(screen.getByText('2 selected')).toBeTruthy();
  });

  it('checks a row with all that is inside it, and a press on a checkbox leaves the row as it is', async () => {
    const user = userEvent.setup();
    await render(TreeTableCheckboxesDemo);
    const box = (name: string) => within(row(name)).getByRole('checkbox');
    const checked = () => ['Projects', 'Read', 'Edit', 'Delete'].map((name) => box(name).getAttribute('aria-checked'));
    expect(checked()).toEqual(['mixed', 'true', 'false', 'false']);
    await user.click(box('Projects'));
    expect(checked()).toEqual(['true', 'true', 'true', 'true']);
    await user.click(box('Edit'));
    expect(checked()).toEqual(['mixed', 'true', 'false', 'true']);
    expect(rows()).toContain('-Edit');
  });

  it('stars a file without opening it, and opens it with Enter', async () => {
    const user = userEvent.setup();
    await render(TreeTableActionsDemo);
    const star = screen.getByRole('button', { name: 'Star team.png' });
    expect(star.getAttribute('aria-pressed')).toBe('false');
    await user.click(star);
    expect(star.getAttribute('aria-pressed')).toBe('true');
    expect(screen.getByText('Press a file to open it')).toBeTruthy();
    row('report.pdf').focus();
    await user.keyboard('{Enter}');
    expect(screen.getByText('Opened report.pdf')).toBeTruthy();
  });

  it('draws an open folder, a closed folder and a file with their own icons', async () => {
    const user = userEvent.setup();
    await render(TreeTableActionsDemo);
    const icon = (name: string) => [...cell(name).querySelectorAll('svg')].map((svg) => /lucide-([\w-]+)/.exec(svg.getAttribute('class')!)![1]).at(-1);
    expect([icon('photos'), icon('drafts'), icon('report.pdf')]).toEqual(['folder-open', 'folder', 'file']);
    await user.click(cell('drafts'));
    expect(icon('drafts')).toBe('folder-open');
  });

  it('loads the rows of a row that opens, once', async () => {
    const user = userEvent.setup();
    await render(TreeTableLoadingDemo);
    await user.click(cell('backups'));
    expect(row('backups').getAttribute('aria-busy')).toBe('true');
    await user.click(cell('backups'));
    await user.click(cell('backups'));
    await vi.waitFor(() => expect(rows()).toEqual(['assets+', 'backups', '-2024', '-2025', '-2026', 'logs+']), { timeout: 3000 });
    expect(row('backups').hasAttribute('aria-busy')).toBe(false);
  });
});
