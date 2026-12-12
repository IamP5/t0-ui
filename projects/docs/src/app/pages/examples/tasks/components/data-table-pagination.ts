import { Component, input } from '@angular/core';
import { LucideChevronLeft, LucideChevronRight, LucideChevronsLeft, LucideChevronsRight } from '@lucide/angular';
import { type RowData, type Table } from '@tanstack/angular-table';
import { Button } from '@/components/ui/button/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select/select';
import { type TasksTableFeatures } from './data-table-features';

@Component({
  selector: 'docs-tasks-pagination',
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
        <!-- Upstream's space-x-2. The select adds a hidden field and its popup after the trigger, so space-x would put a margin on the trigger too. -->
        <div class="flex items-center gap-2">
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
  readonly table = input.required<Table<TasksTableFeatures, TData>>();

  protected readonly pageSizes = [10, 20, 25, 30, 40, 50];
}
