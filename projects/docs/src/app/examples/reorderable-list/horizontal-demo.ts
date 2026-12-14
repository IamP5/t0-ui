import { Component, signal } from '@angular/core';
import { LucideGripVertical } from '@lucide/angular';
import { ReorderableHandle, ReorderableItem, ReorderableList } from '@/components/ui/reorderable-list/reorderable-list';

@Component({
  selector: 'docs-reorderable-list-horizontal-demo',
  imports: [LucideGripVertical, ReorderableHandle, ReorderableItem, ReorderableList],
  template: `
    <ol t0ReorderableList #list="t0ReorderableList" orientation="horizontal" aria-label="Columns" [(order)]="columns">
      @for (column of list.items(); track column) {
        <li t0ReorderableItem size="xs" [value]="column" class="gap-1">
          <button t0ReorderableHandle size="icon-xs" [attr.aria-label]="'Reorder ' + column"><svg lucideGripVertical /></button>
          {{ column }}
        </li>
      }
    </ol>
  `,
})
export class ReorderableListHorizontalDemo {
  protected readonly columns = signal(['Name', 'Status', 'Owner']);
}
