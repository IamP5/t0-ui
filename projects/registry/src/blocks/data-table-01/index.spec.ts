// The data-table-01 block: sorting, search, selection, the bar of actions, the pages and the columns.
// Not covered: what needs a layout, which verification/motion/data-table-01.test.ts runs in browsers.
import { render, screen, waitFor, within } from '@testing-library/angular';
import userEvent from '@testing-library/user-event';
import { checkAgentReady, probeBridge } from '../../../testing/agent';
import { orders } from './components/data';
import { OrdersTable } from './components/orders-table';
import { DataTable01 } from './index';

const bridge = probeBridge();

const table = () => screen.getByRole('table', { name: 'Orders' });
const heads = () => within(table()).getAllByRole('columnheader').map((head) => head.textContent!.trim());
/** The text of one column, row by row. */
const cells = (name: string) =>
  within(table())
    .getAllByRole('row')
    .slice(1)
    .map((row) => within(row).getAllByRole('cell')[heads().indexOf(name)]!.textContent!.trim());
const box = (id: number) => screen.getByRole('checkbox', { name: `Select order ${id}` });
const press = (name: string | RegExp) => userEvent.click(screen.getByRole('button', { name }));
const bar = () => screen.queryByRole('toolbar', { name: 'Selected orders' });

describe('DataTable01', () => {
  it('starts with the newest orders, and sorts by a column both ways', async () => {
    await render(DataTable01);
    const head = (name: string) => screen.getByRole('columnheader', { name });
    expect(cells('Order')).toEqual(['3210', '3209', '3208', '3207', '3206', '3205', '3204', '3203']);
    expect(head('Placed').getAttribute('aria-sort')).toBe('descending');

    await press('Sort by Customer');
    expect(cells('Customer').slice(0, 3)).toEqual(['Amelia Scott', 'Ava Garcia', 'Chloe Turner']);
    expect(head('Customer').getAttribute('aria-sort')).toBe('ascending');
    expect(head('Placed').getAttribute('aria-sort')).toBe('none');
    await press('Sort by Customer');
    expect(cells('Customer')[0]).toBe('Zoe Adams');
    expect(await screen.findByText('Sorted by Customer, descending')).toBeTruthy();
  });

  it('tells a screen reader about a change again when the words are the same', async () => {
    await render(DataTable01);
    await userEvent.click(box(3210));
    const paid = async () => {
      await press('Set status');
      await userEvent.click(await screen.findByRole('menuitem', { name: 'Paid' }));
    };
    await paid();
    const said = await screen.findByText('1 order set to Paid');
    await paid();
    expect(said.textContent).toBe('');
    await waitFor(() => expect(said.textContent).toBe('1 order set to Paid'));
  });

  it('sorts the status in the order an order goes through', async () => {
    await render(DataTable01);
    await press('Sort by Status');
    expect(cells('Status')).toEqual(['Pending', 'Pending', 'Pending', 'Pending', 'Paid', 'Paid', 'Paid', 'Paid']);
  });

  it('turns pages, and goes back to the first one for a sort', async () => {
    await render(DataTable01);
    await press('Go to next page');
    await press('Go to next page');
    expect(screen.getByText('17–22 of 22')).toBeTruthy();
    expect(cells('Order')).toHaveLength(6);
    expect(screen.getByRole('button', { name: 'Go to next page' }).getAttribute('aria-disabled')).toBe('true');
    await press('Sort by Total');
    expect(screen.getByText('1–8 of 22')).toBeTruthy();
  });

  it('finds orders by customer or number, and says when there are none', async () => {
    await render(DataTable01);
    const search = screen.getByRole('searchbox', { name: 'Search orders' });
    await userEvent.type(search, 'turner');
    expect(cells('Customer')).toEqual(['Chloe Turner']);
    await userEvent.clear(search);
    await userEvent.type(search, 'nobody');
    expect(screen.getByText('No orders found.')).toBeTruthy();
    expect(screen.getByRole('checkbox', { name: 'Select all orders on this page' }).hasAttribute('disabled')).toBe(true);
  });

  it('selects a range with Shift, and keeps the selection over a sort', async () => {
    await render(DataTable01);
    const user = userEvent.setup();
    expect(bar()).toBe(null);
    await user.click(box(3209));
    await user.keyboard('{Shift>}');
    await user.click(box(3206));
    await user.keyboard('{/Shift}');
    expect(within(bar()!).getByText('4 selected')).toBeTruthy();
    expect(screen.getByRole('checkbox', { name: 'Select all orders on this page' }).getAttribute('aria-checked')).toBe('mixed');
    await press('Sort by Order');
    await press('Sort by Order');
    expect([3209, 3208, 3207, 3206].map((id) => box(id).getAttribute('aria-checked'))).toEqual(['true', 'true', 'true', 'true']);
    await press('Clear the selection');
    expect(box(3208).getAttribute('aria-checked')).toBe('false');
  });

  it('acts only on selected orders that the search shows', async () => {
    await render(DataTable01);
    await userEvent.click(box(3210));
    await userEvent.click(box(3209));
    await userEvent.type(screen.getByRole('searchbox'), 'jackson');
    expect(within(bar()!).getByText('1 selected')).toBeTruthy();
    await press('Set status');
    await userEvent.click(await screen.findByRole('menuitem', { name: 'Shipped' }));
    await userEvent.clear(screen.getByRole('searchbox'));
    expect(cells('Status').slice(0, 2)).toEqual(['Pending', 'Shipped']);
    expect(within(bar()!).getByText('2 selected')).toBeTruthy();
  });

  it.each(['Clear the selection', 'Archive'])('keeps the orders selected that the search hides: %s', async (name) => {
    await render(DataTable01);
    await userEvent.click(box(3210));
    await userEvent.click(box(3209));
    const search = screen.getByRole('searchbox');
    await userEvent.type(search, 'jackson');
    await press(name);
    expect(bar()).toBe(null);
    await userEvent.clear(search);
    expect(within(bar()!).getByText('1 selected')).toBeTruthy();
    expect(box(3210).getAttribute('aria-checked')).toBe('true');
  });

  it('shows every order of new data, also one that was archived', async () => {
    const { rerender } = await render(OrdersTable, { inputs: { data: orders } });
    await userEvent.click(box(3210));
    await press('Archive');
    expect(cells('Order')[0]).toBe('3209');
    await rerender({ inputs: { data: [...orders] } });
    await waitFor(() => expect(cells('Order')[0]).toBe('3210'));
  });

  it('archives the selected orders, and brings them back with Undo', async () => {
    await render(DataTable01);
    await userEvent.click(screen.getByRole('checkbox', { name: 'Select all orders on this page' }));
    await press('Archive');
    expect(screen.getByText('1–8 of 14')).toBeTruthy();
    expect(document.activeElement).toBe(screen.getByRole('region', { name: 'Orders' }));
    await userEvent.click(await screen.findByRole('button', { name: 'Undo' }));
    expect(screen.getByText('1–8 of 22')).toBeTruthy();
    expect(cells('Order')[0]).toBe('3210');
  });

  it('shows the page before when the last page is archived', async () => {
    await render(DataTable01);
    await press('Go to next page');
    await press('Go to next page');
    await userEvent.click(screen.getByRole('checkbox', { name: 'Select all orders on this page' }));
    await press('Archive');
    expect(screen.getByText('9–16 of 16')).toBeTruthy();
  });

  it('hides a column and moves another one', async () => {
    await render(DataTable01);
    expect(heads()).toEqual(['', 'Order', 'Customer', 'Status', 'Placed', 'Items', 'Total']);
    await press('View');
    await userEvent.click(await screen.findByRole('checkbox', { name: 'Show Items' }));
    await press('Move Total');
    await userEvent.click(await screen.findByRole('menuitem', { name: 'Move up' }));
    expect(heads()).toEqual(['', 'Order', 'Customer', 'Status', 'Placed', 'Total']);
    await press('Move Total');
    await userEvent.click(await screen.findByRole('menuitem', { name: 'Move up' }));
    expect(heads()).toEqual(['', 'Order', 'Customer', 'Status', 'Total', 'Placed']);
    expect(cells('Total')[0]).toBe('$184.00');
  });

  it('ties the name of a column to the checkbox of its own table when a page has two', async () => {
    await render(`<t0-data-table-01 /><t0-data-table-01 />`, { imports: [DataTable01] });
    const views = screen.getAllByRole('button', { name: 'View' });
    const label = async (view: HTMLElement) => {
      await userEvent.click(view);
      const open = document.getElementById(view.getAttribute('aria-controls')!)!;
      const name = await within(open).findByText<HTMLLabelElement>('Items');
      expect(name.control).toBe(within(open).getByRole('checkbox', { name: 'Show Items' }));
      return name.htmlFor;
    };
    expect(await label(views[0]!)).not.toBe(await label(views[1]!));
  });

  it('is agent-ready, also with the bar and the columns open', async () => {
    const { fixture } = await render(DataTable01);
    await fixture.whenStable();
    expect((await checkAgentReady(bridge, fixture, 'data-table-01')).failures).toEqual([]);
    await userEvent.click(box(3210));
    await press('View');
    await screen.findByRole('checkbox', { name: 'Show Items' });
    expect((await checkAgentReady(bridge, fixture, 'data-table-01')).failures).toEqual([]);
  });
});
