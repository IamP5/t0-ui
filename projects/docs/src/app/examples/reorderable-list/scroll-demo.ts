import { Component, signal } from '@angular/core';
import { LucideGripVertical } from '@lucide/angular';
import { ItemContent, ItemTitle } from '@/components/ui/item/item';
import { ReorderableHandle, ReorderableItem, ReorderableList } from '@/components/ui/reorderable-list/reorderable-list';

@Component({
  selector: 'docs-reorderable-list-scroll-demo',
  imports: [ItemContent, ItemTitle, LucideGripVertical, ReorderableHandle, ReorderableItem, ReorderableList],
  template: `
    <div class="scroll-fade h-72 w-full max-w-sm overflow-x-hidden overflow-y-auto p-3">
      <ol t0ReorderableList #list="t0ReorderableList" aria-label="Chapters" [(order)]="chapters">
        @for (chapter of list.items(); track chapter) {
          <li t0ReorderableItem size="xs" [value]="chapter">
            <button t0ReorderableHandle size="icon-xs" [attr.aria-label]="'Reorder ' + chapter"><svg lucideGripVertical /></button>
            <div t0ItemContent><div t0ItemTitle>{{ chapter }}</div></div>
            <span class="text-muted-foreground tabular-nums in-data-drag-preview:opacity-0">{{ $index + 1 }}</span>
          </li>
        }
      </ol>
    </div>
  `,
})
export class ReorderableListScrollDemo {
  protected readonly chapters = signal([
    'The Harbor',
    'A Letter',
    'Cold Coffee',
    'The Long Road',
    'Under the Bridge',
    'Two Keys',
    'Nightfall',
    'The Map Room',
    'High Water',
    'What Marta Knew',
    'The Ferry',
    'Morning',
  ]);
}
