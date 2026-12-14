---
title: Tree Table
description: A table whose rows open to show the rows inside them.
---

::preview name="tree-table" previewClass="h-120"

## Installation

:::code-tabs

:::tab value="cli" label="Command"

```bash
npx shadcn@4.24.1 add @t0/tree-table
```

:::

:::tab value="manual" label="Manual"

:::steps

::step Install the following dependencies:

```bash
npm install @lucide/angular @ui-sdk/angular@0.1.0-beta.25 @ui-sdk/core@0.1.0-beta.25 clsx tailwind-merge
```

::step Install the required t0-ui dependencies:

```bash
npx shadcn@4.24.1 add @t0/presence
```

::step Copy and paste the following code into your project.

::source name="tree-table" title="components/ui/tree-table/tree-table.ts"

::step Update the import paths to match your project setup.

:::

:::

:::

The header, the body and the footer are the ones of [Table](/docs/components/table), which you add beside it:

```bash
npx shadcn@4.24.1 add @t0/table
```

## Usage

```ts
import { TableBody, TableContainer, TableHead, TableHeader, TableRow } from '@/components/ui/table/table';
import {
  TreeTable,
  TreeTableCell,
  TreeTableRow,
  TreeTableToggle,
  type TreeTableItem,
} from '@/components/ui/tree-table/tree-table';

interface Team extends TreeTableItem {
  name: string;
  people: number;
  children?: readonly Team[];
}

readonly teams: readonly Team[] = [
  {
    value: 'design',
    name: 'Design',
    people: 8,
    children: [
      { value: 'brand', name: 'Brand', people: 3 },
      { value: 'research', name: 'Research', people: 5 },
    ],
  },
  { value: 'finance', name: 'Finance', people: 6 },
];
```

```angular-html
<div t0TableContainer>
  <table t0TreeTable class="table-fixed" #table="t0TreeTable" aria-label="Teams" [items]="teams">
    <thead t0TableHeader>
      <tr t0TableRow>
        <th t0TableHead>Team</th>
        <th t0TableHead class="w-24">People</th>
      </tr>
    </thead>
    <tbody t0TableBody>
      @for (row of table.rows(); track row.item.value) {
        <tr t0TreeTableRow [value]="row.item.value" [present]="row.present" [presenceEnter]="row.added" (exited)="row.done()">
          <td t0TreeTableCell><span t0TreeTableToggle></span>{{ row.item.name }}</td>
          <td t0TreeTableCell>{{ row.item.people }}</td>
        </tr>
      }
    </tbody>
  </table>
</div>
```

Each `value` is unique in the table. An item with `children` is a row that opens, also when the list is empty. The other fields are your own, and `row.item` has their types.

`rows()` is the list to draw, from the first row to the last. It also holds the rows that are on their way out, until `(exited)` drops them. So bind `present`, `presenceEnter` and `exited` on every row, as above.

Put a `t0TreeTableToggle` at the start of the first cell, also in a row with nothing inside. It is an empty place there, and it indents the text to the level of the row.

When a row opens, the rows inside it unfold and push the others down. They fold away when it closes. With reduced motion they take their place at once and fade in.

Without `table-fixed`, a table gives its columns the width of what is in them, so a row with a longer text moves the columns when it opens. With it, the columns stay where they are: give the short ones a width on their `th`, and the first one takes the rest.

## Composition

Use the following composition to build a tree table:

```text
t0TableContainer
└── table t0TreeTable
    ├── thead t0TableHeader
    ├── tbody t0TableBody
    │   └── tr t0TreeTableRow
    │       ├── td t0TreeTableCell
    │       │   └── t0TreeTableToggle
    │       └── td t0TreeTableCell
    └── tfoot t0TableFooter
```

## Keyboard

The table is one tab stop, and the focus is on a row. Tab goes on to the controls in the cells.

| Key                | Action                                                             |
| ------------------ | ------------------------------------------------------------------ |
| Down, Up           | Goes to the next or previous row.                                  |
| Right              | Opens a row, or goes to the first row inside it.                   |
| Left               | Closes a row, or goes to the row around it.                        |
| Home, End          | Goes to the first or last row.                                     |
| Page Down, Page Up | Goes ten rows down or up.                                          |
| Enter              | Does what a press on the row does.                                 |
| Space              | Selects the row. Without a selection it does what Enter does.      |
| `*`                | Opens all rows beside the row.                                     |
| A letter           | Goes to the next row that starts with it.                          |

In right-to-left text Left and Right swap. When a row closes that holds the focus, the focus goes to that row.

## Expand All

`[(expanded)]` holds the values of the open rows. `expandAll()` and `collapseAll()` of the table open and close every row.

::preview name="tree-table-expand-all" previewClass="h-120"

## Selection

Set `mode` to `single` or `multiple` to select rows, and read them from `[(value)]`. With `multiple` a press adds a row or takes it out, a press with Shift selects the rows up to it, and Ctrl+A or Cmd+A selects all rows that show. Here `[expandOnPress]="false"` leaves opening a row to its toggle.

::preview name="tree-table-selection" previewClass="h-110"

## Checkboxes

For a row that stands for the rows inside it, put a [Checkbox](/docs/components/checkbox) in the cell. `treeCheckedStates` and `toggleTreeChecked` of `@ui-sdk/core` work out which rows are checked, and which are checked in part.

::preview name="tree-table-checkboxes" previewClass="h-110"

## Actions

A press on a link, a button or a field in a cell is for that control and leaves the row as it is. A press anywhere else on a row, and Enter, run `(action)` with the value of the row. Put `#line="t0TreeTableRow"` on a row to read its state, such as for the icon of an open folder.

::preview name="tree-table-actions" previewClass="h-110"

## Loading Rows

Give a row an empty `children` list, and load the rows when `(expandedChange)` says that it is open. Set `loading` on the row while you wait. Its toggle is a spinner then, and a screen reader hears that the row is busy.

::preview name="tree-table-loading" previewClass="h-110"

## Disabled

Set `disabled` on an item. Its row cannot be opened, selected or pressed. It stays in the arrow keys, so a screen reader still finds it.

## Indent

A row is one `--tree-table-indent` further in for each level. Set the variable on the table to change it. `--tree-table-cell-y` is the space above and below what is in a cell. Set it on the cells, and not a padding, because a padding does not fold away with the row.

```angular-html
<table t0TreeTable class="[--tree-table-indent:--spacing(8)]" …>
```

```angular-html
<td t0TreeTableCell class="[--tree-table-cell-y:--spacing(1)]">…</td>
```

## API Reference

### TreeTable

The `t0TreeTable` directive goes on a `table`. Give it an `aria-label`.

| Input             | Type                                 | Default    |
| ----------------- | ------------------------------------ | ---------- |
| `items`           | `readonly T[]`                       | required   |
| `expanded`        | `string[]`                           | -          |
| `defaultExpanded` | `string[]`                           | `[]`       |
| `mode`            | `"none" \| "single" \| "multiple"`   | `"none"`   |
| `value`           | `string[]`                           | -          |
| `defaultValue`    | `string[]`                           | `[]`       |
| `expandOnPress`   | `boolean`                            | `true`     |
| `class`           | `string`                             | -          |

`T` is your own item, which extends `TreeTableItem`: `{ value, children?, disabled? }`. Pass a new list when the data changes.

| Output                   | Type                             |
| ------------------------ | -------------------------------- |
| `(expandedChange)`       | `string[]`                       |
| `(valueChange)`          | `string[]`                       |
| `(beforeExpandedChange)` | `{ expanded, reason, cancel() }` |
| `(beforeValueChange)`    | `{ value, reason, cancel() }`    |
| `(action)`               | `{ value, event }`               |

| Member          | Type                                   |                                                         |
| --------------- | -------------------------------------- | ------------------------------------------------------- |
| `rows()`        | `{ item: T, present, added, done() }[]` | The rows to draw, with the ones that are on their way out. |
| `expandAll()`   | `void`                                 | Opens every row that has rows inside it, but a disabled one. |
| `collapseAll()` | `void`                                 | Closes every row.                                       |
| `state()`       | `{ expanded, value, mode }`            |                                                         |

### TreeTableRow

The `t0TreeTableRow` directive goes on a `tr`.

| Input           | Type      | Default  |
| --------------- | --------- | -------- |
| `value`         | `string`  | required |
| `loading`       | `boolean` | `false`  |
| `present`       | `boolean` | `true`   |
| `presenceEnter` | `boolean` | `true`   |
| `class`         | `string`  | -        |

`(exited)` runs when a row that left has folded away. `state()` holds `level`, `branch`, `expanded`, `selected`, `disabled` and `loading`. The row also has `data-branch`, `data-expanded`, `data-selected`, `data-disabled` and `data-loading`.

### TreeTableCell

Goes on a `td`. It takes a `class`.

### TreeTableToggle

The chevron of a row that opens. Put an icon of your own inside it to replace the chevron and the spinner. It takes a `class`. A press on it opens and closes the row and does nothing else.
