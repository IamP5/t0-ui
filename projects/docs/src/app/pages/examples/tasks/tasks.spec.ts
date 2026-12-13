// The tasks app as a reader uses it: the first page of upstream's 100 tasks, the title filter, the
// Status and Priority filters with their counts, sorting and hiding from a column header, the View
// menu, row selection, paging and rows per page, the row actions with their Labels submenu, the
// picture under md, and a clean pass through ui-sdk's bridge (K5).
import '../../../../testing/jsdom';
import { TestBed } from '@angular/core/testing';
import { render, screen, within } from '@testing-library/angular';
import userEvent from '@testing-library/user-event';
import { settle } from '@ui-sdk/core/testing';
import { checkAgentReady, probeBridge } from '../../../../../../registry/testing/agent';
import { tasks } from './data/tasks';
import { TasksExample } from './tasks';

// jsdom has no top layer, so an open popover counts as hidden unless a rule shows it.
document.head.append(Object.assign(document.createElement('style'), { textContent: '[popover] { display: block !important }' }));

const bodyRows = (): HTMLElement[] => within(screen.getAllByRole('rowgroup')[1]!).getAllByRole('row');
const column = (index: number): string[] => bodyRows().map((row) => within(row).getAllByRole('cell')[index]!.textContent!.trim());
// A header's menu stays in the DOM once opened, so a header's name is its text outside the menu.
const headers = (): string[] =>
  screen.getAllByRole('columnheader').map((header) => {
    const copy = header.cloneNode(true) as HTMLElement;
    copy.querySelectorAll('[data-slot=menu-content]').forEach((menu) => menu.remove());
    return copy.textContent!.trim();
  });
const selection = (): string => screen.getByText(/row\(s\) selected/).textContent!.replace(/\s+/g, ' ').trim();
const page = (): string => screen.getByText(/^\s*Page \d/).textContent!.trim();

async function open(name: string, role: 'menu' | 'dialog' = 'menu') {
  const user = userEvent.setup();
  await user.click(screen.getByRole('button', { name }));
  await settle();
  return { user, popup: screen.getAllByRole(role).at(-1)! };
}

describe('/examples/tasks', () => {
  it('draws the heading, the user menu and the first 25 of the 100 tasks', async () => {
    await render(TasksExample);
    expect(screen.getByRole('heading', { level: 2, name: 'Welcome back!' })).toBeTruthy();
    expect(screen.getByText("Here's a list of your tasks for this month.")).toBeTruthy();
    expect(headers()).toEqual(['', 'Task', 'Title', 'Status', 'Priority', '']);
    expect(tasks).toHaveLength(100);
    expect(column(1)).toEqual(tasks.slice(0, 25).map((task) => task.id));
    expect(column(2)[0]).toBe("DocumentationYou can't compress the program without quantifying the open-source SSD pixel!");
    expect(column(3)[0]).toBe('In Progress');
    expect(column(4)[0]).toBe('Medium');
    expect(selection()).toBe('0 of 100 row(s) selected.');
    expect(page()).toBe('Page 1 of 4');
  });

  it('shows a picture of the app under md, light and dark', async () => {
    const { container } = await render(TasksExample);
    expect([...container.querySelectorAll('img[alt="Playground"]')].map((image) => image.getAttribute('src'))).toEqual([
      '/images/examples/tasks-light.png',
      '/images/examples/tasks-dark.png',
    ]);
  });

  it('filters by title, and resets nothing until a column filter is set', async () => {
    const user = userEvent.setup();
    await render(TasksExample);
    await user.type(screen.getByPlaceholderText('Filter tasks...'), 'neural TCP');
    expect(column(1)).toEqual(['TASK-7839']);
    expect(selection()).toBe('0 of 1 row(s) selected.');
    await user.type(screen.getByPlaceholderText('Filter tasks...'), 'zzz');
    expect(column(0)).toEqual(['No results.']);
  });

  it('filters by status from a list with counts, shows the choice on the button, and resets', async () => {
    await render(TasksExample);
    const { user, popup } = await open('Filter by Status', 'dialog');
    const options = within(popup).getAllByRole('option');
    const count = (status: string) => String(tasks.filter((task) => task.status === status).length);
    expect(options.map((option) => option.textContent!.replace(/\s+/g, ' ').trim())).toEqual([
      `Backlog ${count('backlog')}`,
      `Todo ${count('todo')}`,
      `In Progress ${count('in progress')}`,
      `Done ${count('done')}`,
      `Canceled ${count('canceled')}`,
    ]);
    await user.click(options[3]!);
    await settle();
    expect(new Set(column(3))).toEqual(new Set(['Done']));
    expect(selection()).toBe(`0 of ${count('done')} row(s) selected.`);
    expect(screen.getByRole('button', { name: 'Filter by Status' }).textContent).toContain('Done');

    await user.click(within(screen.getAllByRole('dialog').at(-1)!).getByRole('option', { name: /Canceled/ }));
    await settle();
    expect(new Set(column(3))).toEqual(new Set(['Done', 'Canceled']));

    await user.click(screen.getByRole('button', { name: 'Reset' }));
    expect(selection()).toBe('0 of 100 row(s) selected.');
    expect(screen.queryByRole('button', { name: 'Reset' })).toBeNull();
  });

  it('filters by priority, and clears from the list', async () => {
    await render(TasksExample);
    const { user, popup } = await open('Filter by Priority', 'dialog');
    await user.click(within(popup).getByRole('option', { name: /High/ }));
    await settle();
    expect(new Set(column(4))).toEqual(new Set(['High']));
    await user.click(within(screen.getAllByRole('dialog').at(-1)!).getByRole('option', { name: 'Clear filters' }));
    await settle();
    expect(selection()).toBe('0 of 100 row(s) selected.');
  });

  it('sorts by title both ways and hides a column from its header', async () => {
    await render(TasksExample);
    const titles = [...tasks.map((task) => task.title)].sort((a, b) => a.localeCompare(b));
    let { user, popup } = await open('Title column');
    await user.click(within(popup).getByRole('menuitem', { name: 'Asc' }));
    expect(column(2)[0]).toContain(titles[0]!.slice(0, 20));
    ({ user, popup } = await open('Title column'));
    await user.click(within(popup).getByRole('menuitem', { name: 'Desc' }));
    expect(column(2)[0]).toContain(titles.at(-1)!.slice(0, 20));
    ({ user, popup } = await open('Priority column'));
    await user.click(within(popup).getByRole('menuitem', { name: 'Hide' }));
    expect(headers()).toEqual(['', 'Task', 'Title', 'Status', '']);
  });

  it('toggles the title, status and priority columns from View', async () => {
    await render(TasksExample);
    const { user, popup } = await open('View');
    expect(within(popup).getAllByRole('menuitemcheckbox').map((row) => row.textContent!.trim())).toEqual(['title', 'status', 'priority']);
    await user.click(within(popup).getByRole('menuitemcheckbox', { name: 'status' }));
    expect(headers()).toEqual(['', 'Task', 'Title', 'Priority', '']);
  });

  it('selects a row and the whole page', async () => {
    const user = userEvent.setup();
    await render(TasksExample);
    await user.click(screen.getByRole('checkbox', { name: 'Select row TASK-8782' }));
    expect(bodyRows()[0]!.getAttribute('data-state')).toBe('selected');
    expect(selection()).toBe('1 of 100 row(s) selected.');
    await user.click(screen.getByRole('checkbox', { name: 'Select all' }));
    expect(selection()).toBe('25 of 100 row(s) selected.');
  });

  it('pages through the tasks and changes the rows per page', async () => {
    const user = userEvent.setup();
    await render(TasksExample);
    await user.click(screen.getByRole('button', { name: 'Go to next page' }));
    expect(page()).toBe('Page 2 of 4');
    expect(column(1)[0]).toBe(tasks[25]!.id);
    await user.click(screen.getByRole('button', { name: 'Go to last page' }));
    expect(page()).toBe('Page 4 of 4');
    await user.click(screen.getByRole('combobox', { name: 'Rows per page' }));
    await settle();
    await user.click(screen.getByRole('option', { name: '50' }));
    await settle();
    expect(screen.getByText(/^\s*Page \d/).textContent!.trim()).toMatch(/of 2$/);
    expect(column(1)).toHaveLength(50);
  });

  it("opens a row's actions with the task's label checked in the Labels submenu", async () => {
    await render(TasksExample);
    const user = userEvent.setup();
    await user.click(screen.getByRole('button', { name: 'Open menu for TASK-7839' }));
    await settle();
    const menu = screen.getByRole('menu');
    expect(within(menu).getAllByRole('menuitem').map((item) => item.textContent!.replace(/\s+/g, ' ').trim())).toEqual([
      'Edit',
      'Make a copy',
      'Favorite',
      'Labels',
      'Delete ⌘⌫',
    ]);
    await user.click(within(menu).getByRole('menuitem', { name: 'Labels' }));
    await settle();
    const labels = screen.getAllByRole('menuitemradio');
    expect(labels.map((item) => item.textContent!.trim())).toEqual(['Bug', 'Feature', 'Documentation']);
    // TASK-7839 is a bug.
    expect(labels.map((item) => item.getAttribute('aria-checked'))).toEqual(['true', 'false', 'false']);
  });

  it('opens the user menu', async () => {
    await render(TasksExample);
    const { popup } = await open('Open user menu');
    expect(popup.textContent).toContain('m@example.com');
    expect(within(popup).getAllByRole('menuitem').map((item) => item.textContent!.replace(/\s+/g, ' ').trim())).toEqual([
      'Profile ⇧⌘P',
      'Billing ⌘B',
      'Settings ⌘S',
      'New Team',
      'Log out ⇧⌘Q',
    ]);
  });
});

describe('the tasks app through the bridge', () => {
  const bridge = probeBridge();

  it('is agent-ready', async () => {
    const fixture = TestBed.createComponent(TasksExample);
    fixture.detectChanges();
    await fixture.whenStable();
    try {
      const result = await checkAgentReady(bridge, fixture, 'tasks-example');
      expect(result.failures.join('\n')).toBe('');
      expect(result.entries).toBeGreaterThan(0);
    } finally {
      fixture.destroy();
    }
  });
});
