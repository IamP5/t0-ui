// The data table guide, as a reader uses what it builds: the demo sorts its email column both ways,
// filters it, hides and shows a column, selects one row and every row, and opens a row's actions; the
// RTL demo follows the language of its frame; the basic table of the guide's first steps draws its
// data; the reusable header, pagination and column toggle work on a table of 25 rows; and each demo
// is clean through ui-sdk's bridge (K5).
import '../../../testing/jsdom';
import { Component, type Type } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { FlexRender, createColumnHelper, flexRenderComponent, injectTable } from '@tanstack/angular-table';
import { render, screen, within } from '@testing-library/angular';
import userEvent from '@testing-library/user-event';
import { settle } from '@ui-sdk/core/testing';
import { checkAgentReady, probeBridge } from '../../../../../registry/testing/agent';
import { PreviewLanguage } from '../../docs/preview/language';
import { PaymentsPage } from './basic/payments-page';
import { type Payment } from './columns';
import { DataTableColumnHeader } from './data-table-column-header';
import { features, type DataTableFeatures } from './data-table-features';
import { DataTablePagination } from './data-table-pagination';
import { DataTableViewOptions } from './data-table-view-options';
import { DataTableDemoDemo } from './demo-demo';
import { DataTableRtlDemo } from './rtl-demo';

// jsdom has no top layer, so an open popover counts as hidden unless a rule shows it.
document.head.append(Object.assign(document.createElement('style'), { textContent: '[popover] { display: block !important }' }));

const EMAILS = ['ken99@example.com', 'Abe45@example.com', 'Monserrat44@example.com', 'Silas22@example.com', 'carmella@example.com'];

const bodyRows = (): HTMLElement[] => within(screen.getAllByRole('rowgroup')[1]!).getAllByRole('row');
const column = (index: number): string[] => bodyRows().map((row) => within(row).getAllByRole('cell')[index]!.textContent!.trim());
const headers = (): string[] => screen.getAllByRole('columnheader').map((header) => header.textContent!.trim());
const selection = (): string => screen.getByText(/row\(s\) selected|محدد/).textContent!.replace(/\s+/g, ' ').trim();

const openMenu = async (name: string) => {
  const user = userEvent.setup();
  await user.click(screen.getByRole('button', { name }));
  await settle();
  return { user, menu: screen.getByRole('menu') };
};

describe('data table demo', () => {
  it('draws the five payments with their status, email and amount in dollars', async () => {
    await render(DataTableDemoDemo);
    expect(headers()).toEqual(['', 'Status', 'Email', 'Amount', '']);
    expect(column(1)).toEqual(['success', 'success', 'processing', 'success', 'failed']);
    expect(column(2)).toEqual(EMAILS);
    expect(column(3)).toEqual(['$316.00', '$242.00', '$837.00', '$874.00', '$721.00']);
    expect(selection()).toBe('0 of 5 row(s) selected.');
  });

  it('sorts by email ascending, then descending', async () => {
    const user = userEvent.setup();
    await render(DataTableDemoDemo);
    await user.click(screen.getByRole('button', { name: 'Email' }));
    expect(column(2)).toEqual(['Abe45@example.com', 'carmella@example.com', 'ken99@example.com', 'Monserrat44@example.com', 'Silas22@example.com']);
    await user.click(screen.getByRole('button', { name: 'Email' }));
    expect(column(2)).toEqual(['Silas22@example.com', 'Monserrat44@example.com', 'ken99@example.com', 'carmella@example.com', 'Abe45@example.com']);
  });

  it('filters the rows by email, and says so when none is left', async () => {
    const user = userEvent.setup();
    await render(DataTableDemoDemo);
    const filter = screen.getByPlaceholderText('Filter emails...');
    await user.type(filter, 'ken');
    expect(column(2)).toEqual(['ken99@example.com']);
    await user.type(filter, 'zzz');
    expect(column(0)).toEqual(['No results.']);
    await user.clear(filter);
    expect(column(2)).toEqual(EMAILS);
  });

  it('selects one row, then every row from the header', async () => {
    const user = userEvent.setup();
    await render(DataTableDemoDemo);
    const all = screen.getByRole('checkbox', { name: 'Select all' });
    await user.click(screen.getByRole('checkbox', { name: 'Select ken99@example.com' }));
    expect(bodyRows()[0]!.getAttribute('data-state')).toBe('selected');
    expect(all.getAttribute('aria-checked')).toBe('mixed');
    expect(selection()).toBe('1 of 5 row(s) selected.');
    await user.click(all);
    expect(all.getAttribute('aria-checked')).toBe('true');
    expect(bodyRows().every((row) => row.getAttribute('data-state') === 'selected')).toBe(true);
    expect(selection()).toBe('5 of 5 row(s) selected.');
  });

  it('hides a column from the Columns menu and shows it again', async () => {
    await render(DataTableDemoDemo);
    const { user, menu } = await openMenu('Columns');
    const rows = within(menu).getAllByRole('menuitemcheckbox');
    expect(rows.map((row) => row.textContent!.trim())).toEqual(['status', 'email', 'amount']);
    await user.click(rows[0]!);
    expect(headers()).toEqual(['', 'Email', 'Amount', '']);
    await user.click(within(screen.getByRole('menu')).getByRole('menuitemcheckbox', { name: 'status' }));
    expect(headers()).toEqual(['', 'Status', 'Email', 'Amount', '']);
  });

  it("opens a row's actions, and copies the payment ID", async () => {
    await render(DataTableDemoDemo);
    // user-event puts its own clipboard on the navigator when it is set up, so spy on that one.
    const { user, menu } = await openMenu('Open menu for carmella@example.com');
    const writeText = vi.spyOn(navigator.clipboard, 'writeText');
    expect(within(menu).getAllByRole('menuitem').map((item) => item.textContent!.trim())).toEqual([
      'Copy payment ID',
      'View customer',
      'View payment details',
    ]);
    await user.click(within(menu).getByRole('menuitem', { name: 'Copy payment ID' }));
    expect(writeText).toHaveBeenCalledWith('bhqecj4p');
  });

  it('keeps Previous and Next disabled, as five rows fit one page of ten', async () => {
    await render(DataTableDemoDemo);
    expect(screen.getByRole('button', { name: 'Previous' })).toHaveProperty('disabled', true);
    expect(screen.getByRole('button', { name: 'Next' })).toHaveProperty('disabled', true);
  });
});

describe('data table RTL demo', () => {
  it('draws right to left in Arabic with no frame around it', async () => {
    const { container } = await render(DataTableRtlDemo);
    expect(container.querySelector('div')!.getAttribute('dir')).toBe('rtl');
    expect(headers()).toEqual(['', 'الحالة', 'البريد الإلكتروني', 'المبلغ', '']);
    expect(column(1)).toEqual(['ناجح', 'ناجح', 'قيد المعالجة', 'ناجح', 'فشل']);
    expect(screen.getByPlaceholderText('تصفية البريد الإلكتروني...')).toBeTruthy();
  });

  it('follows the language the frame chooses', async () => {
    const preview = new PreviewLanguage();
    preview.language.set('he');
    const { container, fixture } = await render(DataTableRtlDemo, { providers: [{ provide: PreviewLanguage, useValue: preview }] });
    expect(headers()).toEqual(['', 'סטטוס', 'אימייל', 'סכום', '']);
    preview.language.set('en');
    fixture.detectChanges();
    await fixture.whenStable();
    expect(container.querySelector('div')!.getAttribute('dir')).toBe('ltr');
    expect(headers()).toEqual(['', 'Status', 'Email', 'Amount', '']);
    expect(column(3)[0]).toBe('$316.00');
    expect(screen.getByRole('button', { name: 'Previous' })).toBeTruthy();
  });

  it('sorts, filters and selects in Arabic', async () => {
    const user = userEvent.setup();
    await render(DataTableRtlDemo);
    await user.click(screen.getByRole('button', { name: 'ترتيب حسب البريد الإلكتروني' }));
    expect(column(2)[0]).toBe('Abe45@example.com');
    await user.type(screen.getByPlaceholderText('تصفية البريد الإلكتروني...'), 'silas');
    expect(column(2)).toEqual(['Silas22@example.com']);
    await user.click(screen.getByRole('checkbox', { name: 'تحديد الكل' }));
    expect(selection()).toBe('1 من 1 صف(وف) محدد.');
  });
});

describe('the basic table of the first steps', () => {
  it('draws each payment with the plain values of its columns', async () => {
    await render(PaymentsPage);
    expect(headers()).toEqual(['Status', 'Email', 'Amount']);
    expect(column(1)).toEqual(['m@example.com', 'example@gmail.com']);
    expect(column(2)).toEqual(['100', '125']);
  });
});

// The reusable components, on a table with enough rows to page through.
const columnHelper = createColumnHelper<DataTableFeatures, Payment>();
const reusableColumns = columnHelper.columns([
  columnHelper.accessor('email', {
    header: ({ column }) => flexRenderComponent(DataTableColumnHeader<Payment, string>, { inputs: { column, title: 'Email' } }),
  }),
  columnHelper.accessor('amount', { header: 'Amount' }),
]);
const manyPayments: Payment[] = Array.from({ length: 25 }, (_, index) => ({
  id: `p${index}`,
  amount: index,
  status: 'success',
  email: `user${String(index).padStart(2, '0')}@example.com`,
}));

@Component({
  imports: [FlexRender, DataTablePagination, DataTableViewOptions],
  template: `
    <app-data-table-view-options [table]="table" />
    <table>
      <thead>
        <tr>
          @for (header of table.getHeaderGroups()[0]!.headers; track header.id) {
            <th><ng-container *flexRenderHeader="header; let value">{{ value }}</ng-container></th>
          }
        </tr>
      </thead>
      <tbody>
        @for (row of table.getRowModel().rows; track row.id) {
          <tr>
            @for (cell of row.getVisibleCells(); track cell.id) {
              <td><ng-container *flexRenderCell="cell; let value">{{ value }}</ng-container></td>
            }
          </tr>
        }
      </tbody>
    </table>
    <app-data-table-pagination [table]="table" />
  `,
})
class ReusableHost {
  protected readonly table = injectTable(() => ({ features, columns: reusableColumns, data: manyPayments }));
}

describe('the reusable components', () => {
  it('pages forward and back, to the last page and the first', async () => {
    const user = userEvent.setup();
    await render(ReusableHost);
    expect(screen.getByText(/^Page/).textContent!.trim()).toBe('Page 1 of 3');
    expect(column(0)[0]).toBe('user00@example.com');
    await user.click(screen.getByRole('button', { name: 'Go to next page' }));
    expect(screen.getByText(/^Page/).textContent!.trim()).toBe('Page 2 of 3');
    expect(column(0)[0]).toBe('user10@example.com');
    await user.click(screen.getByRole('button', { name: 'Go to previous page' }));
    expect(column(0)[0]).toBe('user00@example.com');
    await user.click(screen.getByRole('button', { name: 'Go to last page' }));
    expect(column(0)).toEqual(['user20@example.com', 'user21@example.com', 'user22@example.com', 'user23@example.com', 'user24@example.com']);
    expect(screen.getByRole('button', { name: 'Go to next page' })).toHaveProperty('disabled', true);
    await user.click(screen.getByRole('button', { name: 'Go to first page' }));
    expect(screen.getByText(/^Page/).textContent!.trim()).toBe('Page 1 of 3');
  });

  it('changes the page size from the select', async () => {
    const user = userEvent.setup();
    await render(ReusableHost);
    await user.click(screen.getByRole('combobox', { name: 'Rows per page' }));
    await settle();
    await user.click(screen.getByRole('option', { name: '25' }));
    await settle();
    expect(screen.getByText(/^Page/).textContent!.trim()).toBe('Page 1 of 1');
    expect(column(0)).toHaveLength(25);
  });

  it('sorts and hides a column from its header menu', async () => {
    await render(ReusableHost);
    let { user, menu } = await openMenu('Email');
    await user.click(within(menu).getByRole('menuitem', { name: 'Desc' }));
    expect(column(0)[0]).toBe('user24@example.com');
    ({ user, menu } = await openMenu('Email'));
    await user.click(within(menu).getByRole('menuitem', { name: 'Asc' }));
    expect(column(0)[0]).toBe('user00@example.com');
    ({ user, menu } = await openMenu('Email'));
    await user.click(within(menu).getByRole('menuitem', { name: 'Hide' }));
    expect(headers()).toEqual(['Amount']);
  });

  it('toggles the columns that hold data from the view options', async () => {
    await render(ReusableHost);
    const { user, menu } = await openMenu('View');
    expect(within(menu).getAllByRole('menuitemcheckbox').map((row) => row.textContent!.trim())).toEqual(['email', 'amount']);
    await user.click(within(menu).getByRole('menuitemcheckbox', { name: 'amount' }));
    expect(headers()).toEqual(['Email']);
  });
});

describe('data table demos through the bridge', () => {
  // One bridge for the file: it has no `destroy` and remembers what earlier tests removed.
  const bridge = probeBridge();

  it.each([
    ['data-table-demo', DataTableDemoDemo],
    ['data-table-rtl', DataTableRtlDemo],
  ] as const satisfies readonly (readonly [string, Type<unknown>])[])('%s is agent-ready', async (key, demo) => {
    TestBed.resetTestingModule();
    const fixture = TestBed.createComponent<unknown>(demo);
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
