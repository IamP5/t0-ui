import { render, screen, within } from '@testing-library/angular';
import {
  Table,
  TableBody,
  TableCaption,
  TableCell,
  TableContainer,
  TableFooter,
  TableHead,
  TableHeader,
  TableRow,
} from './table';

const imports = [
  Table,
  TableBody,
  TableCaption,
  TableCell,
  TableContainer,
  TableFooter,
  TableHead,
  TableHeader,
  TableRow,
];

const invoices = `
  <div t0TableContainer data-testid="container">
    <table t0Table>
      <caption t0TableCaption>Recent invoices</caption>
      <thead t0TableHeader data-testid="header">
        <tr t0TableRow>
          <th t0TableHead>Invoice</th>
          <th t0TableHead>Amount</th>
        </tr>
      </thead>
      <tbody t0TableBody data-testid="body">
        <tr t0TableRow>
          <td t0TableCell>INV001</td>
          <td t0TableCell>$250.00</td>
        </tr>
        <tr t0TableRow data-state="selected">
          <td t0TableCell>INV002</td>
          <td t0TableCell>$150.00</td>
        </tr>
      </tbody>
      <tfoot t0TableFooter data-testid="footer">
        <tr t0TableRow>
          <td t0TableCell>Total</td>
          <td t0TableCell>$400.00</td>
        </tr>
      </tfoot>
    </table>
  </div>`;

describe('Table', () => {
  it('is a table that its caption names, with a header row, body rows and a footer row', async () => {
    await render(invoices, { imports });
    const table = screen.getByRole('table', { name: 'Recent invoices' });
    expect(within(table).getAllByRole('columnheader').map((cell) => cell.textContent)).toEqual([
      'Invoice',
      'Amount',
    ]);
    expect(within(table).getAllByRole('row')).toHaveLength(4);
    expect(within(table).getAllByRole('cell').map((cell) => cell.textContent)).toEqual([
      'INV001',
      '$250.00',
      'INV002',
      '$150.00',
      'Total',
      '$400.00',
    ]);
  });

  it('gives every part its data-slot', async () => {
    await render(invoices, { imports });
    const table = screen.getByRole('table');
    expect(screen.getByTestId('container')).toHaveAttribute('data-slot', 'table-container');
    expect(table).toHaveAttribute('data-slot', 'table');
    expect(screen.getByText('Recent invoices')).toHaveAttribute('data-slot', 'table-caption');
    expect(screen.getByTestId('header')).toHaveAttribute('data-slot', 'table-header');
    expect(screen.getByTestId('body')).toHaveAttribute('data-slot', 'table-body');
    expect(screen.getByTestId('footer')).toHaveAttribute('data-slot', 'table-footer');
    for (const row of within(table).getAllByRole('row')) {
      expect(row).toHaveAttribute('data-slot', 'table-row');
    }
    for (const head of within(table).getAllByRole('columnheader')) {
      expect(head).toHaveAttribute('data-slot', 'table-head');
    }
    for (const cell of within(table).getAllByRole('cell')) {
      expect(cell).toHaveAttribute('data-slot', 'table-cell');
    }
  });

  it('scrolls a wide table inside its container, not the page', async () => {
    await render(invoices, { imports });
    const container = screen.getByTestId('container');
    expect(container).toHaveClass('overflow-x-auto');
    expect(container).toContainElement(screen.getByRole('table'));
  });

  it('keeps the attributes a row is given, so a selected row can be styled', async () => {
    await render(invoices, { imports });
    const selected = screen.getByRole('row', { name: /INV002/ });
    expect(selected).toHaveAttribute('data-state', 'selected');
    expect(selected).toHaveClass('data-[state=selected]:bg-muted');
  });

  it('lets a user class win over the class it replaces', async () => {
    await render(
      `<table t0Table class="text-base">
         <tbody t0TableBody>
           <tr t0TableRow><td t0TableCell class="p-4 text-right">$250.00</td></tr>
         </tbody>
       </table>`,
      { imports },
    );
    expect(screen.getByRole('table')).toHaveClass('text-base');
    expect(screen.getByRole('table')).not.toHaveClass('text-sm');
    expect(screen.getByRole('cell')).toHaveClass('p-4', 'text-right');
    expect(screen.getByRole('cell')).not.toHaveClass('p-2');
  });

  it('does nothing on an element that is not the part of a table it styles', async () => {
    await render(`<div t0TableRow data-testid="row">Not a row</div>`, { imports });
    expect(screen.getByTestId('row')).not.toHaveAttribute('data-slot');
  });
});
