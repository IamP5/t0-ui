import { Component, input } from '@angular/core';
import { LucideChevronDown } from '@lucide/angular';
import { FlexRender, injectTable, type ColumnDef, type RowData } from '@tanstack/angular-table';
import { Button } from '@/components/ui/button/button';
import { Input } from '@/components/ui/input/input';
import {
  Menu,
  MenuCheckboxItem,
  MenuContent,
  MenuGroup,
  MenuTrigger,
} from '@/components/ui/dropdown-menu/dropdown-menu';
import { Table, TableBody, TableCell, TableContainer, TableHead, TableHeader, TableRow } from '@/components/ui/table/table';
import { PopupLazy } from '@/lib/popup';
import { features, type DataTableFeatures } from './data-table-features';

@Component({
  selector: 'app-data-table',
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
                  <td t0TableCell class="h-24 text-center" [attr.colspan]="columns().length">No results.</td>
                </tr>
              }
            </tbody>
          </table>
        </div>
      </div>
      <div class="flex items-center justify-end space-x-2 py-4">
        <div class="flex-1 text-sm text-muted-foreground">
          {{ table.getFilteredSelectedRowModel().rows.length }} of
          {{ table.getFilteredRowModel().rows.length }} row(s) selected.
        </div>
        <div class="space-x-2">
          <button t0Button variant="outline" size="sm" [disabled]="!table.getCanPreviousPage()" (click)="table.previousPage()">
            Previous
          </button>
          <button t0Button variant="outline" size="sm" [disabled]="!table.getCanNextPage()" (click)="table.nextPage()">
            Next
          </button>
        </div>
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
  }));}
