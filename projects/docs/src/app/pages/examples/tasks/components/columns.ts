import { Component } from '@angular/core';
import { LucideDynamicIcon } from '@lucide/angular';
import { createColumnHelper, injectFlexRenderContext, type CellContext, type HeaderContext } from '@tanstack/angular-table';
import { Badge } from '@/components/ui/badge/badge';
import { Checkbox } from '@/components/ui/checkbox/checkbox';
import { labels, priorities, statuses } from '../data/data';
import { type Task } from '../data/schema';
import { DataTableColumnHeader } from './data-table-column-header';
import { type TasksTableFeatures } from './data-table-features';
import { DataTableRowActions } from './data-table-row-actions';

type TaskHeader = HeaderContext<TasksTableFeatures, Task, unknown>;
type TaskCell = CellContext<TasksTableFeatures, Task, unknown>;

@Component({
  selector: 'docs-tasks-select-all',
  imports: [Checkbox],
  template: `
    <button
      t0Checkbox
      aria-label="Select all"
      class="translate-y-[2px]"
      [checked]="table.getIsAllPageRowsSelected() || (table.getIsSomePageRowsSelected() && 'indeterminate')"
      (checkedChange)="table.toggleAllPageRowsSelected($event === true)"
    ></button>
  `,
})
export class SelectAllHeader {
  protected readonly table = injectFlexRenderContext<TaskHeader>().table;
}

@Component({
  selector: 'docs-tasks-select-row',
  imports: [Checkbox],
  template: `
    <button
      t0Checkbox
      [attr.aria-label]="'Select row ' + row.original.id"
      class="translate-y-[2px]"
      [checked]="row.getIsSelected()"
      (checkedChange)="row.toggleSelected($event === true)"
    ></button>
  `,
})
export class SelectRowCell {
  protected readonly row = injectFlexRenderContext<TaskCell>().row;
}

// One header for every data column: the title comes from the column's `meta`.
@Component({
  selector: 'docs-tasks-header',
  imports: [DataTableColumnHeader],
  template: `<docs-tasks-column-header [column]="column" [title]="title" />`,
})
export class ColumnHeader {
  protected readonly column = injectFlexRenderContext<TaskHeader>().column;
  protected readonly title = (this.column.columnDef.meta as { title: string }).title;
}

@Component({
  selector: 'docs-tasks-id-cell',
  template: `<div class="w-[80px]">{{ row.original.id }}</div>`,
})
export class IdCell {
  protected readonly row = injectFlexRenderContext<TaskCell>().row;
}

@Component({
  selector: 'docs-tasks-title-cell',
  imports: [Badge],
  template: `
    <div class="flex gap-2">
      @if (label) {
        <span t0Badge variant="outline">{{ label.label }}</span>
      }
      <span class="max-w-[500px] truncate font-medium">{{ row.original.title }}</span>
    </div>
  `,
})
export class TitleCell {
  protected readonly row = injectFlexRenderContext<TaskCell>().row;
  protected readonly label = labels.find((label) => label.value === this.row.original.label);
}

@Component({
  selector: 'docs-tasks-status-cell',
  imports: [LucideDynamicIcon],
  template: `
    @if (status) {
      <div class="flex w-[100px] items-center gap-2">
        @if (status.icon) {
          <svg [lucideIcon]="status.icon" class="size-4 text-muted-foreground" />
        }
        <span>{{ status.label }}</span>
      </div>
    }
  `,
})
export class StatusCell {
  protected readonly status = statuses.find((status) => status.value === injectFlexRenderContext<TaskCell>().row.original.status);
}

@Component({
  selector: 'docs-tasks-priority-cell',
  imports: [LucideDynamicIcon],
  template: `
    @if (priority) {
      <div class="flex items-center gap-2">
        @if (priority.icon) {
          <svg [lucideIcon]="priority.icon" class="size-4 text-muted-foreground" />
        }
        <span>{{ priority.label }}</span>
      </div>
    }
  `,
})
export class PriorityCell {
  protected readonly priority = priorities.find(
    (priority) => priority.value === injectFlexRenderContext<TaskCell>().row.original.priority,
  );
}

@Component({
  selector: 'docs-tasks-actions-cell',
  imports: [DataTableRowActions],
  template: `<docs-tasks-row-actions [row]="row" />`,
})
export class ActionsCell {
  protected readonly row = injectFlexRenderContext<TaskCell>().row;
}

const includes = (row: { getValue: (id: string) => unknown }, id: string, value: unknown) =>
  (value as unknown[]).includes(row.getValue(id));

// Use `accessor` for data columns and `display` for columns without one.
const columnHelper = createColumnHelper<TasksTableFeatures, Task>();

export const columns = columnHelper.columns([
  columnHelper.display({
    id: 'select',
    header: () => SelectAllHeader,
    cell: () => SelectRowCell,
    enableSorting: false,
    enableHiding: false,
  }),
  columnHelper.accessor('id', {
    meta: { title: 'Task' },
    header: () => ColumnHeader,
    cell: () => IdCell,
    enableSorting: false,
    enableHiding: false,
  }),
  columnHelper.accessor('title', {
    meta: { title: 'Title' },
    header: () => ColumnHeader,
    cell: () => TitleCell,
  }),
  columnHelper.accessor('status', {
    meta: { title: 'Status' },
    header: () => ColumnHeader,
    cell: () => StatusCell,
    filterFn: includes,
  }),
  columnHelper.accessor('priority', {
    meta: { title: 'Priority' },
    header: () => ColumnHeader,
    cell: () => PriorityCell,
    filterFn: includes,
  }),
  columnHelper.display({
    id: 'actions',
    cell: () => ActionsCell,
  }),
]);
