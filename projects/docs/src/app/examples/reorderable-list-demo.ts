import { Component, signal } from '@angular/core';
import { LucideGripVertical } from '@lucide/angular';
import { ItemContent, ItemDescription, ItemTitle } from '@/components/ui/item/item';
import { ReorderableHandle, ReorderableItem, ReorderableList } from '@/components/ui/reorderable-list/reorderable-list';

@Component({
  selector: 'docs-reorderable-list-demo',
  imports: [ItemContent, ItemDescription, ItemTitle, LucideGripVertical, ReorderableHandle, ReorderableItem, ReorderableList],
  template: `
    <ul t0ReorderableList #list="t0ReorderableList" aria-label="Play queue" class="w-full max-w-sm" [(order)]="songs">
      @for (song of list.items(); track song.id) {
        <li t0ReorderableItem [value]="song.id" [label]="song.title">
          <button t0ReorderableHandle [attr.aria-label]="'Reorder ' + song.title"><svg lucideGripVertical /></button>
          <div t0ItemContent>
            <div t0ItemTitle>{{ song.title }}</div>
            <p t0ItemDescription>{{ song.artist }}</p>
          </div>
          <span class="text-muted-foreground tabular-nums">{{ song.length }}</span>
        </li>
      }
    </ul>
  `,
})
export class ReorderableListDemo {
  protected readonly songs = signal([
    { id: 'night-bus', title: 'Night Bus Home', artist: 'Harbor Lights', length: '3:42' },
    { id: 'paper-maps', title: 'Paper Maps', artist: 'Ana Duarte', length: '4:05' },
    { id: 'low-tide', title: 'Low Tide', artist: 'The Slow Hours', length: '2:58' },
    { id: 'second-floor', title: 'Second Floor', artist: 'Mint Parade', length: '3:17' },
  ]);
}
