import { Component, signal } from '@angular/core';
import { Button } from '@/components/ui/button/button';
import { TableBody, TableContainer, TableHead, TableHeader, TableRow } from '@/components/ui/table/table';
import { TreeTable, TreeTableCell, TreeTableRow, TreeTableToggle, type TreeTableItem } from '@/components/ui/tree-table/tree-table';

interface Part extends TreeTableItem {
  name: string;
  amount: number;
  children?: readonly Part[];
}

@Component({
  selector: 'docs-tree-table-expand-all-demo',
  imports: [Button, TableBody, TableContainer, TableHead, TableHeader, TableRow, TreeTable, TreeTableCell, TreeTableRow, TreeTableToggle],
  template: `
    <div class="flex w-full max-w-md flex-col gap-3">
      <div class="flex justify-end gap-2">
        <button t0Button variant="outline" size="sm" (click)="table.expandAll()">Expand all</button>
        <button t0Button variant="outline" size="sm" [disabled]="!expanded().length" (click)="table.collapseAll()">Collapse all</button>
      </div>
      <div t0TableContainer>
        <table t0TreeTable class="table-fixed" #table="t0TreeTable" aria-label="Parts of a desk" [items]="parts" [(expanded)]="expanded">
          <thead t0TableHeader>
            <tr t0TableRow>
              <th t0TableHead>Part</th>
              <th t0TableHead class="w-24 text-end">Amount</th>
            </tr>
          </thead>
          <tbody t0TableBody>
            @for (row of table.rows(); track row.item.value) {
              <tr t0TreeTableRow [value]="row.item.value" [present]="row.present" [presenceEnter]="row.added" (exited)="row.done()">
                <td t0TreeTableCell><span t0TreeTableToggle></span>{{ row.item.name }}</td>
                <td t0TreeTableCell class="text-end tabular-nums">{{ row.item.amount }}</td>
              </tr>
            }
          </tbody>
        </table>
      </div>
    </div>
  `,
})
export class TreeTableExpandAllDemo {
  protected readonly expanded = signal<string[]>([]);

  protected readonly parts: readonly Part[] = [
    {
      value: 'frame',
      name: 'Frame',
      amount: 1,
      children: [
        {
          value: 'leg',
          name: 'Leg',
          amount: 2,
          children: [
            { value: 'motor', name: 'Motor', amount: 1 },
            { value: 'foot', name: 'Foot', amount: 1 },
          ],
        },
        { value: 'beam', name: 'Cross beam', amount: 2 },
      ],
    },
    {
      value: 'top',
      name: 'Table top',
      amount: 1,
      children: [
        { value: 'board', name: 'Board', amount: 1 },
        { value: 'screw', name: 'Screw', amount: 12 },
      ],
    },
    { value: 'tray', name: 'Cable tray', amount: 1 },
  ];
}
