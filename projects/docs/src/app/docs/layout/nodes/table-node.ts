import { Component, input } from '@angular/core';
import type { TableNode } from '../../content/types';
import { TrustedHtml } from './trusted-html';

// A table that scrolls sideways when it is wider than the column. A cell is inline HTML from the content pipeline.
@Component({
  selector: 'docs-table-node',
  imports: [TrustedHtml],
  host: { class: 'contents' },
  template: `
    <div class="overflow-x-auto">
      <table>
        <thead>
          <tr>
            @for (column of node().columns; track $index) {
              <th [style.text-align]="column.align" [docsTrustedHtml]="column.html"></th>
            }
          </tr>
        </thead>
        <tbody>
          @for (row of node().rows; track $index) {
            <tr>
              @for (cell of row; track $index) {
                <td [style.text-align]="node().columns[$index]?.align" [docsTrustedHtml]="cell"></td>
              }
            </tr>
          }
        </tbody>
      </table>
    </div>
  `,
})
export class TableNodeView {
  readonly node = input.required<TableNode>();
}
