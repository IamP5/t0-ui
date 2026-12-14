Use it for rows inside rows that have columns, such as a budget by team, files with their size or the parts of a product. For rows without columns use Tree View, and for a flat list with sorting or paging use Data Table.

Put `t0TreeTable` on a `<table>` with an `aria-label`, and pass the data as `[items]`, a list of objects with a unique `value`, their own fields and `children` when the row opens. Let the type of an item extend `TreeTableItem`. The header, the body, the footer and the scroll container are the parts of Table.

Draw the rows from `rows()` of the table, and always with these bindings, which keep a row on the page while it folds away:

```angular-html
@for (row of table.rows(); track row.item.value) {
  <tr t0TreeTableRow [value]="row.item.value" [present]="row.present" [presenceEnter]="row.added" (exited)="row.done()">
    <td t0TreeTableCell><span t0TreeTableToggle></span>{{ row.item.name }}</td>
  </tr>
}
```

Give the table `class="table-fixed"` and each short column a width on its `th`, or the columns move when a row with a longer text opens.

Start the first cell of every row with `<span t0TreeTableToggle></span>`, also in a row with nothing inside. It indents the text. Use `t0TreeTableCell` in these rows and not `t0TableCell`, which does not fold. Do not put `t0Presence` or `motion-presence` on a row, which has both.

`[(expanded)]` is the list of open rows, and `expandAll()` and `collapseAll()` of the table change it. `defaultExpanded` opens rows at first. Set `mode="single"` or `mode="multiple"` and `[(value)]`, which is always a list, to select rows. With a selection also set `[expandOnPress]="false"`, so a press selects and the toggle opens.

`(action)` gives the row that was pressed. A press on a button, a link or a checkbox in a cell does not reach the row, so do not stop its event. Name such a control with the row, as in `[attr.aria-label]="'Delete ' + row.item.name"`. For rows that load, give the item `children: []`, load them in `(expandedChange)`, pass new `items`, and set `loading` on the row while you wait. For checkboxes that count for the rows inside, use `treeCheckedStates` and `toggleTreeChecked` from `@ui-sdk/core` with a `t0Checkbox` in the cell.

Change the indent with `class="[--tree-table-indent:--spacing(8)]"` on the table, and the height of a row with `class="[--tree-table-cell-y:--spacing(1)]"` on its cells. Do not set a padding above or below on a cell, and no `before:` or `after:` on a row, which adds a cell to it.
