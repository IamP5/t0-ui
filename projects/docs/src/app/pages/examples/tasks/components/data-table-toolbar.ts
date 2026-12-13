import { Component, computed, input } from '@angular/core';
import { LucideX } from '@lucide/angular';
import { type Table } from '@tanstack/angular-table';
import { Button } from '@/components/ui/button/button';
import { Input } from '@/components/ui/input/input';
import { priorities, statuses } from '../data/data';
import { type Task } from '../data/schema';
import { DataTableFacetedFilter } from './data-table-faceted-filter';
import { type TasksTableFeatures } from './data-table-features';
import { DataTableViewOptions } from './data-table-view-options';

@Component({
  selector: 'docs-tasks-toolbar',
  imports: [Button, DataTableFacetedFilter, DataTableViewOptions, Input, LucideX],
  template: `
    <div class="flex items-center justify-between">
      <div class="flex flex-1 items-center gap-2">
        <input
          t0Input
          placeholder="Filter tasks..."
          aria-label="Filter tasks"
          class="h-8 w-[150px] lg:w-[250px]"
          [value]="$any(table().getColumn('title')?.getFilterValue()) ?? ''"
          (valueChange)="table().getColumn('title')?.setFilterValue($event)"
        />
        @if (table().getColumn('status'); as column) {
          <docs-tasks-faceted-filter [column]="column" title="Status" [options]="statuses" />
        }
        @if (table().getColumn('priority'); as column) {
          <docs-tasks-faceted-filter [column]="column" title="Priority" [options]="priorities" />
        }
        @if (isFiltered()) {
          <button t0Button variant="ghost" size="sm" (click)="table().resetColumnFilters()">
            Reset
            <svg lucideX />
          </button>
        }
      </div>
      <div class="flex items-center gap-2">
        <docs-tasks-view-options [table]="table()" />
        <button t0Button size="sm">Add Task</button>
      </div>
    </div>
  `,
})
export class DataTableToolbar {
  readonly table = input.required<Table<TasksTableFeatures, Task>>();

  protected readonly statuses = statuses;
  protected readonly priorities = priorities;
  protected readonly isFiltered = computed(() => this.table().atoms.columnFilters.get().length > 0);
}
