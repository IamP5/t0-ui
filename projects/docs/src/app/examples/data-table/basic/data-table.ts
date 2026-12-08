import { Component, input } from '@angular/core';
import { FlexRender, injectTable, type ColumnDef, type RowData } from '@tanstack/angular-table';
import { Table, TableBody, TableCell, TableContainer, TableHead, TableHeader, TableRow } from '@/components/ui/table/table';
import { features, type DataTableFeatures } from '../data-table-features';

@Component({
  selector: 'app-data-table',
  imports: [FlexRender, Table, TableBody, TableCell, TableContainer, TableHead, TableHeader, TableRow],
  template: `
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
  `,
})
export class DataTable<TData extends RowData> {
  readonly columns = input.required<ColumnDef<DataTableFeatures, TData>[]>();
  readonly data = input.required<TData[]>();

  protected readonly table = injectTable(() => ({
    features,
    columns: this.columns(),
    data: this.data(),
  }));
}
