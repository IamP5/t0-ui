import { Component, computed, signal } from '@angular/core';
import type { CheckedState } from '@ui-sdk/core/checkbox';
import { Checkbox } from '@/components/ui/checkbox/checkbox';
import { Table, TableBody, TableCell, TableContainer, TableHead, TableHeader, TableRow } from '@/components/ui/table/table';

const tableData = [
  { id: '1', name: 'Sarah Chen', email: 'sarah.chen@example.com', role: 'Admin' },
  { id: '2', name: 'Marcus Rodriguez', email: 'marcus.rodriguez@example.com', role: 'User' },
  { id: '3', name: 'Priya Patel', email: 'priya.patel@example.com', role: 'User' },
  { id: '4', name: 'David Kim', email: 'david.kim@example.com', role: 'Editor' },
];

@Component({
  selector: 'docs-checkbox-table-demo',
  imports: [Checkbox, Table, TableBody, TableCell, TableContainer, TableHead, TableHeader, TableRow],
  template: `
    <div t0TableContainer>
      <table t0Table>
        <thead t0TableHeader>
          <tr t0TableRow>
            <th t0TableHead class="w-8">
              <button
                t0Checkbox
                name="select-all-checkbox"
                aria-label="Select all rows"
                [checked]="selectAll()"
                (checkedChange)="handleSelectAll($event)"
              ></button>
            </th>
            <th t0TableHead>Name</th>
            <th t0TableHead>Email</th>
            <th t0TableHead>Role</th>
          </tr>
        </thead>
        <tbody t0TableBody>
          @for (row of rows; track row.id) {
            <tr t0TableRow [attr.data-state]="selectedRows().has(row.id) ? 'selected' : null">
              <td t0TableCell>
                <button
                  t0Checkbox
                  [name]="'row-' + row.id + '-checkbox'"
                  [attr.aria-label]="'Select ' + row.name"
                  [checked]="selectedRows().has(row.id)"
                  (checkedChange)="handleSelectRow(row.id, $event)"
                ></button>
              </td>
              <td t0TableCell class="font-medium">{{ row.name }}</td>
              <td t0TableCell>{{ row.email }}</td>
              <td t0TableCell>{{ row.role }}</td>
            </tr>
          }
        </tbody>
      </table>
    </div>
  `,
})
export class CheckboxTableDemo {
  protected readonly rows = tableData;
  protected readonly selectedRows = signal<ReadonlySet<string>>(new Set(['1']));
  protected readonly selectAll = computed(() => this.selectedRows().size === tableData.length);

  protected handleSelectAll(checked: CheckedState): void {
    this.selectedRows.set(checked === true ? new Set(tableData.map((row) => row.id)) : new Set());
  }

  protected handleSelectRow(id: string, checked: CheckedState): void {
    const next = new Set(this.selectedRows());
    if (checked === true) next.add(id);
    else next.delete(id);
    this.selectedRows.set(next);
  }
}
