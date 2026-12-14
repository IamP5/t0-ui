import { Component, provideZonelessChangeDetection, signal } from '@angular/core';
import { bootstrapApplication } from '@angular/platform-browser';
import { TableBody } from '@/components/ui/table/table';
import { TreeTable, TreeTableCell, TreeTableRow, TreeTableToggle, type TreeTableItem } from '@/components/ui/tree-table/tree-table';

@Component({
  selector: 'app-root',
  imports: [TableBody, TreeTable, TreeTableCell, TreeTableRow, TreeTableToggle],
  template: `
    <div class="w-96 p-10">
      <table t0TreeTable #table="t0TreeTable" aria-label="Files" mode="multiple" [items]="items" [(expanded)]="expanded" [(value)]="value">
        <tbody t0TableBody>
          @for (row of table.rows(); track row.item.value) {
            <tr t0TreeTableRow [id]="row.item.value" [value]="row.item.value" [present]="row.present" [presenceEnter]="row.added" (exited)="row.done()">
              <td t0TreeTableCell><span t0TreeTableToggle [id]="'toggle-' + row.item.value"></span><span [id]="'text-' + row.item.value">{{ row.item.value }}</span></td>
              <td t0TreeTableCell><button [id]="'more-' + row.item.value">More</button></td>
            </tr>
          }
        </tbody>
      </table>
      <p id="below">Below</p>
    </div>
  `,
})
export class App {
  readonly expanded = signal<string[]>(['docs']);
  readonly value = signal<string[]>([]);
  readonly items: readonly TreeTableItem[] = [
    { value: 'src', children: [{ value: 'app', children: [{ value: 'deep' }] }, { value: 'lib' }] },
    { value: 'docs', children: [{ value: 'guide' }] },
  ];

  constructor() {
    Object.assign(globalThis, { app: this });
  }
}

void bootstrapApplication(App, { providers: [provideZonelessChangeDetection()] });
