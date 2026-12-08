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
