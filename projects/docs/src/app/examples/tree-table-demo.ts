import { CurrencyPipe } from '@angular/common';
import { Component } from '@angular/core';
import { TableBody, TableCell, TableContainer, TableFooter, TableHead, TableHeader, TableRow } from '@/components/ui/table/table';
import { TreeTable, TreeTableCell, TreeTableRow, TreeTableToggle, type TreeTableItem } from '@/components/ui/tree-table/tree-table';

interface Team extends TreeTableItem {
  name: string;
  people: number;
  budget: number;
  children?: readonly Team[];
}

@Component({
  selector: 'docs-tree-table-demo',
  imports: [
    CurrencyPipe,
    TableBody,
    TableCell,
    TableContainer,
    TableFooter,
    TableHead,
    TableHeader,
    TableRow,
    TreeTable,
    TreeTableCell,
    TreeTableRow,
    TreeTableToggle,
  ],
  template: `
    <div t0TableContainer class="max-w-xl">
      <table t0TreeTable class="table-fixed" #table="t0TreeTable" aria-label="Budget by team" [items]="teams" [defaultExpanded]="['engineering', 'product']">
        <thead t0TableHeader>
          <tr t0TableRow>
            <th t0TableHead>Team</th>
            <th t0TableHead class="w-20 text-end">People</th>
            <th t0TableHead class="w-24 text-end">Budget</th>
          </tr>
        </thead>
        <tbody t0TableBody>
          @for (row of table.rows(); track row.item.value) {
            <tr t0TreeTableRow [value]="row.item.value" [present]="row.present" [presenceEnter]="row.added" (exited)="row.done()">
              <td t0TreeTableCell class="font-medium"><span t0TreeTableToggle></span>{{ row.item.name }}</td>
              <td t0TreeTableCell class="text-end tabular-nums">{{ row.item.people }}</td>
              <td t0TreeTableCell class="text-end tabular-nums">{{ row.item.budget | currency: 'USD' : 'symbol' : '1.0-0' }}</td>
            </tr>
          }
        </tbody>
        <tfoot t0TableFooter>
          <tr t0TableRow>
            <td t0TableCell>Total</td>
            <td t0TableCell class="text-end tabular-nums">38</td>
            <td t0TableCell class="text-end tabular-nums">$612,000</td>
          </tr>
        </tfoot>
      </table>
    </div>
  `,
})
export class TreeTableDemo {
  protected readonly teams: readonly Team[] = [
    {
      value: 'engineering',
      name: 'Engineering',
      people: 24,
      budget: 418000,
      children: [
        {
          value: 'product',
          name: 'Product',
          people: 15,
          budget: 262000,
          children: [
            { value: 'web', name: 'Web', people: 9, budget: 154000 },
            { value: 'mobile', name: 'Mobile', people: 6, budget: 108000 },
          ],
        },
        { value: 'platform', name: 'Platform', people: 9, budget: 156000 },
      ],
    },
    {
      value: 'design',
      name: 'Design',
      people: 8,
      budget: 112000,
      children: [
        { value: 'brand', name: 'Brand', people: 3, budget: 46000 },
        { value: 'research', name: 'Research', people: 5, budget: 66000 },
      ],
    },
    { value: 'finance', name: 'Finance', people: 6, budget: 82000 },
  ];
}
