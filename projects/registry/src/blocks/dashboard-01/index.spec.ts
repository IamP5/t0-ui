// The dashboard-01 block: the sidebar, the four cards, the chart with its range, and the table
// with its selection, its pages and its hidden columns, and every control usable by an agent.
//
// jsdom has no layout and no stylesheet, so this file stubs:
//   the chart layout -> stubChartLayout(), a 400 by 250 box for the Unovis chart
//   [popover]        -> display: block, because jsdom's popover never opens and the UA sheet hides it
// Not covered: the painted layout (the inset sidebar, the container queries that pick the toggle
// group over the select and the tabs over the view select), the chart's marks and ticks, the
// drawer's chart, and the toast a cell's form raises.
import { render, screen, within } from '@testing-library/angular';
import userEvent from '@testing-library/user-event';
import { settle } from '@ui-sdk/core/testing';
import { checkAgentReady, probeBridge } from '../../../testing/agent';
import { stubChartLayout } from '../../../testing/chart-layout';
import { data } from './data';
import { Dashboard01 } from './index';

stubChartLayout();
document.head.append(Object.assign(document.createElement('style'), { textContent: '[popover] { display: block !important }' }));

const bridge = probeBridge();

async function renderBlock() {
  const { fixture } = await render(Dashboard01);
  await fixture.whenStable();
  return { fixture, block: fixture.nativeElement as HTMLElement };
}

const text = (element: Element) => element.textContent!.replace(/\s+/g, ' ').trim();
const bodyRows = (block: HTMLElement) => [...block.querySelectorAll('[data-slot="table-body"] tr, tbody[t0TableBody] tr')];
const chartRows = (block: HTMLElement) => block.querySelectorAll('[data-slot="chart"] tbody tr').length;

describe('Dashboard01', () => {
  it('draws the inset sidebar with the three groups and the user', async () => {
    const { block } = await renderBlock();
    const sidebar = within(screen.getByRole('complementary', { name: 'Main navigation' }));
    expect(block.querySelector('[t0Sidebar]')!.nextElementSibling).toBe(block.querySelector('[data-slot="sidebar-inset"]'));
    expect([...block.querySelectorAll('[data-sidebar="menu-button"]')].map(text)).toEqual([
      'Acme Inc.',
      'Quick Create',
      'Dashboard',
      'Lifecycle',
      'Analytics',
      'Projects',
      'Team',
      'Data Library',
      'Reports',
      'Word Assistant',
      'More',
      'Settings',
      'Get Help',
      'Search',
      'CNshadcnm@example.com',
    ]);
    expect(sidebar.getByRole('button', { name: 'Inbox' })).toBeTruthy();
    expect(sidebar.getByRole('button', { name: 'Actions for Reports' })).toBeTruthy();
  });

  it('draws the four cards in shadcn order', async () => {
    const { block } = await renderBlock();
    const cards = [...block.querySelectorAll('t0-section-cards [data-slot="card"]')];
    expect(cards.map((card) => text(card.querySelector('[data-slot="card-description"]')!))).toEqual([
      'Total Revenue',
      'New Customers',
      'Active Accounts',
      'Growth Rate',
    ]);
    expect(cards.map((card) => text(card.querySelector('[data-slot="card-title"]')!))).toEqual(['$1,250.00', '1,234', '45,678', '4.5%']);
    expect(cards.map((card) => text(card.querySelector('[data-slot="badge"]')!))).toEqual(['+12.5%', '-20%', '+12.5%', '+4.5%']);
  });

  it('charts the last 3 months, and the days of the range that is chosen', async () => {
    const { block, fixture } = await renderBlock();
    expect(block.querySelector('[data-slot="chart-plot"] svg')).not.toBeNull();
    expect(chartRows(block)).toBe(91);
    const range = within(screen.getByRole('group', { name: 'Time range' }));
    expect(range.getByRole('button', { name: 'Last 3 months' }).getAttribute('aria-pressed')).toBe('true');

    await userEvent.click(range.getByRole('button', { name: 'Last 7 days' }));
    await fixture.whenStable();
    expect(chartRows(block)).toBe(8);
    expect(screen.getByRole('combobox', { name: 'Select a value' }).textContent).toContain('Last 7 days');

    await userEvent.click(range.getByRole('button', { name: 'Last 30 days' }));
    await fixture.whenStable();
    expect(chartRows(block)).toBe(31);
  });

  it('shows ten sections a page, each with its cells', async () => {
    const { block } = await renderBlock();
    expect([...block.querySelectorAll('th[t0TableHead]')].map(text)).toEqual(['', '', 'Header', 'Section Type', 'Status', 'Target', 'Limit', 'Reviewer', '']);
    const rows = bodyRows(block);
    expect(rows).toHaveLength(10);
    expect(rows.map((row) => text(row.querySelector('t0-table-cell-viewer button')!))).toEqual(data.slice(0, 10).map((row) => row.header));
    const first = within(rows[0] as HTMLElement);
    expect(first.getByText('In Process')).toBeTruthy();
    expect((first.getByLabelText('Target of Cover page') as HTMLInputElement).value).toBe('18');
    expect((first.getByLabelText('Limit of Cover page') as HTMLInputElement).value).toBe('5');
    expect(first.getByText('Eddie Lake')).toBeTruthy();
    // A section nobody reviews offers the two reviewers.
    expect(within(rows[7] as HTMLElement).getByRole('combobox', { name: 'Reviewer of Innovation and Advantages' }).textContent).toContain('Assign reviewer');
    expect(screen.getByText(`0 of ${data.length} row(s) selected.`)).toBeTruthy();
    expect(screen.getByText('Page 1 of 7')).toBeTruthy();
  });

  it('counts the rows that are selected, one at a time and a page at once', async () => {
    const { fixture } = await renderBlock();
    await userEvent.click(screen.getByRole('checkbox', { name: 'Select row 2' }));
    await fixture.whenStable();
    expect(screen.getByText(`1 of ${data.length} row(s) selected.`)).toBeTruthy();
    expect(screen.getByRole('checkbox', { name: 'Select all' }).getAttribute('aria-checked')).toBe('mixed');

    await userEvent.click(screen.getByRole('checkbox', { name: 'Select all' }));
    await fixture.whenStable();
    expect(screen.getByText(`10 of ${data.length} row(s) selected.`)).toBeTruthy();
  });

  it('turns the pages, and stops at both ends', async () => {
    const { block, fixture } = await renderBlock();
    const button = (name: string) => screen.getByRole('button', { name });
    expect(button('Go to previous page').hasAttribute('disabled') || button('Go to previous page').hasAttribute('data-disabled')).toBe(true);

    await userEvent.click(button('Go to next page'));
    await fixture.whenStable();
    expect(screen.getByText('Page 2 of 7')).toBeTruthy();
    expect(text(bodyRows(block)[0]!.querySelector('t0-table-cell-viewer button')!)).toBe(data[10]!.header);

    await userEvent.click(button('Go to last page'));
    await fixture.whenStable();
    expect(screen.getByText('Page 7 of 7')).toBeTruthy();
    expect(bodyRows(block)).toHaveLength(data.length - 60);
    expect(button('Go to next page').hasAttribute('disabled') || button('Go to next page').hasAttribute('data-disabled')).toBe(true);
  });

  it('hides a column from the Customize Columns menu', async () => {
    const { block, fixture } = await renderBlock();
    await userEvent.click(screen.getByRole('button', { name: /Customize Columns/ }));
    await settle();
    fixture.detectChanges();
    expect(screen.getAllByRole('menuitemcheckbox').map(text)).toEqual(['type', 'status', 'target', 'limit', 'reviewer']);
    await userEvent.click(screen.getByRole('menuitemcheckbox', { name: 'status' }));
    await settle();
    await fixture.whenStable();
    expect([...block.querySelectorAll('th[t0TableHead]')].map(text)).not.toContain('Status');
  });

  it('is agent-ready, with no name that two controls share', async () => {
    const { fixture } = await renderBlock();
    const ready = await checkAgentReady(bridge, fixture, 'dashboard-01');
    expect(ready.failures).toEqual([]);
  });
});
