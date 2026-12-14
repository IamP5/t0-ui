// The variant demos of the table page, as a reader sees them: each table with its header, rows,
// footer and caption, the row menus of the actions demo opening from their triggers, the RTL demo
// in the language of its frame, and each demo clean through ui-sdk's bridge (K5).
import '../../../testing/jsdom';
import { type Type } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { render, screen, waitFor, within } from '@testing-library/angular';
import userEvent from '@testing-library/user-event';
import { settle } from '@ui-sdk/core/testing';
import { checkAgentReady, probeBridge } from '../../../../../registry/testing/agent';
import { PreviewLanguage } from '../../docs/preview/language';
import { TableActionsDemo } from './actions-demo';
import { TableFooterDemo } from './footer-demo';
import { TableReorderDemo } from './reorder-demo';
import { TableRtlDemo } from './rtl-demo';

// jsdom has no top layer, so an open popover counts as hidden unless a rule shows it, as
// projects/registry/test-setup.ts does for the registry's specs.
document.head.append(Object.assign(document.createElement('style'), { textContent: '[popover] { display: block !important }' }));

interface Drawn {
  readonly caption: string | null;
  readonly head: readonly string[];
  readonly body: readonly (readonly string[])[];
  readonly foot: readonly (readonly string[])[];
}

const cells = (row: Element): string[] => [...row.children].map((cell) => cell.textContent!.replace(/\s+/g, ' ').trim());

const drawn = (container: Element): Drawn => {
  const table = within(container as HTMLElement).getByRole('table');
  return {
    caption: table.querySelector('caption')?.textContent?.trim() ?? null,
    head: cells(table.querySelector('thead tr')!),
    body: [...table.querySelectorAll('tbody tr')].map(cells),
    foot: [...table.querySelectorAll('tfoot tr')].map(cells),
  };
};

// Each demo, what it draws, and whether it has a control an agent can use.
const DEMOS: readonly (readonly [key: string, demo: Type<unknown>, table: Drawn, usable: boolean])[] = [
  [
    'table-footer',
    TableFooterDemo,
    {
      caption: 'A list of your recent invoices.',
      head: ['Invoice', 'Status', 'Method', 'Amount'],
      body: [
        ['INV001', 'Paid', 'Credit Card', '$250.00'],
        ['INV002', 'Pending', 'PayPal', '$150.00'],
        ['INV003', 'Unpaid', 'Bank Transfer', '$350.00'],
      ],
      foot: [['Total', '$2,500.00']],
    },
    false,
  ],
  [
    'table-actions',
    TableActionsDemo,
    {
      caption: null,
      head: ['Product', 'Price', 'Actions'],
      body: [
        ['Wireless Mouse', '$29.99', ''],
        ['Mechanical Keyboard', '$129.99', ''],
        ['USB-C Hub', '$49.99', ''],
      ],
      foot: [],
    },
    true,
  ],
  [
    'table-reorder',
    TableReorderDemo,
    {
      caption: null,
      head: ['Customer', 'Amount', 'Remove'],
      body: [
        ['Acme', '$850', ''],
        ['Contoso', '$450', ''],
        ['Initech', '$300', ''],
        ['Lumen Labs', '$250', ''],
        ['Northwind', '$120', ''],
      ],
      foot: [],
    },
    true,
  ],
  [
    'table-rtl',
    TableRtlDemo,
    {
      caption: 'قائمة بفواتيرك الأخيرة.',
      head: ['الفاتورة', 'الحالة', 'الطريقة', 'المبلغ'],
      body: [
        ['INV001', 'مدفوع', 'بطاقة ائتمانية', '$250.00'],
        ['INV002', 'قيد الانتظار', 'PayPal', '$150.00'],
        ['INV003', 'غير مدفوع', 'تحويل بنكي', '$350.00'],
        ['INV004', 'مدفوع', 'بطاقة ائتمانية', '$450.00'],
        ['INV005', 'مدفوع', 'PayPal', '$550.00'],
        ['INV006', 'قيد الانتظار', 'تحويل بنكي', '$200.00'],
        ['INV007', 'غير مدفوع', 'بطاقة ائتمانية', '$300.00'],
      ],
      foot: [['المجموع', '$2,500.00']],
    },
    false,
  ],
];

describe('table variant demos', () => {
  it.each(DEMOS)('%s draws its table', async (_key, demo, table) => {
    const { container } = await render(demo);
    expect(drawn(container)).toEqual(table);
    expect(container.querySelector(':is([data-slot="table-container"], [data-slot="table-container"] > [t0AutoSize]) > table[data-slot="table"]')).toBeTruthy();
  });

  // One bridge for the file: it has no `destroy` and remembers what earlier tests removed.
  const bridge = probeBridge();

  it.each(DEMOS)('%s is agent-ready', async (key, demo, _table, usable) => {
    TestBed.resetTestingModule();
    const fixture = TestBed.createComponent(demo);
    fixture.detectChanges();
    await fixture.whenStable();
    try {
      const result = await checkAgentReady(bridge, fixture, key);
      expect(result.failures.join('\n')).toBe('');
      expect(result.entries > 0).toBe(usable);
    } finally {
      fixture.destroy();
    }
  });

  it('spans the footer total over the first three columns', async () => {
    const { container } = await render(TableFooterDemo);
    expect(container.querySelector('tfoot td')!.getAttribute('colspan')).toBe('3');
  });

  it.each(['Wireless Mouse', 'Mechanical Keyboard', 'USB-C Hub'])(
    'opens the menu of the %s row, marks Delete destructive, and Escape closes it',
    async (product) => {
      await render(TableActionsDemo);
      const user = userEvent.setup();
      const trigger = screen.getByRole('button', { name: `Open menu for ${product}` });
      await user.click(trigger);
      await settle();
      const menu = screen.getByRole('menu');
      expect(trigger.getAttribute('aria-expanded')).toBe('true');
      expect(within(menu).getAllByRole('menuitem').map((item) => item.textContent!.trim())).toEqual(['Edit', 'Duplicate', 'Delete']);
      expect(within(menu).getByRole('menuitem', { name: 'Delete' }).getAttribute('data-variant')).toBe('destructive');
      expect(trigger.closest('tr')!.className).toContain('has-aria-expanded:bg-muted/50');
      await user.keyboard('{Escape}');
      expect(screen.queryByRole('menu')).toBeNull();
      expect(trigger.getAttribute('aria-expanded')).toBe('false');
    },
  );

  it('sorts the reorder demo by a column, the other way on a second press, and says so on the header', async () => {
    const { container } = await render(TableReorderDemo);
    const user = userEvent.setup();
    const order = () => drawn(container).body.map(([customer]) => customer);
    const sorts = () => screen.getAllByRole('columnheader').map((head) => head.getAttribute('aria-sort'));
    expect(sorts()).toEqual(['ascending', 'none', null]);
    await user.click(screen.getByRole('button', { name: 'Amount' }));
    expect(order()).toEqual(['Northwind', 'Lumen Labs', 'Initech', 'Contoso', 'Acme']);
    expect(sorts()).toEqual(['none', 'ascending', null]);
    await user.click(screen.getByRole('button', { name: 'Amount' }));
    expect(order()).toEqual(['Acme', 'Contoso', 'Initech', 'Lumen Labs', 'Northwind']);
    expect(sorts()).toEqual(['none', 'descending', null]);
  });

  it('removes a row of the reorder demo, gives the focus to the next one, and restores it', async () => {
    const { container } = await render(TableReorderDemo);
    const user = userEvent.setup();
    const customers = () => drawn(container).body.map(([customer]) => customer);
    const restore = screen.getByRole('button', { name: 'Restore all' });
    expect(restore.getAttribute('aria-disabled')).toBe('true');
    screen.getByRole('button', { name: 'Remove Contoso' }).focus();
    await user.keyboard('{Enter}');
    expect(document.activeElement?.getAttribute('aria-label')).toBe('Remove Initech');
    await waitFor(() => expect(customers()).toEqual(['Acme', 'Initech', 'Lumen Labs', 'Northwind']));
    await user.click(restore);
    await waitFor(() => expect(customers()).toEqual(['Acme', 'Contoso', 'Initech', 'Lumen Labs', 'Northwind']));
  });

  it('draws the RTL demo right to left in Arabic', async () => {
    const { container } = await render(TableRtlDemo);
    expect(container.querySelector('[data-slot="table-container"]')!.getAttribute('dir')).toBe('rtl');
  });

  it('draws the RTL demo in the language of the frame around it, and follows a new choice', async () => {
    const preview = new PreviewLanguage();
    preview.language.set('he');
    const { container, fixture } = await render(TableRtlDemo, { providers: [{ provide: PreviewLanguage, useValue: preview }] });
    const root = container.querySelector('[data-slot="table-container"]')!;
    expect(root.getAttribute('dir')).toBe('rtl');
    expect(drawn(container).head).toEqual(['חשבונית', 'סטטוס', 'שיטה', 'סכום']);

    preview.language.set('en');
    fixture.detectChanges();
    expect(root.getAttribute('dir')).toBe('ltr');
    expect(drawn(container).caption).toBe('A list of your recent invoices.');
    expect(drawn(container).foot).toEqual([['Total', '$2,500.00']]);
  });
});
