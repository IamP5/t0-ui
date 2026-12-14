import { Component, signal } from '@angular/core';
import { LucideFile, LucideFolder, LucideFolderOpen, LucideStar } from '@lucide/angular';
import { Button } from '@/components/ui/button/button';
import { TableBody, TableContainer, TableHead, TableHeader, TableRow } from '@/components/ui/table/table';
import { TreeTable, TreeTableCell, TreeTableRow, TreeTableToggle, type TreeTableItem } from '@/components/ui/tree-table/tree-table';

interface FileRow extends TreeTableItem {
  size: string;
  children?: readonly FileRow[];
}

@Component({
  selector: 'docs-tree-table-actions-demo',
  imports: [
    Button,
    LucideFile,
    LucideFolder,
    LucideFolderOpen,
    LucideStar,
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
    <div class="flex w-full max-w-lg flex-col gap-3">
      <div t0TableContainer>
        <table t0TreeTable class="table-fixed" #table="t0TreeTable" aria-label="Files" [items]="files" [defaultExpanded]="['photos']" (action)="opened.set($event.value)">
          <thead t0TableHeader>
            <tr t0TableRow>
              <th t0TableHead>Name</th>
              <th t0TableHead class="w-24 text-end">Size</th>
              <th t0TableHead class="w-12"><span class="sr-only">Starred</span></th>
            </tr>
          </thead>
          <tbody t0TableBody>
            @for (row of table.rows(); track row.item.value) {
              <tr t0TreeTableRow #line="t0TreeTableRow" [value]="row.item.value" [present]="row.present" [presenceEnter]="row.added" (exited)="row.done()">
                <td t0TreeTableCell>
                  <span class="flex items-center gap-2">
                    <span t0TreeTableToggle class="me-0"></span>
                    @if (!line.state().branch) {
                      <svg lucideFile class="size-4 text-muted-foreground" />
                    } @else if (line.state().expanded) {
                      <svg lucideFolderOpen class="size-4 text-muted-foreground" />
                    } @else {
                      <svg lucideFolder class="size-4 text-muted-foreground" />
                    }
                    {{ row.item.value }}
                  </span>
                </td>
                <td t0TreeTableCell class="text-end tabular-nums">{{ row.item.size }}</td>
                <td t0TreeTableCell>
                  <button
                    t0Button
                    variant="ghost"
                    size="icon-sm"
                    class="-my-1.5 flex"
                    [attr.aria-label]="'Star ' + row.item.value"
                    [attr.aria-pressed]="starred().includes(row.item.value)"
                    (click)="star(row.item.value)"
                  >
                    <svg lucideStar class="group-aria-pressed/button:fill-current" />
                  </button>
                </td>
              </tr>
            }
          </tbody>
        </table>
      </div>
      <p aria-live="polite" class="px-2 text-sm text-muted-foreground">{{ opened() ? 'Opened ' + opened() : 'Press a file to open it' }}</p>
    </div>
  `,
})
export class TreeTableActionsDemo {
  protected readonly opened = signal('');
  protected readonly starred = signal<readonly string[]>(['cover.png']);

  protected readonly files: readonly FileRow[] = [
    {
      value: 'photos',
      size: '4.2 MB',
      children: [
        { value: 'cover.png', size: '2.8 MB' },
        { value: 'team.png', size: '1.4 MB' },
      ],
    },
    { value: 'drafts', size: '18 KB', children: [{ value: 'notes.md', size: '18 KB' }] },
    { value: 'report.pdf', size: '640 KB' },
  ];

  protected star(file: string) {
    this.starred.update((starred) => (starred.includes(file) ? starred.filter((other) => other !== file) : [...starred, file]));
  }
}
