import { Component, computed, signal } from '@angular/core';
import { LucideArrowUp, LucideX } from '@lucide/angular';
import { AutoSize } from '@/lib/auto-size';
import { Flip, FlipItem } from '@/lib/flip';
import { Presence, presenceList } from '@/lib/presence';
import { Button } from '@/components/ui/button/button';
import { Table, TableBody, TableCell, TableContainer, TableHead, TableHeader, TableRow } from '@/components/ui/table/table';

interface Invoice {
  readonly id: string;
  readonly customer: string;
  readonly amount: number;
}

const INVOICES: readonly Invoice[] = [
  { id: 'INV001', customer: 'Lumen Labs', amount: 250 },
  { id: 'INV002', customer: 'Acme', amount: 850 },
  { id: 'INV003', customer: 'Northwind', amount: 120 },
  { id: 'INV004', customer: 'Contoso', amount: 450 },
  { id: 'INV005', customer: 'Initech', amount: 300 },
];

type Column = 'customer' | 'amount';

@Component({
  selector: 'docs-table-reorder-demo',
  imports: [
    AutoSize,
    Button,
    Flip,
    FlipItem,
    LucideArrowUp,
    LucideX,
    Presence,
    Table,
    TableBody,
    TableCell,
    TableContainer,
    TableHead,
    TableHeader,
    TableRow,
  ],
  template: `
    <div class="flex w-full max-w-lg flex-col items-center gap-4">
      <div t0TableContainer>
        <!-- The height runs on the spring of the rows, so the last row is never cut off. -->
        <div
          t0AutoSize
          class="motion-morph flow-root overflow-clip [--motion-duration:var(--motion-duration-spatial)] [--motion-ease:var(--motion-ease-spatial)]"
        >
          <!-- Separate borders belong to the cells, so a line moves with its row. -->
          <table t0Table aria-label="Invoices" class="border-separate border-spacing-0">
            <thead t0TableHeader>
              <tr t0TableRow class="*:border-b">
                @for (column of columns; track column.key) {
                  <th t0TableHead [attr.aria-sort]="sorted(column.key)" class="group/head w-1/2">
                    <button t0Button variant="link" size="sm" class="border-0 px-0 text-inherit" (action)="sort(column.key)">
                      {{ column.label }}
                      <svg
                        lucideArrowUp
                        class="motion-follow [--motion-duration:var(--motion-duration-effects)] [--motion-ease:var(--motion-ease-effects)] group-aria-[sort=descending]/head:[--motion-rotate:180deg] group-aria-[sort=none]/head:opacity-40"
                      />
                    </button>
                  </th>
                }
                <th t0TableHead><span class="sr-only">Remove</span></th>
              </tr>
            </thead>
            <tbody t0TableBody t0Flip>
              @for (row of rows(); track row.item.id) {
                <tr
                  t0TableRow
                  class="not-has-aria-expanded:bg-background *:border-b last:*:border-b-0 transition-[background-color,opacity] data-ending-style:opacity-0 data-starting-style:opacity-0"
                  [t0FlipItem]="row.item.id"
                  [t0Presence]="row.present"
                  [presenceEnter]="row.added"
                  (exited)="row.done()"
                >
                  <td t0TableCell class="font-medium">{{ row.item.customer }}</td>
                  <td t0TableCell class="tabular-nums">{{ '$' + row.item.amount }}</td>
                  <td t0TableCell>
                    <button t0Button variant="ghost" size="icon-sm" [aria-label]="'Remove ' + row.item.customer" (action)="remove(row.item.id)">
                      <svg lucideX />
                    </button>
                  </td>
                </tr>
              }
            </tbody>
          </table>
        </div>
      </div>
      <button t0Button variant="outline" size="sm" [disabled]="!removed().size" focusableWhenDisabled (action)="removed.set(none)">
        Restore all
      </button>
    </div>
  `,
})
export class TableReorderDemo {
  protected readonly columns: readonly { readonly key: Column; readonly label: string }[] = [
    { key: 'customer', label: 'Customer' },
    { key: 'amount', label: 'Amount' },
  ];
  protected readonly none: ReadonlySet<string> = new Set();
  protected readonly removed = signal(this.none);
  protected readonly order = signal<{ readonly column: Column; readonly down: boolean }>({ column: 'customer', down: false });

  private readonly invoices = computed(() => {
    const { column, down } = this.order();
    return INVOICES.filter(({ id }) => !this.removed().has(id)).sort(
      (a, b) => (down ? -1 : 1) * (column === 'amount' ? a.amount - b.amount : a.customer.localeCompare(b.customer)),
    );
  });
  // The rows of the table and the ones that are still leaving it.
  protected readonly rows = presenceList(this.invoices, ({ id }) => id);

  protected sorted(column: Column): 'ascending' | 'descending' | 'none' {
    const order = this.order();
    return order.column !== column ? 'none' : order.down ? 'descending' : 'ascending';
  }

  protected sort(column: Column): void {
    this.order.update((order) => ({ column, down: order.column === column && !order.down }));
  }

  protected remove(id: string): void {
    this.removed.update((removed) => new Set([...removed, id]));
  }
}
