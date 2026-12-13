// The dashboard-01 block: the sidebar, the four cards, the chart with its range, and the table
// with its selection, its pages and its hidden columns, and every control usable by an agent.
//
// jsdom has no layout and no stylesheet, so this file stubs:
//   the chart layout -> stubChartLayout(), a 400 by 250 box for the Unovis chart
//   [popover]        -> display: block, because jsdom's popover never opens and the UA sheet hides it
//   row boxes        -> rowBoxes(), 40px rows stacked from the top, for the drag to find its place
// Not covered: the painted layout (the inset sidebar, the container queries that pick the toggle
// group over the select and the tabs over the view select), the chart's marks and ticks, the
// drawer's chart, and the toast a cell's form raises.
import { render, screen, within } from '@testing-library/angular';
import userEvent from '@testing-library/user-event';
import { settle } from '@ui-sdk/core/testing';
import { checkAgentReady, probeBridge } from '../../../testing/agent';
import { stubChartLayout } from '../../../testing/chart-layout';
import { scaled } from '../../../testing/timeouts';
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

const headers = (block: HTMLElement) => bodyRows(block).map((row) => text(row.querySelector('t0-table-cell-viewer button')!));
const handle = (name: string) => screen.getByRole('button', { name: `Drag to reorder row ${name}` });

// Each body row is 40px tall, in the order the rows sit in the table.
function rowBoxes(): () => void {
  const proto = HTMLTableRowElement.prototype;
  const top = (row: HTMLTableRowElement) => (row.parentElement?.tagName === 'TBODY' ? [...row.parentElement.children].indexOf(row) * 40 : 0);
  const original = proto.getBoundingClientRect;
  proto.getBoundingClientRect = function (this: HTMLTableRowElement) {
    return DOMRect.fromRect({ x: 0, y: top(this), width: 800, height: 40 });
  };
  Object.defineProperty(proto, 'offsetTop', { configurable: true, get(this: HTMLTableRowElement) { return top(this); } });
  Object.defineProperty(proto, 'offsetLeft', { configurable: true, get: () => 0 });
  return () => {
    proto.getBoundingClientRect = original;
    delete (proto as Partial<Record<'offsetTop' | 'offsetLeft', number>>).offsetTop;
    delete (proto as Partial<Record<'offsetTop' | 'offsetLeft', number>>).offsetLeft;
  };
}

// ui-sdk reads pointer moves once a frame.
const frame = () => new Promise<void>((resolve) => requestAnimationFrame(() => resolve()));

// Holds every animation frame until `next()` runs the ones asked for so far. A slide holds a row in place for one
// frame, and on a busy machine that frame can pass before a test reads the row, so a test of it runs the frames itself.
function heldFrames(): { next(): void; release(): void } {
  const original = window.requestAnimationFrame;
  let queue: FrameRequestCallback[] = [];
  window.requestAnimationFrame = (callback) => queue.push(callback);
  return {
    next() {
      const due = queue;
      queue = [];
      for (const callback of due) callback(performance.now());
    },
    release() {
      window.requestAnimationFrame = original;
      for (const callback of queue) original(callback);
      queue = [];
    },
  };
}

async function pointer(type: string, target: EventTarget, clientY: number): Promise<void> {
  target.dispatchEvent(
    new PointerEvent(type, { bubbles: true, cancelable: true, composed: true, pointerId: 1, pointerType: 'mouse', isPrimary: true, button: 0, buttons: type === 'pointerup' ? 0 : 1, clientX: 10, clientY }),
  );
  await frame();
}

// dnd-kit's default transition. jsdom drops `ease`, the default timing, when it writes the style back.
const slide = /^transform 200ms( ease)?$/;

const announced = () => [...document.querySelectorAll('[data-ui-sdk-announcer]')].map((region) => region.textContent ?? '').join(' ');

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

  it('reorders the rows by dragging a handle with the pointer, and shows the dragged row lifted', async () => {
    const restore = rowBoxes();
    try {
      const { block, fixture } = await renderBlock();
      const first = handle('1');
      const row = first.closest('tr')!;
      expect(row.getAttribute('data-dragging')).toBe('false');
      expect(row.className).toContain('data-[dragging=true]:opacity-80');

      await pointer('pointerdown', first, 20);
      await pointer('pointermove', first, 30);
      await pointer('pointermove', first, 150);
      await fixture.whenStable();
      await frame();
      expect(row.getAttribute('data-dragging')).toBe('true');
      // Past the middles of the next three rows, the row sits fourth, at 120px, 130px under the press.
      expect(row.style.getPropertyValue('--drag-y')).toBe('10px');
      expect(headers(block).slice(0, 4)).toEqual([data[1]!.header, data[2]!.header, data[3]!.header, data[0]!.header]);

      await pointer('pointerup', first, 150);
      await fixture.whenStable();
      expect(row.getAttribute('data-dragging')).toBe('false');
      expect(row.style.getPropertyValue('--drag-y')).toBe('');
      expect(headers(block).slice(0, 5)).toEqual([data[1]!.header, data[2]!.header, data[3]!.header, data[0]!.header, data[4]!.header]);
    } finally {
      restore();
    }
  });

  it('puts a dragged row back when Escape is pressed during the drag', async () => {
    const restore = rowBoxes();
    try {
      const { block, fixture } = await renderBlock();
      const first = handle('1');
      await pointer('pointerdown', first, 20);
      await pointer('pointermove', first, 30);
      await pointer('pointermove', first, 95);
      await fixture.whenStable();
      expect(headers(block)[0]).toBe(data[1]!.header);
      document.activeElement!.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true }));
      await pointer('pointerup', first, 95);
      await fixture.whenStable();
      expect(headers(block).slice(0, 3)).toEqual(data.slice(0, 3).map((row) => row.header));
    } finally {
      restore();
    }
  });

  it('reorders the rows from the keyboard: Space lifts, the arrows move, Space drops, and each step is read out', async () => {
    const { block, fixture } = await renderBlock();
    const first = handle('1');
    expect(first.getAttribute('aria-roledescription')).toBe('sortable');
    expect(document.getElementById(first.getAttribute('aria-describedby')!)!.textContent).toContain('press the space bar');

    first.focus();
    await userEvent.keyboard(' ');
    await fixture.whenStable();
    expect(first.closest('tr')!.getAttribute('data-dragging')).toBe('true');
    // dnd-kit's default announcements, which name the rows by their ids.
    await vi.waitFor(() => expect(announced()).toBe('Picked up draggable item 1.'), { timeout: scaled(1000) });

    await userEvent.keyboard('{ArrowDown}{ArrowDown}');
    await fixture.whenStable();
    expect(headers(block).slice(0, 3)).toEqual([data[1]!.header, data[2]!.header, data[0]!.header]);
    await vi.waitFor(() => expect(announced()).toBe('Draggable item 1 was moved over droppable area 3.'), { timeout: scaled(1000) });

    await userEvent.keyboard('{Enter}');
    await fixture.whenStable();
    await vi.waitFor(() => expect(announced()).toBe('Draggable item 1 was dropped over droppable area 3'), { timeout: scaled(1000) });
    expect(first.closest('tr')!.getAttribute('data-dragging')).toBe('false');
    expect(document.activeElement).toBe(handle('1'));
    expect(headers(block).slice(0, 3)).toEqual([data[1]!.header, data[2]!.header, data[0]!.header]);

    // Escape puts a lifted row back.
    await userEvent.keyboard(' {ArrowUp}{ArrowUp}');
    await fixture.whenStable();
    expect(headers(block)[0]).toBe(data[0]!.header);
    await userEvent.keyboard('{Escape}');
    await fixture.whenStable();
    expect(headers(block).slice(0, 3)).toEqual([data[1]!.header, data[2]!.header, data[0]!.header]);
    await vi.waitFor(() => expect(announced()).toBe('Dragging was cancelled. Draggable item 1 was dropped.'), { timeout: scaled(1000) });
  });

  it('slides the rows that make room for a lifted row, as dnd-kit does, and leaves none moving after the drop', async () => {
    const restore = rowBoxes();
    try {
      const { fixture } = await renderBlock();
      const lifted = handle('1').closest('tr')!;
      const second = handle('2').closest('tr')!;
      const third = handle('3').closest('tr')!;
      handle('1').focus();
      const frames = heldFrames();
      try {
        await userEvent.keyboard(' {ArrowDown}');
        await fixture.whenStable();
        // One row a press: the second row takes the first place, and both start where they were.
        expect(second.style.transform).toBe('translateY(40px)');
        expect(lifted.style.transform).toBe('translateY(-40px)');
        expect(third.style.transform).toBe('');
        frames.next();
        expect(second.style.transition).toMatch(slide);
        expect(lifted.style.transition).toMatch(slide);
        expect(second.style.transform).toBe('');
      } finally {
        frames.release();
      }

      await userEvent.keyboard('{Enter}');
      await fixture.whenStable();
      await vi.waitFor(
        () => {
          for (const row of bodyRows(fixture.nativeElement)) {
            expect((row as HTMLElement).style.transform).toBe('');
            expect((row as HTMLElement).style.transition).toBe('');
          }
        },
        { timeout: scaled(1000) },
      );
    } finally {
      restore();
    }
  });

  it('slides the rows a pointer drags past, but not the row under the pointer', async () => {
    const restore = rowBoxes();
    try {
      const { fixture } = await renderBlock();
      const first = handle('1');
      const row = first.closest('tr')!;
      const second = handle('2').closest('tr')!;
      await pointer('pointerdown', first, 20);
      await pointer('pointermove', first, 30);
      await pointer('pointermove', first, 70);
      await fixture.whenStable();
      expect(second.style.transform).toBe('translateY(40px)');
      expect(row.style.transform).toBe('');
      await frame();
      expect(second.style.transition).toMatch(slide);
      expect(row.style.transition).toBe('');

      await pointer('pointerup', first, 70);
      await fixture.whenStable();
      await vi.waitFor(
        () => {
          for (const each of bodyRows(fixture.nativeElement)) {
            expect((each as HTMLElement).style.transform).toBe('');
            expect((each as HTMLElement).style.transition).toBe('');
          }
        },
        { timeout: scaled(1000) },
      );
    } finally {
      restore();
    }
  });

  it('moves the rows at once when reduced motion is asked for', async () => {
    const restore = rowBoxes();
    const matchMedia = window.matchMedia;
    window.matchMedia = ((query: string) => ({ matches: query.includes('reduce'), media: query, addEventListener() {}, removeEventListener() {} })) as unknown as typeof window.matchMedia;
    try {
      const { fixture } = await renderBlock();
      const second = handle('2').closest('tr')!;
      handle('1').focus();
      await userEvent.keyboard(' {ArrowDown}');
      await fixture.whenStable();
      expect(second.style.transform).toBe('');
      await frame();
      expect(second.style.transition).toBe('');
    } finally {
      window.matchMedia = matchMedia;
      restore();
    }
  });

  it('keeps the new order when the page turns and comes back', async () => {
    const { block, fixture } = await renderBlock();
    handle('1').focus();
    await userEvent.keyboard(' {End}{Enter}');
    await fixture.whenStable();
    const moved = [...data.slice(1, 10), data[0]!].map((row) => row.header);
    expect(headers(block)).toEqual(moved);

    await userEvent.click(screen.getByRole('button', { name: 'Go to next page' }));
    await fixture.whenStable();
    expect(headers(block)).toEqual(data.slice(10, 20).map((row) => row.header));
    await userEvent.click(screen.getByRole('button', { name: 'Go to previous page' }));
    await fixture.whenStable();
    expect(headers(block)).toEqual(moved);
  });

  it('lets an agent move a row through the list, where a person drags the handle', async () => {
    const { block, fixture } = await renderBlock();
    const result = await bridge.agent.act({ steps: [{ ref: 'Section order', action: 'move', args: ['1', 2] }] });
    expect(result.ok, result.error?.message).toBe(true);
    await fixture.whenStable();
    expect(headers(block).slice(0, 3)).toEqual([data[1]!.header, data[2]!.header, data[0]!.header]);
  });

  it('is agent-ready, with no name that two controls share', async () => {
    const { fixture } = await renderBlock();
    const ready = await checkAgentReady(bridge, fixture, 'dashboard-01');
    expect(ready.failures).toEqual([]);
  });
});
