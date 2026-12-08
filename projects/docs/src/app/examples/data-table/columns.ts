import { Component } from '@angular/core';
import { LucideArrowUpDown, LucideEllipsis } from '@lucide/angular';
import {
  createColumnHelper,
  injectFlexRenderContext,
  type CellContext,
  type HeaderContext,
} from '@tanstack/angular-table';
import { Button } from '@/components/ui/button/button';
import { Checkbox } from '@/components/ui/checkbox/checkbox';
import {
  Menu,
  MenuContent,
  MenuGroup,
  MenuGroupLabel,
  MenuItem,
  MenuSeparator,
  MenuTrigger,
} from '@/components/ui/dropdown-menu/dropdown-menu';
import { PopupLazy } from '@/lib/popup';
import { type DataTableFeatures } from './data-table-features';

// This type is used to define the shape of our data.
export type Payment = {
  id: string;
  amount: number;
  status: 'pending' | 'processing' | 'success' | 'failed';
  email: string;
};

type PaymentHeader = HeaderContext<DataTableFeatures, Payment, unknown>;
type PaymentCell = CellContext<DataTableFeatures, Payment, unknown>;

@Component({
  selector: 'payment-select-all-header',
  imports: [Checkbox],
  template: `
    <button
      t0Checkbox
      aria-label="Select all"
      [checked]="table.getIsAllPageRowsSelected() || (table.getIsSomePageRowsSelected() && 'indeterminate')"
      (checkedChange)="table.toggleAllPageRowsSelected($event === true)"
    ></button>
  `,
})
export class SelectAllHeader {
  protected readonly table = injectFlexRenderContext<PaymentHeader>().table;
}

@Component({
  selector: 'payment-select-row-cell',
  imports: [Checkbox],
  template: `
    <button
      t0Checkbox
      [attr.aria-label]="'Select ' + row.original.email"
      [checked]="row.getIsSelected()"
      (checkedChange)="row.toggleSelected($event === true)"
    ></button>
  `,
})
export class SelectRowCell {
  protected readonly row = injectFlexRenderContext<PaymentCell>().row;
}

@Component({
  selector: 'payment-status-cell',
  template: `<div class="capitalize">{{ row.original.status }}</div>`,
})
export class StatusCell {
  protected readonly row = injectFlexRenderContext<PaymentCell>().row;
}

@Component({
  selector: 'payment-email-header',
  imports: [Button, LucideArrowUpDown],
  template: `
    <button t0Button variant="ghost" (click)="column.toggleSorting(column.getIsSorted() === 'asc')">
      Email
      <svg lucideArrowUpDown />
    </button>
  `,
})
export class EmailHeader {
  protected readonly column = injectFlexRenderContext<PaymentHeader>().column;
}

@Component({
  selector: 'payment-email-cell',
  template: `<div class="lowercase">{{ row.original.email }}</div>`,
})
export class EmailCell {
  protected readonly row = injectFlexRenderContext<PaymentCell>().row;
}

@Component({
  selector: 'payment-amount-header',
  template: `<div class="text-right">Amount</div>`,
})
export class AmountHeader {}

@Component({
  selector: 'payment-amount-cell',
  template: `<div class="text-right font-medium">{{ formatted }}</div>`,
})
export class AmountCell {
  readonly #amount = injectFlexRenderContext<PaymentCell>().row.original.amount;

  // Format the amount as a dollar amount.
  protected readonly formatted = new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
  }).format(this.#amount);
}

@Component({
  selector: 'payment-row-actions',
  imports: [Menu, MenuTrigger, MenuContent, MenuGroup, MenuGroupLabel, MenuItem, MenuSeparator, PopupLazy, LucideEllipsis],
  template: `
    <ng-container t0Menu>
      <button t0MenuTrigger variant="ghost" size="icon-xs" [attr.aria-label]="'Open menu for ' + payment.email">
        <svg lucideEllipsis />
      </button>
      <div t0MenuContent align="end" class="w-44">
        <ng-container *t0PopupLazy>
          <div t0MenuGroup>
            <div t0MenuGroupLabel>Actions</div>
            <div t0MenuItem (select)="copyId()">Copy payment ID</div>
          </div>
          <div t0MenuSeparator></div>
          <div t0MenuGroup>
            <div t0MenuItem>View customer</div>
            <div t0MenuItem>View payment details</div>
          </div>
        </ng-container>
      </div>
    </ng-container>
  `,
})
export class RowActions {
  protected readonly payment = injectFlexRenderContext<PaymentCell>().row.original;

  protected copyId(): void {
    void navigator.clipboard.writeText(this.payment.id);
  }
}

// Use `accessor` for data columns and `display` for columns without one.
const columnHelper = createColumnHelper<DataTableFeatures, Payment>();

export const columns = columnHelper.columns([
  columnHelper.display({
    id: 'select',
    header: () => SelectAllHeader,
    cell: () => SelectRowCell,
    enableSorting: false,
    enableHiding: false,
  }),
  columnHelper.accessor('status', {
    header: 'Status',
    cell: () => StatusCell,
  }),
  columnHelper.accessor('email', {
    header: () => EmailHeader,
    cell: () => EmailCell,
  }),
  columnHelper.accessor('amount', {
    header: () => AmountHeader,
    cell: () => AmountCell,
  }),
  columnHelper.display({
    id: 'actions',
    enableHiding: false,
    cell: () => RowActions,
  }),
]);
