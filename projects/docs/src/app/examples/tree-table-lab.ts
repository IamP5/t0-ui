import { Component, signal } from '@angular/core';
import { LucideMinus, LucidePlus } from '@lucide/angular';
import { Badge } from '@/components/ui/badge/badge';
import { TableBody, TableContainer, TableHead, TableHeader, TableRow } from '@/components/ui/table/table';
import { TreeTable, TreeTableCell, TreeTableRow, TreeTableToggle, type TreeTableItem } from '@/components/ui/tree-table/tree-table';

interface Row extends TreeTableItem {
  name: string;
  note: string;
  children?: readonly Row[];
}

@Component({
  selector: 'docs-tree-table-lab',
  imports: [
    Badge,
    LucideMinus,
    LucidePlus,
    TableBody,
    TableContainer,
    TableHead,
    TableHeader,
    TableRow,
    TreeTable,
    TreeTableCell,
    TreeTableRow,
    TreeTableToggle,
  ],
  template: `
    <div class="flex w-full max-w-2xl flex-col gap-8">
      <div t0TableContainer>
        <table
          t0TreeTable
          #states="t0TreeTable"
          aria-label="Selected, disabled, loading and empty rows"
          mode="single"
          [items]="rows"
          [(value)]="chosen"
          [defaultExpanded]="['open', 'inside']"
        >
          <thead t0TableHeader>
            <tr t0TableRow><th t0TableHead>State</th><th t0TableHead class="text-end">Note</th></tr>
          </thead>
          <tbody t0TableBody>
            @for (row of states.rows(); track row.item.value) {
              <tr
                t0TreeTableRow
                [value]="row.item.value"
                [loading]="row.item.value === 'loading'"
                [present]="row.present"
                [presenceEnter]="row.added"
                (exited)="row.done()"
              >
                <td t0TreeTableCell><span t0TreeTableToggle></span>{{ row.item.name }}</td>
                <td t0TreeTableCell class="text-end"><span t0Badge variant="secondary">{{ row.item.note }}</span></td>
              </tr>
            }
          </tbody>
        </table>
      </div>

      <div dir="rtl" t0TableContainer>
        <table t0TreeTable #own="t0TreeTable" aria-label="Right to left, with marks and an indent of its own" class="[--tree-table-indent:--spacing(8)]" [items]="arabic" [defaultExpanded]="['a']">
          <tbody t0TableBody>
            @for (row of own.rows(); track row.item.value) {
              <tr t0TreeTableRow #line="t0TreeTableRow" [value]="row.item.value" [present]="row.present" [presenceEnter]="row.added" (exited)="row.done()">
                <td t0TreeTableCell>
                  <span t0TreeTableToggle class="rtl:rotate-0 data-expanded:rotate-0">
                    @if (line.state().expanded) {
                      <svg lucideMinus />
                    } @else {
                      <svg lucidePlus />
                    }
                  </span>
                  {{ row.item.name }}
                </td>
                <td t0TreeTableCell>{{ row.item.note }}</td>
              </tr>
            }
          </tbody>
        </table>
      </div>
    </div>
  `,
})
export class TreeTableLab {
  protected readonly chosen = signal<string[]>(['leaf']);

  protected readonly rows: readonly Row[] = [
    {
      value: 'open',
      name: 'An open row',
      note: 'Level 1',
      children: [
        { value: 'inside', name: 'Open inside', note: 'Level 2', children: [{ value: 'leaf', name: 'Selected', note: 'Level 3' }] },
        { value: 'other', name: 'With a name that is too long for a narrow screen', note: 'Level 2' },
      ],
    },
    { value: 'empty', name: 'Nothing inside', note: 'Empty', children: [] },
    { value: 'loading', name: 'Rows on their way', note: 'Loading', children: [] },
    { value: 'off', name: 'Cannot be opened', note: 'Disabled', disabled: true, children: [{ value: 'hidden', name: 'Hidden', note: 'Level 2' }] },
  ];

  protected readonly arabic: readonly Row[] = [
    { value: 'a', name: 'المبيعات', note: '١٢', children: [{ value: 'b', name: 'الشرق', note: '٧' }, { value: 'c', name: 'الغرب', note: '٥' }] },
    { value: 'd', name: 'الدعم', note: '٤', children: [{ value: 'e', name: 'الهاتف', note: '٤' }] },
  ];
}
