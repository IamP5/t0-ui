---
title: Table
description: A responsive table component.
---

::preview name="table" previewClass="h-[30rem]"

## Installation

:::code-tabs

:::tab value="cli" label="Command"

```bash
npx shadcn@4.24.1 add @t0/table
```

:::

:::tab value="manual" label="Manual"

:::steps

::step Install the following dependencies:

```bash
npm install clsx tailwind-merge
```

::step Copy and paste the following code into your project.

::source name="table" title="components/ui/table/table.ts"

::step Update the import paths to match your project setup.

:::

:::

:::

## Usage

```ts showLineNumbers
import {
  Table,
  TableBody,
  TableCaption,
  TableCell,
  TableContainer,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table/table';
```

```angular-html showLineNumbers
<div t0TableContainer>
  <table t0Table>
    <caption t0TableCaption>A list of your recent invoices.</caption>
    <thead t0TableHeader>
      <tr t0TableRow>
        <th t0TableHead class="w-[100px]">Invoice</th>
        <th t0TableHead>Status</th>
        <th t0TableHead>Method</th>
        <th t0TableHead class="text-right">Amount</th>
      </tr>
    </thead>
    <tbody t0TableBody>
      <tr t0TableRow>
        <td t0TableCell class="font-medium">INV001</td>
        <td t0TableCell>Paid</td>
        <td t0TableCell>Credit Card</td>
        <td t0TableCell class="text-right">$250.00</td>
      </tr>
    </tbody>
  </table>
</div>
```

## Composition

Use the following composition to build a table:

```text
div t0TableContainer
└── table t0Table
    ├── caption t0TableCaption
    ├── thead t0TableHeader
    │   └── tr t0TableRow
    │       ├── th t0TableHead
    │       ├── th t0TableHead
    │       ├── th t0TableHead
    │       └── th t0TableHead
    ├── tbody t0TableBody
    │   ├── tr t0TableRow
    │   │   ├── td t0TableCell
    │   │   ├── td t0TableCell
    │   │   ├── td t0TableCell
    │   │   └── td t0TableCell
    │   └── tr t0TableRow
    │       ├── td t0TableCell
    │       ├── td t0TableCell
    │       ├── td t0TableCell
    │       └── td t0TableCell
    └── tfoot t0TableFooter
```

## Footer

Put `t0TableFooter` on a `<tfoot>` element to add a footer to the table.

::preview name="table-footer"

## Actions

A table showing actions for each row using a `t0Menu` dropdown menu.

::preview name="table-actions"

## Data Table

You can use the table parts to build more complex data tables. Keep the rows, the sort order, the filter and the page in signals of your component, and draw the visible rows with `@for`, to create tables with sorting, filtering and pagination.

See the [Data Table](/docs/components/data-table) documentation for more information.

You can also see an example of a data table in the [Tasks](/examples/tasks) demo.

## Reorder

Sort the table by a column, or remove a row. `t0Flip` from `@/lib/flip` on the `<tbody>` and `t0FlipItem` on each row make the rows glide to their new places. `presenceList` and `t0Presence` from `@/lib/presence` keep a removed row until it has faded out, and move the focus to the next one. Set `aria-sort` on the header cell, so a screen reader says the order.

Add them with the CLI:

```bash
npx shadcn@4.24.1 add @t0/flip @t0/presence @t0/auto-size
```

A row that glides passes over the others, so give it `bg-background`. Its line goes with it when the table has `border-separate border-spacing-0` and the cells have the border. `t0AutoSize` around the table, inside the container, lets the height follow the rows.

::preview name="table-reorder" previewClass="h-auto"

With reduced motion the rows are in their new places at once, and a removed row still fades.

## RTL

To enable RTL support in t0-ui, see the [RTL configuration guide](/docs/rtl).

::preview name="table-rtl" direction="rtl" previewClass="h-auto"

## API Reference

Each part is a directive that goes on the native table element its selector names, and does nothing on any other element. Each takes a `class` input, merged over its own classes.

| Directive          | Element                      | `data-slot`       |
| ------------------ | ---------------------------- | ----------------- |
| `t0TableContainer` | any element, usually `<div>` | `table-container` |
| `t0Table`          | `<table>`                    | `table`           |
| `t0TableHeader`    | `<thead>`                    | `table-header`    |
| `t0TableBody`      | `<tbody>`                    | `table-body`      |
| `t0TableFooter`    | `<tfoot>`                    | `table-footer`    |
| `t0TableRow`       | `<tr>`                       | `table-row`       |
| `t0TableHead`      | `<th>`                       | `table-head`      |
| `t0TableCell`      | `<td>`                       | `table-cell`      |
| `t0TableCaption`   | `<caption>`                  | `table-caption`   |

### TableContainer

shadcn's `Table` renders a `<div data-slot="table-container">` around its `<table>`. A directive cannot add an element around its host, so here you write that `<div>` yourself and put `t0TableContainer` on it. It lets a wide table scroll inside the container instead of the page.

### TableRow

Set `data-state="selected"` on a `<tr t0TableRow>` to show it as selected. A row also takes the muted background under the pointer, and while a control in it, such as a menu trigger, is expanded.

The table has no behavior of its own. For sorting, selection or paging, put t0 controls such as `t0Checkbox` and `t0Button` in the cells and keep the state in your component.
