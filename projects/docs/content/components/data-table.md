---
title: Data Table
description: Powerful table and datagrids built using TanStack Table.
links:
  doc: https://tanstack.com/table/latest/docs/framework/angular/angular-table
---

::preview name="data-table-demo" align="start" previewClass="items-start h-auto px-4 md:px-8" hideCode

## Introduction

Every data table or datagrid I've created has been unique. They all behave differently, have specific sorting and filtering requirements, and work with different data sources.

It doesn't make sense to combine all of these variations into a single component. If we do that, we'll lose the flexibility that [headless UI](https://tanstack.com/table/latest/docs/overview#what-is-headless-ui) provides.

So instead of a data-table component, I thought it would be more helpful to provide a guide on how to build your own.

We'll start with the basic `t0Table` component and build a complex data table from scratch.

:::callout class="mt-4"
**Tip:** If you find yourself using the same table in multiple places in your app, you can always extract it into a reusable component.
:::

## Table of Contents

This guide will show you how to use [TanStack Table](https://tanstack.com/table) and the `t0Table` component to build your own custom data table. We'll cover the following topics:

- [Set up Table Features](#set-up-table-features)
- [Basic Table](#basic-table)
- [Row Actions](#row-actions)
- [Pagination](#pagination)
- [Sorting](#sorting)
- [Filtering](#filtering)
- [Visibility](#visibility)
- [Row Selection](#row-selection)
- [Reusable Components](#reusable-components)

## Installation

1. Add the table component to your project:

```bash
npx shadcn@4.24.1 add @t0/table
```

2. Add the `@tanstack/angular-table` dependency. This guide uses **TanStack Table v9**:

```bash
npm install @tanstack/angular-table
```

## Prerequisites

We are going to build a table to show recent payments. Here's what our data looks like:

```ts showLineNumbers
export type Payment = {
  id: string;
  amount: number;
  status: 'pending' | 'processing' | 'success' | 'failed';
  email: string;
};

export const payments: Payment[] = [
  {
    id: '728ed52f',
    amount: 100,
    status: 'pending',
    email: 'm@example.com',
  },
  {
    id: '489e1d42',
    amount: 125,
    status: 'processing',
    email: 'example@gmail.com',
  },
  // ...
];
```

## Project Structure

Start by creating the following file structure:

```txt
src/app
└── payments
    ├── columns.ts
    ├── data-table-features.ts
    ├── data-table.ts
    ├── payments.ts
    └── payments-page.ts
```

I'm using a standalone Angular app here, but this works in any Angular 19 or newer app.

- `columns.ts` will contain our column definitions, and the small components that draw a header or a cell.
- `data-table-features.ts` will contain the shared `features` object that tells TanStack Table which behavior to enable.
- `data-table.ts` will contain our `DataTable` component.
- `payments.ts` will contain our data.
- `payments-page.ts` is where we'll get the data and render our table.

## Set up Table Features

TanStack Table v9 is feature-based: you opt into the behavior you want, such as sorting, filtering and pagination, by declaring it with `tableFeatures()`. Anything you don't list is tree-shaken out of your bundle. That includes the built-in filter and sort functions: register the ones your columns rely on under `filterFns` and `sortFns` (our email filter uses `includesString`, and string columns sort with `text` / `alphanumeric`).

```ts showLineNumbers title="src/app/payments/data-table-features.ts"
import {
  columnFilteringFeature,
  columnVisibilityFeature,
  createFilteredRowModel,
  createPaginatedRowModel,
  createSortedRowModel,
  filterFn_includesString,
  rowPaginationFeature,
  rowSelectionFeature,
  rowSortingFeature,
  sortFn_alphanumeric,
  sortFn_text,
  tableFeatures,
} from '@tanstack/angular-table';

// Declare the features this table uses. Anything you don't
// register is tree-shaken out of the bundle.
export const features = tableFeatures({
  columnFilteringFeature,
  columnVisibilityFeature,
  rowPaginationFeature,
  rowSelectionFeature,
  rowSortingFeature,
  filteredRowModel: createFilteredRowModel(),
  paginatedRowModel: createPaginatedRowModel(),
  sortedRowModel: createSortedRowModel(),
  filterFns: { includesString: filterFn_includesString },
  sortFns: { alphanumeric: sortFn_alphanumeric, text: sortFn_text },
});

// Pass this as the first generic argument to `ColumnDef`, `Column`, `Table`,
// and `Row` so each type knows which feature APIs are available.
export type DataTableFeatures = typeof features;
```

:::callout class="mt-4"
**Note:** The core row model is always included, so you never register it yourself. Row models for optional features are created with `create*RowModel()` and registered on the features object. There are no `get*RowModel` table options.
:::

## Basic Table

Let's start by building a basic table.

:::steps

### Column Definitions

First, we'll define our columns.

```ts showLineNumbers title="src/app/payments/columns.ts" {1-2,12-13,15-25}
import { createColumnHelper } from '@tanstack/angular-table';
import { type DataTableFeatures } from './data-table-features';

// This type is used to define the shape of our data.
export type Payment = {
  id: string;
  amount: number;
  status: 'pending' | 'processing' | 'success' | 'failed';
  email: string;
};

// Use `accessor` for data columns and `display` for columns without one.
const columnHelper = createColumnHelper<DataTableFeatures, Payment>();

export const columns = columnHelper.columns([
  columnHelper.accessor('status', {
    header: 'Status',
  }),
  columnHelper.accessor('email', {
    header: 'Email',
  }),
  columnHelper.accessor('amount', {
    header: 'Amount',
  }),
]);
```

:::callout class="mt-4"
**Note:** Columns are where you define the core of what your table will look like. They define the data that will be displayed, how it will be formatted, sorted and filtered.
:::

### `DataTable` component

Next, we'll create a `DataTable` component to render our table.

```angular-ts showLineNumbers title="src/app/payments/data-table.ts"
import { Component, input } from '@angular/core';
import { FlexRender, injectTable, type ColumnDef, type RowData } from '@tanstack/angular-table';
import { Table, TableBody, TableCell, TableContainer, TableHead, TableHeader, TableRow } from '@/components/ui/table/table';
import { features, type DataTableFeatures } from './data-table-features';

@Component({
  selector: 'app-data-table',
  imports: [FlexRender, Table, TableBody, TableCell, TableContainer, TableHead, TableHeader, TableRow],
  template: `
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
                <td t0TableCell class="h-24 text-center" [attr.colspan]="columns().length">No results.</td>
              </tr>
            }
          </tbody>
        </table>
      </div>
    </div>
  `,
})
export class DataTable<TData extends RowData> {
  readonly columns = input.required<ColumnDef<DataTableFeatures, TData>[]>();
  readonly data = input.required<TData[]>();

  protected readonly table = injectTable(() => ({
    features,
    columns: this.columns(),
    data: this.data(),
  }));
}
```

:::callout
**Tip:** If you find yourself using `DataTable` in multiple places, this is the component you could make reusable by extracting it to `components/ui/data-table.ts`.

`<app-data-table [columns]="columns" [data]="data" />`
:::

:::callout class="mt-4"
**`injectTable` and `FlexRender`:** `injectTable` creates the table in an injection context and reruns its options function when a signal it reads changes, here the `columns` and `data` inputs. The table keeps its own state, such as sorting, filters and selection, in signals, so the template draws again when that state changes. `*flexRenderHeader` and `*flexRenderCell` come from `FlexRender`: they pick the header or cell definition and its context for you. A definition can return a string, a number, an Angular component class or `flexRenderComponent(Component, { inputs })`, and a component it renders reads its context with `injectFlexRenderContext()`.
:::

### Render the table

Finally, we'll render our table in our page component.

```angular-ts showLineNumbers title="src/app/payments/payments-page.ts" {10}
import { Component } from '@angular/core';
import { columns, type Payment } from './columns';
import { DataTable } from './data-table';
import { payments } from './payments';

@Component({
  imports: [DataTable],
  template: `
    <div class="container mx-auto py-10">
      <app-data-table [columns]="columns" [data]="data" />
    </div>
  `,
})
export class PaymentsPage {
  protected readonly columns = columns;
  // Fetch data from your API here.
  protected readonly data: Payment[] = payments;
}
```

:::

## Cell Formatting

Let's format the amount cell to display the dollar amount. We'll also align the cell to the right.

:::steps

### Update columns definition

A header or a cell that needs markup returns a component. The cell component reads its row with `injectFlexRenderContext()`. Update the `header` and `cell` definitions for amount as follows:

```angular-ts showLineNumbers title="src/app/payments/columns.ts" {1-19,23-26}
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

// ...

  columnHelper.accessor('amount', {
    header: () => AmountHeader,
    cell: () => AmountCell,
  }),
```

`PaymentCell` is the context type of a cell of our table:

```ts
type PaymentCell = CellContext<DataTableFeatures, Payment, unknown>;
```

You can use the same approach to format other cells and headers.

:::

## Row Actions

Let's add row actions to our table. We'll use the dropdown menu parts for this.

:::steps

### Update columns definition

Update our columns definition to add a new `actions` column. The `actions` cell returns a `RowActions` component that holds a menu.

```angular-ts showLineNumbers title="src/app/payments/columns.ts" {1,5-14,18-48,52-56}
import { LucideArrowUpDown, LucideEllipsis } from '@lucide/angular';

// ...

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

// ...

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

// ...

  columnHelper.display({
    id: 'actions',
    enableHiding: false,
    cell: () => RowActions,
  }),
```

You can access the row data using `row.original` in the cell's context. Use this to handle actions for your row eg. use the `id` to make a DELETE call to your API. Each trigger is named for its row, so a screen reader or an agent can tell the menus apart.

:::

## Pagination

Next, we'll add pagination to our table.

:::steps

### Pagination is already enabled

Because our features object includes `rowPaginationFeature` and `createPaginatedRowModel()`, the table automatically paginates rows into pages of 10. There's nothing to add to `injectTable`. See the [pagination docs](https://tanstack.com/table/latest/docs/framework/angular/guide/pagination) for more information on customizing page size and implementing manual pagination.

### Add pagination controls

We can add pagination controls to our table using the `t0Button` part and the `table.previousPage()`, `table.nextPage()` API methods. Import `Button` from `@/components/ui/button/button` and add it to the component's `imports`.

```angular-ts showLineNumbers title="src/app/payments/data-table.ts" {3-10}
      <div class="flex items-center justify-end space-x-2 py-4">
        <!-- ... -->
        <div class="space-x-2">
          <button t0Button variant="outline" size="sm" [disabled]="!table.getCanPreviousPage()" (click)="table.previousPage()">
            Previous
          </button>
          <button t0Button variant="outline" size="sm" [disabled]="!table.getCanNextPage()" (click)="table.nextPage()">
            Next
          </button>
        </div>
      </div>
```

See [Reusable Components](#reusable-components) section for a more advanced pagination component.

:::

## Sorting

Let's make the email column sortable.

The `rowSortingFeature` and sorted row model are already registered in our features object, and the table keeps its sorting state itself.

:::steps

### Read the sorting state

There is nothing to add to `DataTable`. `injectTable` keeps the sorting state in a signal, and `table.getRowModel()` in the template reads it, so the rows draw again in their new order. Read the state with `table.atoms.sorting.get()`. To own it, for example to keep it in the URL, pass `state.sorting` and `onSortingChange` to `injectTable`, as the [table state docs](https://tanstack.com/table/latest/docs/framework/angular/guide/table-state) show.

### Make header cell sortable

We can now update the `email` header cell to add sorting controls.

```angular-ts showLineNumbers title="src/app/payments/columns.ts" {1-13,18}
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

// ...

  columnHelper.accessor('email', {
    header: () => EmailHeader,
    cell: () => EmailCell,
  }),
```

`PaymentHeader` is the context type of a header of our table, `HeaderContext<DataTableFeatures, Payment, unknown>`. This will automatically sort the table (asc and desc) when the user toggles on the header cell.

:::

## Filtering

Let's add a search input to filter emails in our table.

The `columnFilteringFeature` and filtered row model are already part of our features object, so we only need to render an input that reads and writes the filter.

:::steps

### Update `DataTable`

Import `Input` from `@/components/ui/input/input`, add it to the component's `imports`, and add the input above the table.

```angular-ts showLineNumbers title="src/app/payments/data-table.ts" {3-10}
    <div class="w-full">
      <div class="flex items-center py-4">
        <input
          t0Input
          placeholder="Filter emails..."
          aria-label="Filter emails"
          class="max-w-sm"
          [value]="$any(table.getColumn('email')?.getFilterValue()) ?? ''"
          (valueChange)="table.getColumn('email')?.setFilterValue($event)"
        />
```

Filtering is now enabled for the `email` column. You can add filters to other columns as well. See the [filtering docs](https://tanstack.com/table/latest/docs/framework/angular/guide/column-filtering) for more information on customizing filters.

:::

## Visibility

Adding column visibility is fairly simple using the `@tanstack/angular-table` visibility API.

:::steps

### Update `DataTable`

Add a menu next to the filter input. Each column that can hide gets a checkbox item.

```angular-ts showLineNumbers title="src/app/payments/data-table.ts" {1,5-11,15-39}
import { LucideChevronDown } from '@lucide/angular';

// ...

import {
  Menu,
  MenuCheckboxItem,
  MenuContent,
  MenuGroup,
  MenuTrigger,
} from '@/components/ui/dropdown-menu/dropdown-menu';

// ...

        <ng-container t0Menu>
          <button t0MenuTrigger variant="outline" class="ml-auto">
            Columns
            <svg lucideChevronDown />
          </button>
          <div t0MenuContent align="end" class="w-44">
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
```

This adds a dropdown menu that you can use to toggle column visibility.

:::

## Row Selection

Next, we're going to add row selection to our table.

:::steps

### Update column definitions

```angular-ts showLineNumbers title="src/app/payments/columns.ts" {1-31,35-41}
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

// ...

  columnHelper.display({
    id: 'select',
    header: () => SelectAllHeader,
    cell: () => SelectRowCell,
    enableSorting: false,
    enableHiding: false,
  }),
```

A checkbox has no `indeterminate` input: pass `'indeterminate'` as `checked` when some rows of the page are selected.

### Update `DataTable`

The table keeps the selection state itself, and the basic table already marks a selected row:

```angular-html
<tr t0TableRow [attr.data-state]="row.getIsSelected() ? 'selected' : null">
```

This adds a checkbox to each row and a checkbox in the header to select all rows.

### Show selected rows

You can show the number of selected rows using the `table.getFilteredSelectedRowModel()` API.

```angular-html
<div class="flex-1 text-sm text-muted-foreground">
  {{ table.getFilteredSelectedRowModel().rows.length }} of
  {{ table.getFilteredRowModel().rows.length }} row(s) selected.
</div>
```

:::

## Reusable Components

Here are some components you can use to build your data tables. They are adapted from the [Tasks](https://ui.shadcn.com/examples/tasks) demo of shadcn/ui, and they take the `DataTableFeatures` type of the features object we set up in [Set up Table Features](#set-up-table-features), so every component knows which feature APIs the table has.

### Column header

Make any column header sortable and hideable.

```angular-ts showLineNumbers title="components/data-table-column-header.ts"
import { Component, input } from '@angular/core';
import { LucideArrowDown, LucideArrowUp, LucideChevronsUpDown, LucideEyeOff } from '@lucide/angular';
import { type CellData, type Column, type RowData } from '@tanstack/angular-table';
import type { ClassValue } from 'clsx';
import { Menu, MenuContent, MenuItem, MenuSeparator, MenuTrigger } from '@/components/ui/dropdown-menu/dropdown-menu';
import { PopupLazy } from '@/lib/popup';
import { cn } from '@/lib/utils';
import { type DataTableFeatures } from './data-table-features';

@Component({
  selector: 'app-data-table-column-header',
  imports: [Menu, MenuContent, MenuItem, MenuSeparator, MenuTrigger, PopupLazy, LucideArrowDown, LucideArrowUp, LucideChevronsUpDown, LucideEyeOff],
  template: `
    @if (!column().getCanSort()) {
      <div [class]="cn(userClass())">{{ title() }}</div>
    } @else {
      <div [class]="cn('flex items-center gap-2', userClass())">
        <ng-container t0Menu>
          <button t0MenuTrigger variant="ghost" size="sm" class="-ml-3 h-8">
            <span>{{ title() }}</span>
            @switch (column().getIsSorted()) {
              @case ('desc') {
                <svg lucideArrowDown />
              }
              @case ('asc') {
                <svg lucideArrowUp />
              }
              @default {
                <svg lucideChevronsUpDown />
              }
            }
          </button>
          <div t0MenuContent align="start">
            <ng-container *t0PopupLazy>
              <div t0MenuItem (select)="column().toggleSorting(false)"><svg lucideArrowUp /> Asc</div>
              <div t0MenuItem (select)="column().toggleSorting(true)"><svg lucideArrowDown /> Desc</div>
              <div t0MenuSeparator></div>
              <div t0MenuItem (select)="column().toggleVisibility(false)"><svg lucideEyeOff /> Hide</div>
            </ng-container>
          </div>
        </ng-container>
      </div>
    }
  `,
})
export class DataTableColumnHeader<TData extends RowData, TValue extends CellData> {
  readonly column = input.required<Column<DataTableFeatures, TData, TValue>>();
  readonly title = input.required<string>();
  readonly userClass = input<ClassValue>('', { alias: 'class' });

  protected readonly cn = cn;
}
```

```ts showLineNumbers {3}
const columns = columnHelper.columns([
  columnHelper.accessor('email', {
    header: ({ column }) => flexRenderComponent(DataTableColumnHeader<Payment, string>, { inputs: { column, title: 'Email' } }),
  }),
  // ...
]);
```

`DataTableColumnHeader<Payment, string>` names the row and value types of the column, so `flexRenderComponent` can check the inputs.

### Pagination

Add pagination controls to your table including page size and selection count.

```angular-ts showLineNumbers title="components/data-table-pagination.ts"
import { Component, input } from '@angular/core';
import { LucideChevronLeft, LucideChevronRight, LucideChevronsLeft, LucideChevronsRight } from '@lucide/angular';
import { type RowData, type Table } from '@tanstack/angular-table';
import { Button } from '@/components/ui/button/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select/select';
import { type DataTableFeatures } from './data-table-features';

@Component({
  selector: 'app-data-table-pagination',
  imports: [
    Button,
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
    LucideChevronLeft,
    LucideChevronRight,
    LucideChevronsLeft,
    LucideChevronsRight,
  ],
  template: `
    <div class="flex items-center justify-between px-2">
      <div class="flex-1 text-sm text-muted-foreground">
        {{ table().getFilteredSelectedRowModel().rows.length }} of
        {{ table().getFilteredRowModel().rows.length }} row(s) selected.
      </div>
      <div class="flex items-center space-x-6 lg:space-x-8">
        <div class="flex items-center space-x-2">
          <p class="text-sm font-medium">Rows per page</p>
          <ng-container
            t0Select
            [value]="table().atoms.pagination.get().pageSize"
            (valueChange)="table().setPageSize(+$any($event))"
          >
            <button t0SelectTrigger aria-label="Rows per page" class="h-8 w-[70px]">
              <span t0SelectValue></span>
            </button>
            <div t0SelectContent side="top">
              @for (pageSize of pageSizes; track pageSize) {
                <div t0SelectItem [value]="pageSize">{{ pageSize }}</div>
              }
            </div>
          </ng-container>
        </div>
        <div class="flex w-[100px] items-center justify-center text-sm font-medium">
          Page {{ table().atoms.pagination.get().pageIndex + 1 }} of {{ table().getPageCount() }}
        </div>
        <div class="flex items-center space-x-2">
          <button
            t0Button
            variant="outline"
            size="icon"
            class="hidden size-8 lg:flex"
            aria-label="Go to first page"
            [disabled]="!table().getCanPreviousPage()"
            (click)="table().setPageIndex(0)"
          >
            <svg lucideChevronsLeft />
          </button>
          <button
            t0Button
            variant="outline"
            size="icon"
            class="size-8"
            aria-label="Go to previous page"
            [disabled]="!table().getCanPreviousPage()"
            (click)="table().previousPage()"
          >
            <svg lucideChevronLeft />
          </button>
          <button
            t0Button
            variant="outline"
            size="icon"
            class="size-8"
            aria-label="Go to next page"
            [disabled]="!table().getCanNextPage()"
            (click)="table().nextPage()"
          >
            <svg lucideChevronRight />
          </button>
          <button
            t0Button
            variant="outline"
            size="icon"
            class="hidden size-8 lg:flex"
            aria-label="Go to last page"
            [disabled]="!table().getCanNextPage()"
            (click)="table().setPageIndex(table().getPageCount() - 1)"
          >
            <svg lucideChevronsRight />
          </button>
        </div>
      </div>
    </div>
  `,
})
export class DataTablePagination<TData extends RowData> {
  readonly table = input.required<Table<DataTableFeatures, TData>>();

  protected readonly pageSizes = [10, 20, 25, 30, 40, 50];
}
```

```angular-html
<app-data-table-pagination [table]="table" />
```

### Column toggle

A component to toggle column visibility.

```angular-ts showLineNumbers title="components/data-table-view-options.ts"
import { Component, input } from '@angular/core';
import { LucideSettings2 } from '@lucide/angular';
import { type RowData, type Table } from '@tanstack/angular-table';
import {
  Menu,
  MenuCheckboxItem,
  MenuContent,
  MenuGroup,
  MenuGroupLabel,
  MenuSeparator,
  MenuTrigger,
} from '@/components/ui/dropdown-menu/dropdown-menu';
import { PopupLazy } from '@/lib/popup';
import { type DataTableFeatures } from './data-table-features';

@Component({
  selector: 'app-data-table-view-options',
  imports: [Menu, MenuCheckboxItem, MenuContent, MenuGroup, MenuGroupLabel, MenuSeparator, MenuTrigger, PopupLazy, LucideSettings2],
  template: `
    <ng-container t0Menu>
      <button t0MenuTrigger variant="outline" size="sm" class="ml-auto hidden h-8 lg:flex">
        <svg lucideSettings2 />
        View
      </button>
      <div t0MenuContent align="end" class="w-[150px]">
        <ng-container *t0PopupLazy>
          <div t0MenuGroup>
            <div t0MenuGroupLabel>Toggle columns</div>
          </div>
          <div t0MenuSeparator></div>
          @for (column of table().getAllColumns(); track column.id) {
            @if (column.accessorFn !== undefined && column.getCanHide()) {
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
        </ng-container>
      </div>
    </ng-container>
  `,
})
export class DataTableViewOptions<TData extends RowData> {
  readonly table = input.required<Table<DataTableFeatures, TData>>();
}
```

```angular-html
<app-data-table-view-options [table]="table" />
```

## RTL

To enable RTL support in t0-ui, see the [RTL configuration guide](/docs/rtl).

::preview name="data-table-rtl" direction="rtl" previewClass="items-start h-auto px-4 md:px-8" hideCode
