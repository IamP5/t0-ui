import { Component, input } from '@angular/core';
import { FlexRender, injectTable, type ColumnDef } from '@tanstack/angular-table';
import { Table, TableBody, TableCell, TableContainer, TableHead, TableHeader, TableRow } from '@/components/ui/table/table';
import { type Task } from '../data/schema';
import { features, type TasksTableFeatures } from './data-table-features';
import { DataTablePagination } from './data-table-pagination';
import { DataTableToolbar } from './data-table-toolbar';

@Component({
  selector: 'docs-tasks-data-table',
  imports: [
    DataTablePagination,
    DataTableToolbar,
    FlexRender,
    Table,
    TableBody,
    TableCell,
    TableContainer,
    TableHead,
    TableHeader,
    TableRow,
  ],
  template: `
    <div class="flex flex-col gap-4">
      <docs-tasks-toolbar [table]="table" />
      <div class="overflow-hidden rounded-md border">
        <div t0TableContainer>
          <table t0Table>
            <thead t0TableHeader>
              @for (headerGroup of table.getHeaderGroups(); track headerGroup.id) {
                <tr t0TableRow>
                  @for (header of headerGroup.headers; track header.id) {
                    <th t0TableHead [attr.colspan]="header.colSpan">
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
      <docs-tasks-pagination [table]="table" />
    </div>
  `,
})
export class DataTable {
  readonly columns = input.required<ColumnDef<TasksTableFeatures, Task>[]>();
  readonly data = input.required<Task[]>();

  protected readonly table = injectTable(() => ({
    features,
    data: this.data(),
    columns: this.columns(),
    initialState: {
      pagination: {
        pageIndex: 0,
        pageSize: 25,
      },
    },
    enableRowSelection: true,
  }));
}
