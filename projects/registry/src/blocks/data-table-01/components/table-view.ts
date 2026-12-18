import { Component, computed, input } from '@angular/core';
import { LucideArrowDown, LucideArrowUp, LucideEllipsis, LucideGripVertical, LucideSettings2 } from '@lucide/angular';
import type { Table } from '@tanstack/angular-table';
import { Checkbox } from '@/components/ui/checkbox/checkbox';
import { Menu, MenuContent, MenuHighlight, MenuItem, MenuTrigger } from '@/components/ui/dropdown-menu/dropdown-menu';
import { Label } from '@/components/ui/label/label';
import {
  Popover,
  PopoverContent,
  PopoverDescription,
  PopoverHeader,
  PopoverTitle,
  PopoverTrigger,
} from '@/components/ui/popover/popover';
import { ReorderableHandle, ReorderableItem, ReorderableList } from '@/components/ui/reorderable-list/reorderable-list';
import { PopupLazy } from '@/lib/popup';
import type { Order } from './data';
import type { features } from './columns';

let tables = 0;

// A popover and not a menu: a menu holds only items to press, and these rows are dragged too.
@Component({
  selector: 't0-table-view',
  imports: [
    Checkbox,
    Label,
    LucideArrowDown,
    LucideArrowUp,
    LucideEllipsis,
    LucideGripVertical,
    LucideSettings2,
    Menu,
    MenuContent,
    MenuHighlight,
    MenuItem,
    MenuTrigger,
    Popover,
    PopoverContent,
    PopoverDescription,
    PopoverHeader,
    PopoverTitle,
    PopoverTrigger,
    PopupLazy,
    ReorderableHandle,
    ReorderableItem,
    ReorderableList,
  ],
  template: `
    <ng-container t0Popover presentation="auto">
      <button t0PopoverTrigger variant="outline">
        <svg lucideSettings2 data-icon="inline-start" />
        View
      </button>
      <div t0PopoverContent align="end" class="w-64">
        <ng-container *t0PopupLazy>
          <div t0PopoverHeader>
            <h2 t0PopoverTitle>Columns</h2>
            <p t0PopoverDescription>Show, hide and reorder them.</p>
          </div>
          <ul
            t0ReorderableList
            #list="t0ReorderableList"
            aria-label="Column order"
            class="-ms-2 -me-1.5 gap-0.5"
            [order]="movable()"
            (orderChange)="reorder($event)"
          >
            @for (column of list.items(); track column.id) {
              @let name = $any(column.columnDef.header);
              <li t0ReorderableItem variant="default" size="xs" class="gap-0 bg-popover p-0" [value]="column.id" [label]="name">
                <button t0ReorderableHandle class="w-6" [attr.aria-label]="'Reorder ' + name"><svg lucideGripVertical /></button>
                <button
                  t0Checkbox
                  [id]="id + column.id"
                  [attr.aria-label]="'Show ' + name"
                  [checked]="column.getIsVisible()"
                  (checkedChange)="column.toggleVisibility($event === true)"
                ></button>
                <label t0Label class="flex-1 ps-2 font-normal" [for]="id + column.id">{{ name }}</label>
                <ng-container t0Menu presentation="auto">
                  <button t0MenuTrigger variant="ghost" size="icon-sm" [attr.aria-label]="'Move ' + name">
                    <svg lucideEllipsis />
                  </button>
                  <div t0MenuContent align="end" class="w-36">
                    <ng-container *t0PopupLazy>
                      <span t0MenuHighlight></span>
                      <div t0MenuItem value="up" [disabled]="$first" (select)="list.move(column.id, $index - 1)">
                        <svg lucideArrowUp /> Move up
                      </div>
                      <div t0MenuItem value="down" [disabled]="$last" (select)="list.move(column.id, $index + 1)">
                        <svg lucideArrowDown /> Move down
                      </div>
                    </ng-container>
                  </div>
                </ng-container>
              </li>
            }
          </ul>
        </ng-container>
      </div>
    </ng-container>
  `,
})
export class TableView {
  readonly table = input.required<Table<typeof features, Order>>();

  /** A page can hold two tables, and the label of a column finds its checkbox by the id. */
  protected readonly id = `table-${tables++}-`;
  protected readonly movable = computed(() => this.table().getAllLeafColumns().filter((column) => column.getCanHide()));

  protected reorder(order: readonly { readonly id: string }[]): void {
    const fixed = this.table()
      .getAllLeafColumns()
      .filter((column) => !column.getCanHide());
    this.table().setColumnOrder([...fixed, ...order].map(({ id }) => id));
  }
}
