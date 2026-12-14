import { Component, signal } from '@angular/core';
import { TableBody, TableContainer, TableHead, TableHeader, TableRow } from '@/components/ui/table/table';
import { TreeTable, TreeTableCell, TreeTableRow, TreeTableToggle, type TreeTableItem } from '@/components/ui/tree-table/tree-table';

interface Page extends TreeTableItem {
  name: string;
  owner: string;
  children?: readonly Page[];
}

@Component({
  selector: 'docs-tree-table-selection-demo',
  imports: [TableBody, TableContainer, TableHead, TableHeader, TableRow, TreeTable, TreeTableCell, TreeTableRow, TreeTableToggle],
  template: `
    <div class="flex w-full max-w-md flex-col gap-3">
      <div t0TableContainer>
        <table
          t0TreeTable
          class="table-fixed"
          #table="t0TreeTable"
          aria-label="Pages"
          mode="multiple"
          [expandOnPress]="false"
          [items]="pages"
          [defaultExpanded]="['handbook']"
          [(value)]="selected"
        >
          <thead t0TableHeader>
            <tr t0TableRow>
              <th t0TableHead>Page</th>
              <th t0TableHead class="w-2/5">Owner</th>
            </tr>
          </thead>
          <tbody t0TableBody>
            @for (row of table.rows(); track row.item.value) {
              <tr t0TreeTableRow [value]="row.item.value" [present]="row.present" [presenceEnter]="row.added" (exited)="row.done()">
                <td t0TreeTableCell><span t0TreeTableToggle></span>{{ row.item.name }}</td>
                <td t0TreeTableCell class="text-muted-foreground">{{ row.item.owner }}</td>
              </tr>
            }
          </tbody>
        </table>
      </div>
      <p aria-live="polite" class="px-2 text-sm text-muted-foreground">{{ selected().length }} selected</p>
    </div>
  `,
})
export class TreeTableSelectionDemo {
  protected readonly selected = signal<string[]>(['travel']);

  protected readonly pages: readonly Page[] = [
    {
      value: 'handbook',
      name: 'Handbook',
      owner: 'Ava Chen',
      children: [
        { value: 'holidays', name: 'Holidays', owner: 'Ava Chen' },
        { value: 'travel', name: 'Travel', owner: 'Noah Reyes' },
        { value: 'equipment', name: 'Equipment', owner: 'Noah Reyes' },
      ],
    },
    {
      value: 'releases',
      name: 'Releases',
      owner: 'Mia Novak',
      children: [
        { value: 'spring', name: 'Spring', owner: 'Mia Novak' },
        { value: 'summer', name: 'Summer', owner: 'Mia Novak' },
      ],
    },
    { value: 'glossary', name: 'Glossary', owner: 'Ava Chen' },
  ];
}
