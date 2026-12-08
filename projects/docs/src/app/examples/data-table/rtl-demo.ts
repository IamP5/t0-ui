import { Component } from '@angular/core';
import { LucideArrowUpDown, LucideChevronDown, LucideEllipsis } from '@lucide/angular';
import {
  FlexRender,
  createColumnHelper,
  injectFlexRenderContext,
  injectTable,
  type CellContext,
  type HeaderContext,
} from '@tanstack/angular-table';
import { Button } from '@/components/ui/button/button';
import { Checkbox } from '@/components/ui/checkbox/checkbox';
import {
  Menu,
  MenuCheckboxItem,
  MenuContent,
  MenuGroup,
  MenuGroupLabel,
  MenuItem,
  MenuSeparator,
  MenuTrigger,
} from '@/components/ui/dropdown-menu/dropdown-menu';
import { Input } from '@/components/ui/input/input';
import { Table, TableBody, TableCell, TableContainer, TableHead, TableHeader, TableRow } from '@/components/ui/table/table';
import { PopupLazy } from '@/lib/popup';
import { injectTranslation, type Translations } from '../../docs/preview/language';
import { type Payment } from './columns';
import { features, type DataTableFeatures } from './data-table-features';

const translations: Translations<{
  filterEmails: string;
  columns: string;
  status: string;
  email: string;
  sortByEmail: string;
  amount: string;
  actions: string;
  copyPaymentId: string;
  viewCustomer: string;
  viewPaymentDetails: string;
  selectAll: string;
  selectRow: string;
  openMenu: string;
  noResults: string;
  rowsSelected: string;
  rowsSelectedSuffix: string;
  previous: string;
  next: string;
  success: string;
  processing: string;
  failed: string;
  pending: string;
}> = {
  en: {
    dir: 'ltr',
    locale: 'en-US',
    values: {
      filterEmails: 'Filter emails...',
      columns: 'Columns',
      status: 'Status',
      email: 'Email',
      sortByEmail: 'Sort by email',
      amount: 'Amount',
      actions: 'Actions',
      copyPaymentId: 'Copy payment ID',
      viewCustomer: 'View customer',
      viewPaymentDetails: 'View payment details',
      selectAll: 'Select all',
      selectRow: 'Select',
      openMenu: 'Open menu for',
      noResults: 'No results.',
      rowsSelected: 'of',
      rowsSelectedSuffix: 'row(s) selected.',
      previous: 'Previous',
      next: 'Next',
      success: 'Success',
      processing: 'Processing',
      failed: 'Failed',
      pending: 'Pending',
    },
  },
  ar: {
    dir: 'rtl',
    locale: 'ar-SA',
    values: {
      filterEmails: 'تصفية البريد الإلكتروني...',
      columns: 'الأعمدة',
      status: 'الحالة',
      email: 'البريد الإلكتروني',
      sortByEmail: 'ترتيب حسب البريد الإلكتروني',
      amount: 'المبلغ',
      actions: 'الإجراءات',
      copyPaymentId: 'نسخ معرف الدفع',
      viewCustomer: 'عرض العميل',
      viewPaymentDetails: 'عرض تفاصيل الدفع',
      selectAll: 'تحديد الكل',
      selectRow: 'تحديد الصف',
      openMenu: 'فتح القائمة',
      noResults: 'لا توجد نتائج.',
      rowsSelected: 'من',
      rowsSelectedSuffix: 'صف(وف) محدد.',
      previous: 'السابق',
      next: 'التالي',
      success: 'ناجح',
      processing: 'قيد المعالجة',
      failed: 'فشل',
      pending: 'قيد الانتظار',
    },
  },
  he: {
    dir: 'rtl',
    locale: 'ar-SA',
    values: {
      filterEmails: 'סנן אימיילים...',
      columns: 'עמודות',
      status: 'סטטוס',
      email: 'אימייל',
      sortByEmail: 'מיין לפי אימייל',
      amount: 'סכום',
      actions: 'פעולות',
      copyPaymentId: 'העתק מזהה תשלום',
      viewCustomer: 'צפה בלקוח',
      viewPaymentDetails: 'צפה בפרטי תשלום',
      selectAll: 'בחר הכל',
      selectRow: 'בחר שורה',
      openMenu: 'פתח תפריט',
      noResults: 'אין תוצאות.',
      rowsSelected: 'מתוך',
      rowsSelectedSuffix: 'שורות נבחרו.',
      previous: 'הקודם',
      next: 'הבא',
      success: 'הצליח',
      processing: 'מעבד',
      failed: 'נכשל',
      pending: 'ממתין',
    },
  },
};

type PaymentHeader = HeaderContext<DataTableFeatures, Payment, unknown>;
type PaymentCell = CellContext<DataTableFeatures, Payment, unknown>;

@Component({
  selector: 'rtl-payment-select-all-header',
  imports: [Checkbox],
  template: `
    <button
      t0Checkbox
      [attr.aria-label]="t().selectAll"
      [checked]="table.getIsAllPageRowsSelected() || (table.getIsSomePageRowsSelected() && 'indeterminate')"
      (checkedChange)="table.toggleAllPageRowsSelected($event === true)"
    ></button>
  `,
})
class SelectAllHeader {
  protected readonly t = injectTranslation(translations).t;
  protected readonly table = injectFlexRenderContext<PaymentHeader>().table;
}

@Component({
  selector: 'rtl-payment-select-row-cell',
  imports: [Checkbox],
  template: `
    <button
      t0Checkbox
      [attr.aria-label]="t().selectRow + ' ' + row.original.email"
      [checked]="row.getIsSelected()"
      (checkedChange)="row.toggleSelected($event === true)"
    ></button>
  `,
})
class SelectRowCell {
  protected readonly t = injectTranslation(translations).t;
  protected readonly row = injectFlexRenderContext<PaymentCell>().row;
}

@Component({
  selector: 'rtl-payment-status-header',
  template: `{{ t().status }}`,
})
class StatusHeader {
  protected readonly t = injectTranslation(translations).t;
}

@Component({
  selector: 'rtl-payment-status-cell',
  template: `<div class="capitalize">{{ t()[row.original.status] }}</div>`,
})
class StatusCell {
  protected readonly t = injectTranslation(translations).t;
  protected readonly row = injectFlexRenderContext<PaymentCell>().row;
}

@Component({
  selector: 'rtl-payment-email-header',
  imports: [Button, LucideArrowUpDown],
  template: `
    <button
      t0Button
      variant="ghost"
      [attr.aria-label]="t().sortByEmail"
      (click)="column.toggleSorting(column.getIsSorted() === 'asc')"
    >
      {{ t().email }}
      <svg lucideArrowUpDown />
    </button>
  `,
})
class EmailHeader {
  protected readonly t = injectTranslation(translations).t;
  protected readonly column = injectFlexRenderContext<PaymentHeader>().column;
}

@Component({
  selector: 'rtl-payment-email-cell',
  template: `<div class="lowercase">{{ row.original.email }}</div>`,
})
class EmailCell {
  protected readonly row = injectFlexRenderContext<PaymentCell>().row;
}

@Component({
  selector: 'rtl-payment-amount-header',
  template: `<div class="text-start">{{ t().amount }}</div>`,
})
class AmountHeader {
  protected readonly t = injectTranslation(translations).t;
}

@Component({
  selector: 'rtl-payment-amount-cell',
  template: `<div class="text-start font-medium">{{ formatted() }}</div>`,
})
class AmountCell {
  readonly #locale = injectTranslation(translations).locale;
  readonly #amount = injectFlexRenderContext<PaymentCell>().row.original.amount;

  protected formatted(): string {
    return new Intl.NumberFormat(this.#locale(), { style: 'currency', currency: 'USD' }).format(this.#amount);
  }
}

@Component({
  selector: 'rtl-payment-row-actions',
  imports: [Menu, MenuTrigger, MenuContent, MenuGroup, MenuGroupLabel, MenuItem, MenuSeparator, PopupLazy, LucideEllipsis],
  template: `
    <ng-container t0Menu>
      <button t0MenuTrigger variant="ghost" size="icon-xs" [attr.aria-label]="t().openMenu + ' ' + payment.email">
        <svg lucideEllipsis />
      </button>
      <div t0MenuContent align="end" class="w-40" [attr.data-lang]="dir() === 'rtl' ? language() : null">
        <ng-container *t0PopupLazy>
          <div t0MenuGroup>
            <div t0MenuGroupLabel>{{ t().actions }}</div>
            <div t0MenuItem (select)="copyId()">{{ t().copyPaymentId }}</div>
          </div>
          <div t0MenuSeparator></div>
          <div t0MenuGroup>
            <div t0MenuItem>{{ t().viewCustomer }}</div>
            <div t0MenuItem>{{ t().viewPaymentDetails }}</div>
          </div>
        </ng-container>
      </div>
    </ng-container>
  `,
})
class RowActions {
  readonly #translation = injectTranslation(translations);

  protected readonly t = this.#translation.t;
  protected readonly dir = this.#translation.dir;
  protected readonly language = this.#translation.language;
  protected readonly payment = injectFlexRenderContext<PaymentCell>().row.original;

  protected copyId(): void {
    void navigator.clipboard.writeText(this.payment.id);
  }
}

const columnHelper = createColumnHelper<DataTableFeatures, Payment>();

const columns = columnHelper.columns([
  columnHelper.display({
    id: 'select',
    header: () => SelectAllHeader,
    cell: () => SelectRowCell,
    enableSorting: false,
    enableHiding: false,
  }),
  columnHelper.accessor('status', {
    header: () => StatusHeader,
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

const data: Payment[] = [
  { id: 'm5gr84i9', amount: 316, status: 'success', email: 'ken99@example.com' },
  { id: '3u1reuv4', amount: 242, status: 'success', email: 'Abe45@example.com' },
  { id: 'derv1ws0', amount: 837, status: 'processing', email: 'Monserrat44@example.com' },
  { id: '5kma53ae', amount: 874, status: 'success', email: 'Silas22@example.com' },
  { id: 'bhqecj4p', amount: 721, status: 'failed', email: 'carmella@example.com' },
];

@Component({
  selector: 'docs-data-table-rtl-demo',
  imports: [
    FlexRender,
    Button,
    Input,
    Menu,
    MenuCheckboxItem,
    MenuContent,
    MenuGroup,
    MenuTrigger,
    PopupLazy,
    LucideChevronDown,
    Table,
    TableBody,
    TableCell,
    TableContainer,
    TableHead,
    TableHeader,
    TableRow,
  ],
  template: `
    <div class="w-full" [attr.dir]="dir()">
      <div class="flex items-center gap-2 py-4">
        <input
          t0Input
          class="max-w-sm"
          [placeholder]="t().filterEmails"
          [attr.aria-label]="t().filterEmails"
          [value]="$any(table.getColumn('email')?.getFilterValue()) ?? ''"
          (valueChange)="table.getColumn('email')?.setFilterValue($event)"
        />
        <ng-container t0Menu>
          <button t0MenuTrigger variant="outline" class="ms-auto">
            {{ t().columns }}
            <svg lucideChevronDown />
          </button>
          <div t0MenuContent align="end" [attr.data-lang]="dir() === 'rtl' ? language() : null">
            <ng-container *t0PopupLazy>
              <div t0MenuGroup>
                @for (column of table.getAllColumns(); track column.id) {
                  @if (column.getCanHide()) {
                    <div
                      t0MenuCheckboxItem
                      class="capitalize"
                      [value]="column.id"
                      [checked]="column.getIsVisible()"
                      (checkedChange)="column.toggleVisibility($event)"
                    >
                      {{ column.id }}
                    </div>
                  }
                }
              </div>
            </ng-container>
          </div>
        </ng-container>
      </div>
      <div class="overflow-hidden rounded-md border">
        <div t0TableContainer>
          <table t0Table>
            <thead t0TableHeader>
              @for (headerGroup of table.getHeaderGroups(); track headerGroup.id) {
                <tr t0TableRow>
                  @for (header of headerGroup.headers; track header.id) {
                    <th t0TableHead>
                      @if (!header.isPlaceholder) {
                        <ng-container *flexRenderHeader="header; let value">{{ value }}</ng-container>
                      }
                    </th>
                  }
                </tr>
              }
            </thead>
            <tbody t0TableBody>
              @for (row of table.getRowModel().rows; track row.id) {
                <tr t0TableRow [attr.data-state]="row.getIsSelected() ? 'selected' : null">
                  @for (cell of row.getVisibleCells(); track cell.id) {
                    <td t0TableCell>
                      <ng-container *flexRenderCell="cell; let value">{{ value }}</ng-container>
                    </td>
                  }
                </tr>
              } @empty {
                <tr t0TableRow>
                  <td t0TableCell class="h-24 text-center" [attr.colspan]="columns.length">{{ t().noResults }}</td>
                </tr>
              }
            </tbody>
          </table>
        </div>
      </div>
      <div class="flex items-center justify-end gap-2 py-4">
        <div class="flex-1 text-sm text-muted-foreground">
          {{ table.getFilteredSelectedRowModel().rows.length }} {{ t().rowsSelected }}
          {{ table.getFilteredRowModel().rows.length }} {{ t().rowsSelectedSuffix }}
        </div>
        <div class="flex gap-2">
          <button t0Button variant="outline" size="sm" [disabled]="!table.getCanPreviousPage()" (click)="table.previousPage()">
            {{ t().previous }}
          </button>
          <button t0Button variant="outline" size="sm" [disabled]="!table.getCanNextPage()" (click)="table.nextPage()">
            {{ t().next }}
          </button>
        </div>
      </div>
    </div>
  `,
})
export class DataTableRtlDemo {
  readonly #translation = injectTranslation(translations);

  protected readonly t = this.#translation.t;
  protected readonly dir = this.#translation.dir;
  protected readonly language = this.#translation.language;
  protected readonly columns = columns;
  protected readonly table = injectTable(() => ({ features, columns, data }));
}
